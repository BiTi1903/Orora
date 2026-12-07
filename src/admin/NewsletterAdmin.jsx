import EmailTabs, { EmailHeader } from "./EmailTabs";
import useProducts from "../hooks/useProducts";
import TranslationHelp from "./TranslationHelp";
import { useConfirm } from "./confirm-context";
import CampaignOutlookStatus from "./CampaignOutlookStatus";
import { hasOrderTokens } from "../lib/template-kinds";
import MailWriter from "./MailWriter";
import MailPreviewDialog from "./MailPreviewDialog";
import { mailActorLabel, groupMailTemplates, templateReference } from "../lib/mail-templates";
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { newsletterRequest as request } from "./newsletter-api";
import { ensureNewsletterTemplatesOnce, fetchNewsletterCached, getAdminCache } from "./admin-cache";
import useDraftGuard from "../hooks/useDraftGuard";

// Thư đơn hàng đã gửi: cùng tab "Thư đã gửi", chỉ tải khi chọn loại này.
const OrderMailsPage = lazy(() => import("./OrderMailsPage"));
const HISTORY_KINDS = [
  ["campaigns", "Thư gửi người nhận tin"],
  ["orders", "Thư đơn hàng"],
];
const AUDIENCES = {
  all: "Tất cả người nhận tin",
  buyers: "Đã từng đặt hàng",
  nonbuyers: "Chưa từng đặt hàng",
  product: "Đã đặt sản phẩm cụ thể",
};
const EMPTY = { subject: "", text: "" };
const STATUS = {
  queued: "Chờ máy chủ gửi",
  cancelled: "Đã hủy lịch",
  draft: "Chưa gửi",
  sending: "Đang gửi",
  paused: "Tạm dừng",
  completed: "Hoàn tất",
};

// Danh sách người nhận nằm ở trang Khách hàng; khu Email chỉ còn việc về thư.
const viewName = (value) => (value === "history" || value === "order-mails" ? "history" : "write");
const historyKindOf = (request) =>
  request?.view === "order-mails" || request?.kind === "orders" ? "orders" : "campaigns";

export default function NewsletterAdmin({ initialView = "write", viewRequest, onOpenEmailTab, reviewCount }) {
  const confirm = useConfirm();
  const cached = getAdminCache("newsletter");
  const [outlookCampaign, setOutlookCampaign] = useState(null);
  const [preview, setPreview] = useState(null);
  const [view, setView] = useState(viewName(viewRequest?.view || initialView));
  const [historyKind, setHistoryKind] = useState(() => historyKindOf(viewRequest));
  // Bắt đầu từ null để yêu cầu đầu tiên (ví dụ người nhận chọn từ trang Khách hàng) cũng được áp dụng.
  const [lastViewRequest, setLastViewRequest] = useState(null);
  const writerMode = "private";
  const [templates, setTemplates] = useState(null);
  const [writerType, setWriterType] = useState("");
  const [writerDrafts, setWriterDrafts] = useState({});
  const [deliveryMode, setDeliveryMode] = useState("manual");
  const [scheduleTime, setScheduleTime] = useState("");
  const [recipientMode, setRecipientMode] = useState("selected");
  const [productId, setProductId] = useState("");
  const catalog = useProducts({ enabled: view === "write" && recipientMode === "product", raw: true });
  const [recipientIds, setRecipientIds] = useState([]);
  const [recipientSearch, setRecipientSearch] = useState("");
  const [contacts, setContacts] = useState(() => cached?.contacts || []);
  const [workerSeen, setWorkerSeen] = useState(cached?.workerLastSeen);
  const [campaigns, setCampaigns] = useState(() => cached?.campaigns || []);
  const [cursor, setCursor] = useState(() => cached?.nextCursor ?? null);
  const [ready, setReady] = useState(() => Boolean(cached));
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState(null);
  const stop = useRef(false);
  const alive = useRef(true);

  const hasUnsavedDrafts =
    sending || Boolean(writerDrafts.private?.subject?.trim() || writerDrafts.private?.text?.trim());
  useDraftGuard({ writerDrafts }, { enabled: ready, busy: sending, dirty: hasUnsavedDrafts });

  const load = useCallback(async ({ force = false } = {}) => {
    const data = await fetchNewsletterCached({ force: force || Boolean(getAdminCache("newsletter")) });
    if (!alive.current) return;
    // Giữ người nhận được chọn từ trang Khách hàng dù chưa nằm trong trang email đã tải.
    setContacts((current) => [
      ...new Map(
        [...data.contacts, ...current.filter((item) => item.fromCustomers)].map((item) => [item.id, item]),
      ).values(),
    ]);
    setCursor(data.nextCursor);
    setWorkerSeen(data.workerLastSeen);
    setCampaigns(data.campaigns);
    setReady(true);
    ensureNewsletterTemplatesOnce();
  }, []);

  useEffect(() => {
    alive.current = true;
    load().catch((error) => {
      if (alive.current) setNotice({ error: true, text: error.message });
    });
    return () => {
      alive.current = false;
      stop.current = true;
    };
  }, [load]);

  const perform = async (action) => {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    try {
      await action();
    } catch (error) {
      if (alive.current) setNotice({ error: true, text: error.message });
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  const loadRemainingContacts = async () => {
    let items = contacts;
    let next = cursor;
    while (next) {
      const page = await request(null, next);
      if (!alive.current) return null;
      items = [...new Map([...items, ...page.contacts].map((item) => [item.id, item])).values()];
      next = page.nextCursor;
      setContacts(items);
      setCursor(next);
    }
    return items;
  };

  const run = async (id) => {
    stop.current = false;
    setSending(true);
    try {
      while (!stop.current) {
        const result = await request({ action: "sendBatch", id });
        if (!alive.current) return;
        setCampaigns((items) => items.map((item) => (item.id === id ? result.campaign : item)));
        if (result.paused) {
          setNotice({
            error: true,
            text:
              result.message ||
              "Đã tạm dừng do có thư gửi lỗi hoặc chưa rõ kết quả. Kiểm tra cấu hình Microsoft trước khi tiếp tục. Các địa chỉ đã xử lý sẽ không tự gửi lại trong lần gửi này.",
          });
          return;
        }
        if (result.completed) {
          setNotice({ text: "Đã xử lý xong thư. “Đã gửi đi” chưa bảo đảm thư đã vào hộp thư đến." });
          return;
        }
        await new Promise((resolve) => window.setTimeout(resolve, 5000));
      }
      if (alive.current) setNotice({ text: "Đã tạm dừng. Bạn có thể tiếp tục từ lịch sử thư." });
    } finally {
      if (alive.current) setSending(false);
    }
  };

  const campaignTemplates = groupMailTemplates(campaigns);
  const currentMessage = writerDrafts.private || EMPTY;
  const openMessage = (item) => {
    setWriterDrafts((drafts) => ({
      ...drafts,
      private: {
        design: item.design,
        subject: item.subject,
        text: item.text,
        templateKind: "private",
        ...(templateReference(item) ? { templateRef: templateReference(item) } : {}),
      },
    }));
    setView("write");
    setPreview(null);
    setNotice({ text: "Đã mở nội dung để sửa. Kiểm tra người nhận và nội dung trước khi gửi." });
  };
  const typeOptions = [
    { value: "", label: "Thư tự viết" },
    ...(templates || []).map((item) => ({ value: item.id, label: item.name || item.subject })),
  ];
  const chooseType = (id) => {
    setWriterType(id);
    if (!id) {
      setWriterDrafts((drafts) => ({ ...drafts, private: EMPTY }));
      return;
    }
    const item = templates?.find((entry) => entry.id === id);
    if (item)
      setWriterDrafts((drafts) => ({
        ...drafts,
        private: {
          design: item.design,
          subject: item.subject,
          text: item.text,
          templateKind: "private",
          ...(templateReference(item) ? { templateRef: templateReference(item) } : {}),
        },
      }));
  };

  // Nạp các mẫu thư gửi riêng đã có để chọn theo loại trong mục Gửi thư.
  useEffect(() => {
    if (view !== "write" || templates) return;
    let active = true;
    (async () => {
      const items = [];
      let next;
      const seen = new Set();
      do {
        const page = await request(null, { templates: "1", ...(next ? { cursor: next } : {}) });
        items.push(...page.templates.filter((item) => item.kind === "private" && !hasOrderTokens(item)));
        next = page.nextCursor;
        if (next && seen.has(next)) break;
        if (next) seen.add(next);
      } while (next);
      if (active)
        setTemplates(items.sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "vi")));
    })().catch(() => {
      if (active) setTemplates([]);
    });
    return () => {
      active = false;
    };
  }, [view, templates]);

  const activeContacts = contacts.filter((item) => item.status === "active");
  // Từ trang Khách hàng bấm "Gửi email": mở Gửi thư với đúng những người đã chọn.
  if (viewRequest !== lastViewRequest) {
    setLastViewRequest(viewRequest);
    setView(viewName(viewRequest?.view));
    setHistoryKind(historyKindOf(viewRequest));
    if (Array.isArray(viewRequest?.recipients) && viewRequest.recipients.length) {
      const incoming = viewRequest.recipients.map((item) => ({
        id: item.id,
        email: item.email,
        status: "active",
        fromCustomers: true,
      }));
      setContacts((current) => [
        ...new Map([...incoming, ...current].map((item) => [item.id, item])).values(),
      ]);
      setRecipientMode("selected");
      setRecipientIds(incoming.slice(0, 100).map((item) => item.id));
      setRecipientSearch("");
    }
  }
  const eligibleIds = recipientIds.filter((id) => activeContacts.some((item) => item.id === id));
  const recipientOptions = activeContacts.filter((item) =>
    item.email.toLowerCase().includes(recipientSearch.trim().toLowerCase()),
  );
  const chooseRecipients = (ids, checked) => {
    const next = checked
      ? [...new Set([...eligibleIds, ...ids])]
      : eligibleIds.filter((id) => !ids.includes(id));
    if (next.length > 100) {
      setNotice({
        error: true,
        text: "Chọn tối đa 100 người nhận cho mỗi thư. Bạn có thể dùng chế độ gửi toàn bộ danh sách.",
      });
      return;
    }
    setRecipientIds(next);
  };
  const sendCampaign = async (draft) => {
    if (recipientMode === "selected" && !eligibleIds.length) return;
    const scheduledAt = deliveryMode === "scheduled" ? Date.parse(scheduleTime) : undefined;
    if (deliveryMode === "scheduled" && !Number.isFinite(scheduledAt)) {
      setNotice({ error: true, text: "Chọn ngày và giờ gửi." });
      return;
    }
    if (recipientMode === "product" && !productId) {
      setNotice({ error: true, text: "Chọn sản phẩm để lọc người nhận." });
      return;
    }
    let count = eligibleIds.length;
    if (recipientMode !== "selected") {
      try {
        ({ count } = await request({ action: "countAudience", segment: recipientMode, productId }));
      } catch (error) {
        setNotice({ error: true, text: error.message });
        return;
      }
      if (!count) {
        setNotice({ text: "Nhóm này chưa có người nhận đủ điều kiện." });
        return;
      }
    }
    if (
      !(await confirm(
        `Gửi “${draft.subject}” đến ${recipientMode === "selected" ? `${eligibleIds.length} email đã chọn:\n${eligibleIds.map((id) => activeContacts.find((item) => item.id === id)?.email).join("\n")}\n` : `${count} người nhận · ${AUDIENCES[recipientMode]}${recipientMode === "product" ? " · " + (catalog.products.find((p) => p.id === productId)?.name || productId) : ""}`}? ${scheduledAt ? "Sau " + new Date(scheduledAt).toLocaleString("vi-VN") + ". " : ""}Mỗi khách nhận một thư riêng.`,
        { title: "Gửi chiến dịch", confirmLabel: "Gửi email" },
      ))
    )
      return;
    return perform(async () => {
      const id = crypto.randomUUID();
      await request({
        action: "createCampaign",
        id,
        ...draft,
        background: deliveryMode !== "manual",
        scheduledAt,
        ...(recipientMode === "selected"
          ? { recipientIds: eligibleIds }
          : { segment: recipientMode, productId }),
      });
      await load();
      if (deliveryMode === "manual") await run(id);
      else {
        setView("history");
        setNotice({ text: "Đã xếp lịch gửi trên máy chủ. Bạn có thể đóng trang." });
      }
    });
  };

  return (
    <section aria-busy={busy}>
      <EmailHeader>
        <button className="admin-btn" disabled={busy} onClick={() => perform(load)}>
          Tải lại
        </button>
      </EmailHeader>
      {notice && (
        <div role="status" className={notice.error ? "admin-error" : "admin-success"}>
          {notice.text}
        </div>
      )}
      {sending && (
        <button
          className="admin-btn"
          onClick={() => {
            stop.current = true;
          }}
        >
          Tạm dừng sau đợt hiện tại
        </button>
      )}
      {!ready ? (
        <p className="admin-muted">
          Cần kết nối API email để tải dữ liệu. Nếu có lỗi, kiểm tra cấu hình rồi bấm Tải lại.
        </p>
      ) : (
        <>
          <EmailTabs
            current={view}
            reviewCount={reviewCount}
            onOpen={(key) => {
              if (key === "write" || key === "history") setView(key);
              else onOpenEmailTab?.(key);
            }}
          />

          {view === "write" && (
            <div className="admin-email-panel">
              <p className="admin-context-note">
                Thư tự động (xác nhận đơn, đang giao, cảm ơn, chào mừng đăng ký…) sửa ở tab{" "}
                <button
                  type="button"
                  className="admin-template-link"
                  onClick={() => onOpenEmailTab?.("mail-auto")}
                >
                  Thư tự động
                </button>
                .
              </p>
              <MailWriter
                key={writerMode}
                title="Gửi thư cho người đăng ký"
                allowedModes={[writerMode]}
                mode={writerMode}
                value={currentMessage}
                onChange={(message) => setWriterDrafts((drafts) => ({ ...drafts, [writerMode]: message }))}
                typeOptions={typeOptions}
                typeValue={writerType}
                onTypeChange={chooseType}
                disabled={busy}
                onSendPrivate={sendCampaign}
                privateSendLabel={
                  recipientMode === "selected"
                    ? `Gửi tới ${eligibleIds.length} email đã chọn`
                    : "Kiểm tra nhóm và gửi"
                }
                privateSendDisabled={recipientMode === "selected" && !eligibleIds.length}
                privateRecipients={
                  <fieldset className="newsletter-recipient-picker" disabled={busy}>
                    <legend>Người nhận thư</legend>
                    <label className="admin-field">
                      Thời điểm gửi
                      <select value={deliveryMode} onChange={(e) => setDeliveryMode(e.target.value)}>
                        <option value="background">Gửi nền ở đợt gần nhất</option>
                        <option value="scheduled">Hẹn giờ gửi nền</option>
                        <option value="manual">Gửi ngay trong tab này</option>
                      </select>
                    </label>
                    {deliveryMode === "scheduled" && (
                      <label className="admin-field">
                        Bắt đầu sau (giờ trên thiết bị)
                        <input
                          type="datetime-local"
                          value={scheduleTime}
                          onChange={(e) => setScheduleTime(e.target.value)}
                        />
                      </label>
                    )}
                    <label className="admin-check">
                      <input
                        type="radio"
                        name="recipient-mode"
                        checked={recipientMode === "selected"}
                        onChange={() => setRecipientMode("selected")}
                      />
                      Chọn email cụ thể
                    </label>
                    {Object.entries(AUDIENCES).map(([key, title]) => (
                      <label key={key} className="admin-check">
                        <input
                          type="radio"
                          name="recipient-mode"
                          checked={recipientMode === key}
                          onChange={() => setRecipientMode(key)}
                        />
                        {title}
                      </label>
                    ))}
                    {recipientMode === "product" && (
                      <label className="admin-field">
                        Sản phẩm đã đặt
                        <select value={productId} onChange={(e) => setProductId(e.target.value)}>
                          <option value="">Chọn sản phẩm</option>
                          {catalog.products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    <TranslationHelp label="chọn người nhận email">
                      Chọn mục này khi muốn gửi cho toàn bộ danh sách đang hoạt động. Chọn email cụ thể nếu
                      chỉ gửi cho một nhóm nhỏ.
                    </TranslationHelp>
                    {recipientMode === "selected" ? (
                      <>
                        <div className="admin-field">
                          <label htmlFor="recipient-search">Tìm người nhận</label>
                          <input
                            id="recipient-search"
                            type="search"
                            placeholder="Nhập email…"
                            value={recipientSearch}
                            onChange={(event) => setRecipientSearch(event.target.value)}
                          />
                        </div>
                        <label className="admin-check">
                          <input
                            type="checkbox"
                            checked={
                              recipientOptions.length > 0 &&
                              recipientOptions.every((item) => eligibleIds.includes(item.id))
                            }
                            disabled={!recipientOptions.length}
                            onChange={(event) =>
                              chooseRecipients(
                                recipientOptions.map((item) => item.id),
                                event.target.checked,
                              )
                            }
                          />
                          Chọn tất cả email đang hiển thị
                        </label>
                        <div
                          className="newsletter-recipient-list"
                          role="region"
                          aria-label="Chọn người nhận thư"
                          tabIndex={0}
                        >
                          {recipientOptions.map((item) => (
                            <label className="admin-check" key={item.id}>
                              <input
                                type="checkbox"
                                checked={eligibleIds.includes(item.id)}
                                onChange={(event) => chooseRecipients([item.id], event.target.checked)}
                              />
                              {item.email}
                            </label>
                          ))}
                          {!recipientOptions.length && (
                            <p className="admin-muted">Không có email đang hoạt động phù hợp.</p>
                          )}
                        </div>
                        <div className="admin-actions">
                          <span className="admin-muted" role="status">
                            Đã chọn {eligibleIds.length} người nhận (tối đa 100).
                          </span>
                          <button
                            type="button"
                            className="admin-btn"
                            disabled={!eligibleIds.length}
                            onClick={() => setRecipientIds([])}
                          >
                            Bỏ chọn tất cả
                          </button>
                          {cursor && (
                            <button
                              type="button"
                              className="admin-btn"
                              onClick={() => perform(loadRemainingContacts)}
                            >
                              Tải toàn bộ email
                            </button>
                          )}
                        </div>
                        <details className="newsletter-selected-recipients">
                          <summary>Email đã chọn ({eligibleIds.length})</summary>
                          <div className="newsletter-selected-list">
                            {eligibleIds.map((id) => {
                              const email = activeContacts.find((item) => item.id === id)?.email;
                              return (
                                <span className="newsletter-recipient-chip" key={id}>
                                  <span>{email}</span>
                                  <button
                                    type="button"
                                    aria-label={`Bỏ chọn ${email}`}
                                    onClick={() => chooseRecipients([id], false)}
                                  >
                                    ×
                                  </button>
                                </span>
                              );
                            })}
                            {!eligibleIds.length && <p className="admin-muted">Chưa chọn người nhận.</p>}
                          </div>
                        </details>
                        <p className="admin-muted">
                          Chỉ gửi đến email đã chọn, kể cả khi bạn đổi từ khóa tìm kiếm. Email tạm ngưng hoặc
                          hủy đăng ký không nhận thư.
                        </p>
                      </>
                    ) : (
                      <p className="admin-muted">
                        Chỉ tính người đang nhận tin. Lịch sử mua gồm các đơn chưa bị hủy. Số người đủ điều
                        kiện sẽ hiện trước khi xác nhận gửi.
                      </p>
                    )}
                  </fieldset>
                }
              />
            </div>
          )}
          {view === "history" && (
            <div className="admin-segmented mail-history-kinds" role="group" aria-label="Loại thư đã gửi">
              {HISTORY_KINDS.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className="admin-btn admin-segment-btn"
                  aria-pressed={historyKind === key}
                  onClick={() => setHistoryKind(key)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          {view === "history" && historyKind === "orders" && (
            <Suspense fallback={<p className="admin-muted">Đang tải thư đơn hàng…</p>}>
              <OrderMailsPage />
            </Suspense>
          )}
          {view === "history" && historyKind === "campaigns" && (
            <div className="admin-card">
              <h2>
                Thư gửi người nhận tin{" "}
                <TranslationHelp label="lịch sử chiến dịch email">
                  Bấm Check để kiểm tra trạng thái thực tế trên Outlook (đã gửi, bị trả lại). Nếu chiến dịch
                  đang tạm dừng, bấm Tiếp tục gửi để gửi nốt những địa chỉ chưa xử lý.
                </TranslationHelp>
              </h2>
              <p className="admin-muted">
                Tác vụ gửi nền kiểm tra lần cuối:{" "}
                {workerSeen ? new Date(workerSeen).toLocaleString("vi-VN") : "chưa ghi nhận"}. 20 thư gần
                nhất. Thư xác nhận, giao hàng của từng đơn xem ở “Thư đơn hàng”.
              </p>

              <div style={{ overflowX: "auto" }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Tiêu đề</th>
                      <th>Mẫu lúc gửi</th>
                      <th>Tài khoản thao tác</th>
                      <th>Người nhận</th>
                      <th>Trạng thái</th>
                      <th>Kết quả</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {!campaigns.length && (
                      <tr>
                        <td colSpan={7}>Chưa có thư gửi người nhận tin.</td>
                      </tr>
                    )}
                    {campaigns.map((item) => (
                      <tr key={item.id}>
                        <td className="mail-history-subject" title={item.subject}>
                          {item.subject}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="admin-template-link"
                            onClick={() =>
                              setPreview({
                                title: campaignTemplates.byMail.get(item.id)?.label || "Mẫu thư đã gửi",
                                message: { design: item.design, subject: item.subject, text: item.text },
                                kind: "private",
                              })
                            }
                          >
                            {campaignTemplates.byMail.get(item.id)?.label || "Xem mẫu"}
                          </button>
                        </td>
                        <td>{mailActorLabel(item)}</td>
                        <td>
                          {item.recipientIds ? (
                            <details className="newsletter-history-recipients">
                              <summary>{item.recipientIds.length} email đã chọn</summary>
                              <ul>
                                {item.recipientIds.map((id, index) => (
                                  <li key={id}>
                                    {item.recipientEmails?.[index] ||
                                      `Email cũ không còn trong danh sách (${id.slice(0, 8)}…)`}
                                  </li>
                                ))}
                              </ul>
                            </details>
                          ) : (
                            AUDIENCES[item.segment || "all"] +
                            (item.segment === "product" ? " · " + item.productId : "")
                          )}
                        </td>
                        <td>
                          {STATUS[item.status] || item.status}
                          {item.status === "paused" && item.pauseReason && <small>{item.pauseReason}</small>}
                          {item.scheduledAt && (
                            <small>
                              Bắt đầu sớm nhất: {new Date(item.scheduledAt).toLocaleString("vi-VN")}
                            </small>
                          )}
                        </td>
                        <td>
                          <span className="mail-result-count">{item.accepted || 0} đã nhận</span>
                          {item.failed > 0 && <small className="mail-result-error">{item.failed} lỗi</small>}
                          {item.unknown > 0 && (
                            <small className="order-summary-note">{item.unknown} chưa rõ</small>
                          )}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="admin-btn"
                            onClick={() => setOutlookCampaign(item)}
                          >
                            Kiểm tra
                          </button>
                          {!["completed", "cancelled"].includes(item.status) && !item.nextSendAt && (
                            <button
                              type="button"
                              className="admin-btn"
                              disabled={busy}
                              onClick={async () => {
                                if (
                                  await confirm(`Tiếp tục gửi thư “${item.subject}”?`, {
                                    title: "Tiếp tục chiến dịch",
                                    confirmLabel: "Tiếp tục gửi",
                                  })
                                )
                                  perform(() => run(item.id));
                              }}
                            >
                              Tiếp tục gửi
                            </button>
                          )}
                          {item.status === "queued" && (
                            <button
                              type="button"
                              className="admin-btn"
                              disabled={busy}
                              onClick={async () => {
                                if (await confirm("Hủy các đợt gửi còn lại của chiến dịch này?"))
                                  perform(async () => {
                                    await request({ action: "cancelScheduledCampaign", id: item.id });
                                    await load();
                                  });
                              }}
                            >
                              Hủy lịch
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="admin-muted">
                Thư bị lỗi hoặc chưa rõ kết quả không được tự gửi lại. “Hoàn tất” nghĩa là đã quét xong danh
                sách, không bảo đảm mọi thư gửi thành công.
              </p>
            </div>
          )}
        </>
      )}
      {outlookCampaign && (
        <CampaignOutlookStatus
          campaign={outlookCampaign}
          request={request}
          onClose={() => setOutlookCampaign(null)}
        />
      )}
      {preview && (
        <MailPreviewDialog title={preview.title} message={preview.message} onClose={() => setPreview(null)}>
          <button type="button" className="admin-btn" onClick={() => openMessage(preview.message)}>
            Dùng nội dung này
          </button>
        </MailPreviewDialog>
      )}
    </section>
  );
}
