import { useRef, useState } from "react";
import { cloudinaryConfigured, uploadVideo, videoPosterFromUrl } from "../lib/cloudinary";
import { LOOKBOOK_ASPECT_OPTIONS, safeVideoUrl } from "../lib/lookbook";
import { useConfirm } from "./confirm-context";
import ImageField from "./ImageField";

function LookbookVideoField({ id, value, poster, aspectRatio, disabled, onUpload, onUploaded, onChangeUrl, onClear }) {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const abortRef = useRef(null);

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    setBusy(true);
    setProgress(0);
    onUpload?.(`lookbook-video-${id}`, true);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const uploaded = await uploadVideo(file, {
        onProgress: setProgress,
        signal: controller.signal,
      });
      onUploaded(uploaded);
    } catch (err) {
      setError(err?.message || "Chưa tải được video lên.");
    } finally {
      abortRef.current = null;
      setBusy(false);
      onUpload?.(`lookbook-video-${id}`, false);
    }
  };

  const validUrl = safeVideoUrl(value);
  const effectivePoster = poster?.trim() || videoPosterFromUrl(validUrl);

  return (
    <div className="admin-field">
      <label>Video (MP4 / MOV / WebM, tối đa 60MB)</label>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 6 }}>
        <label className="admin-btn primary" style={{ cursor: busy || disabled ? "wait" : "pointer", opacity: busy || disabled ? 0.65 : 1 }}>
          {busy ? `Đang tải lên ${progress}%…` : value ? "Đổi video khác" : "Tải video từ máy"}
          <input
            type="file"
            accept="video/mp4,video/quicktime,video/webm"
            disabled={busy || disabled || !cloudinaryConfigured}
            onChange={handleFile}
            hidden
          />
        </label>
        {busy && (
          <button type="button" className="admin-btn danger" onClick={() => abortRef.current?.abort()}>
            Hủy tải
          </button>
        )}
        {!busy && value && (
          <button type="button" className="admin-btn" disabled={disabled} onClick={onClear}>
            Xóa video
          </button>
        )}
        {!cloudinaryConfigured && (
          <small className="admin-muted">Chưa cấu hình Cloudinary — bạn có thể dán link HTTPS `.mp4` bên dưới.</small>
        )}
      </div>
      <input
        type="url"
        disabled={disabled || busy}
        placeholder="https://res.cloudinary.com/.../video.mp4"
        value={value || ""}
        onChange={(e) => {
          const nextUrl = e.target.value;
          onChangeUrl(nextUrl, videoPosterFromUrl(nextUrl));
        }}
      />
      {validUrl && (
        <div
          style={{
            marginTop: 8,
            padding: 8,
            borderRadius: 12,
            border: "1px solid #ece1e7",
            background: "#faf6f8",
            display: "flex",
            justifyContent: "center",
          }}
        >
          <video
            key={validUrl}
            src={validUrl}
            poster={effectivePoster || undefined}
            controls
            playsInline
            preload="metadata"
            style={{
              width: "100%",
              maxWidth: 260,
              maxHeight: 280,
              aspectRatio: aspectRatio || "9/16",
              objectFit: "cover",
              borderRadius: 10,
              background: "#1c1217",
              display: "block",
            }}
          />
        </div>
      )}
      {error && <p className="admin-error" role="alert" style={{ marginTop: 6 }}>{error}</p>}
    </div>
  );
}

export default function LookbookItemsEditor({
  items = [],
  defaultAspectRatio = "9/16",
  products = null,
  mediaOnly = false,
  disabled = false,
  onUpload,
  onChangeItems,
  addLabel = "+ Thêm video Lookbook",
}) {
  const confirm = useConfirm();
  const [collapsed, setCollapsed] = useState({});

  const updateItem = (index, next) =>
    onChangeItems(items.map((item, i) => (i === index ? { ...item, ...next } : item)));

  const moveItem = (index, offset) => {
    const next = [...items];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    onChangeItems(next);
  };

  const removeItem = async (index) => {
    const target = items[index];
    const ok = await confirm(`Xóa "${target?.title?.trim() || `Video ${index + 1}`}" khỏi danh sách?`, {
      title: "Xóa video Lookbook",
      confirmLabel: "Xóa video",
      danger: true,
    });
    if (!ok) return;
    onChangeItems(items.filter((_, i) => i !== index));
  };

  const applyVideoChange = (index, nextUrl, nextAutoPoster) => {
    const cur = items[index];
    const prevAuto = videoPosterFromUrl(cur.videoUrl);
    const wasAutoPoster = !cur.posterUrl || (prevAuto && cur.posterUrl === prevAuto);
    updateItem(index, {
      videoUrl: nextUrl,
      ...(wasAutoPoster ? { posterUrl: nextAutoPoster || "" } : {}),
    });
  };

  const toggleCollapse = (key) =>
    setCollapsed((cur) => ({ ...cur, [key]: !cur[key] }));

  return (
    <>
      {items.map((item, index) => {
        const key = item.id || String(index);
        const isCollapsed = Boolean(collapsed[key]);
        const effectiveRatio = item.aspectRatio || defaultAspectRatio;
        const thumb = item.posterUrl?.trim() || videoPosterFromUrl(item.videoUrl);
        return (
          <div className="slogan-design-editor" key={key}>
            <div className="product-editor-heading" style={{ alignItems: "center", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                {thumb && (
                  <img
                    src={thumb}
                    alt=""
                    style={{ width: 34, height: 34, objectFit: "cover", borderRadius: 8, flexShrink: 0, border: "1px solid #e7dce2" }}
                  />
                )}
                <div style={{ minWidth: 0 }}>
                  <strong style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    Video {index + 1}{item.title?.trim() ? ` · ${item.title.trim()}` : ""}
                  </strong>
                  <small className="admin-muted">
                    {item.enabled === false ? "Đang ẩn" : safeVideoUrl(item.videoUrl) ? `Đã có video · ${effectiveRatio.replace("/", ":")}` : "Chưa có video"}
                  </small>
                </div>
              </div>
              <div className="admin-actions">
                <button type="button" className="admin-btn" disabled={disabled} onClick={() => toggleCollapse(key)}>
                  {isCollapsed ? "Mở rộng" : "Thu gọn"}
                </button>
                <button type="button" className="admin-btn" disabled={disabled || index === 0} onClick={() => moveItem(index, -1)} aria-label="Đưa lên">↑</button>
                <button type="button" className="admin-btn" disabled={disabled || index === items.length - 1} onClick={() => moveItem(index, 1)} aria-label="Đưa xuống">↓</button>
                <button type="button" className="admin-btn danger" disabled={disabled} onClick={() => removeItem(index)}>Xóa</button>
              </div>
            </div>

            {!isCollapsed && (
              <>
                <label className="admin-check">
                  <input
                    type="checkbox"
                    disabled={disabled}
                    checked={item.enabled !== false}
                    onChange={(e) => updateItem(index, { enabled: e.target.checked })}
                  />
                  Hiển thị video này
                </label>

                <LookbookVideoField
                  id={key}
                  value={item.videoUrl}
                  poster={item.posterUrl}
                  aspectRatio={effectiveRatio}
                  disabled={disabled}
                  onUpload={onUpload}
                  onUploaded={({ url, poster }) => applyVideoChange(index, url, poster)}
                  onChangeUrl={(videoUrl, derivedPoster) => applyVideoChange(index, videoUrl, derivedPoster)}
                  onClear={() => applyVideoChange(index, "", "")}
                />

                <ImageField
                  label="Ảnh bìa riêng (để trống sẽ tự lấy khung đầu video)"
                  value={item.posterUrl || ""}
                  disabled={disabled}
                  onBusyChange={(busyFlag) => onUpload?.(`lookbook-poster-${key}`, busyFlag)}
                  onChange={(posterUrl) => updateItem(index, { posterUrl })}
                  width={720}
                />

                {!mediaOnly && <>
                <div className="admin-field">
                  <label>
                    Tỷ lệ khung riêng cho video này
                    <select
                      disabled={disabled}
                      value={item.aspectRatio || ""}
                      onChange={(e) => updateItem(index, { aspectRatio: e.target.value })}
                    >
                      <option value="">Theo mặc định khối ({defaultAspectRatio.replace("/", ":")})</option>
                      {LOOKBOOK_ASPECT_OPTIONS.map(([val, label]) => (
                        <option key={val} value={val}>{label}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="admin-field">
                  <label>
                    Nhãn góc (tùy chọn, vd: Texture, Review, Cách dùng)
                    <input disabled={disabled} value={item.tag || ""} maxLength={40} onChange={(e) => updateItem(index, { tag: e.target.value })} />
                  </label>
                </div>
                <div className="admin-field">
                  <label>
                    Tiêu đề video
                    <input disabled={disabled} value={item.title || ""} maxLength={120} onChange={(e) => updateItem(index, { title: e.target.value })} />
                  </label>
                </div>
                <div className="admin-field">
                  <label>
                    Mô tả ngắn
                    <textarea disabled={disabled} rows={2} value={item.caption || ""} maxLength={240} onChange={(e) => updateItem(index, { caption: e.target.value })} />
                  </label>
                </div>

                </>}
                {Array.isArray(products) && (
                  <div className="admin-field">
                    <label>
                      Gắn sản phẩm (hiện nút "Xem sản phẩm →")
                      <select disabled={disabled} value={item.productId || ""} onChange={(e) => updateItem(index, { productId: e.target.value })}>
                        <option value="">Không gắn sản phẩm</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}
              </>
            )}
          </div>
        );
      })}

      <button
        type="button"
        className="admin-btn primary"
        disabled={disabled}
        onClick={() => {
          const newId = crypto.randomUUID();
          onChangeItems([
            ...items,
            {
              id: newId,
              tag: "",
              title: "",
              caption: "",
              videoUrl: "",
              posterUrl: "",
              aspectRatio: "",
              productId: "",
              enabled: true,
            },
          ]);
        }}
      >
        {addLabel}
      </button>
    </>
  );
}
