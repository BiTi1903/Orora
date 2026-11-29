import { useRef, useState } from "react";
import { cloudinaryConfigured, uploadVideo, videoPosterFromUrl } from "../../lib/cloudinary";
import { LOOKBOOK_ASPECT_OPTIONS, LOOKBOOK_WIDTH_OPTIONS, normalizeLookbook } from "../../lib/lookbook";
import ImageField from "../ImageField";
import { SloganAppearanceEditor, SloganTypographyEditor } from "../ProductSloganDesign";

function VideoUploadRow({ value, onUploaded, onChangeUrl }) {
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
    }
  };

  return (
    <div className="admin-field">
      <label>Video (MP4 / MOV / WebM, tối đa 60MB)</label>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 6 }}>
        <label className="admin-btn primary" style={{ cursor: busy ? "wait" : "pointer", opacity: busy ? 0.65 : 1 }}>
          {busy ? `Đang tải lên ${progress}%…` : value ? "Đổi video khác" : "Tải video từ máy"}
          <input
            type="file"
            accept="video/mp4,video/quicktime,video/webm"
            disabled={busy || !cloudinaryConfigured}
            onChange={handleFile}
            hidden
          />
        </label>
        {busy && (
          <button type="button" className="admin-btn danger" onClick={() => abortRef.current?.abort()}>
            Hủy tải
          </button>
        )}
        {!cloudinaryConfigured && (
          <small className="admin-muted">Chưa cấu hình Cloudinary — bạn vẫn có thể dán link HTTPS `.mp4` bên dưới.</small>
        )}
      </div>
      <input
        type="url"
        placeholder="https://res.cloudinary.com/.../video.mp4"
        value={value || ""}
        onChange={(e) => {
          const nextUrl = e.target.value;
          onChangeUrl(nextUrl, videoPosterFromUrl(nextUrl));
        }}
      />
      {error && <p className="admin-error" role="alert" style={{ marginTop: 6 }}>{error}</p>}
    </div>
  );
}

export default function LookbookBuilderPanel({ value, products = [], onChange }) {
  const [tab, setTab] = useState("content");
  const form = normalizeLookbook(value);
  const items = form.items;
  const patch = (next) => onChange({ ...form, ...next });
  const updateItem = (index, next) =>
    patch({ items: items.map((item, i) => (i === index ? { ...item, ...next } : item)) });
  const moveItem = (index, offset) => {
    const next = [...items];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    patch({ items: next });
  };

  return (
    <div className="builder-inspector">
      <header className="inspector-heading">
        <small>LOOKBOOK VIDEO</small>
        <h2>Dải Video Lookbook</h2>
        <p>Tải video dọc/ngang trực tiếp lên Cloudinary, gắn sản phẩm và chỉnh kiểu chữ, khung hiển thị. Bấm Lưu tất cả để áp dụng.</p>
      </header>

      <nav className="slogan-settings-tabs" aria-label="Nhóm chỉnh sửa Lookbook">
        {[
          ["content", "Nội dung & Video"],
          ["text", "Kiểu chữ"],
          ["card", "Khung & nền"],
        ].map(([id, label]) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </nav>

      {tab === "content" && (
        <div className="admin-form" style={{ marginTop: 12 }}>
          <label className="admin-check">
            <input
              type="checkbox"
              role="switch"
              checked={form.enabled !== false}
              onChange={(e) => patch({ enabled: e.target.checked })}
            />
            Hiển thị phần Lookbook trên trang chủ
          </label>
          <label className="admin-check">
            <input
              type="checkbox"
              role="switch"
              checked={form.showOnProductDetail !== false}
              onChange={(e) => patch({ showOnProductDetail: e.target.checked })}
            />
            Hiển thị khung video này ở trang chi tiết sản phẩm (thay khung cam kết)
          </label>
          <label className="admin-check">
            <input
              type="checkbox"
              role="switch"
              checked={form.autoplayMuted === true}
              onChange={(e) => patch({ autoplayMuted: e.target.checked })}
            />
            Tự chạy êm không tiếng khi lướt tới (Ambient loop)
          </label>

          <div className="admin-field">
            <label>
              Nhãn nhỏ (Eyebrow)
              <input value={form.eyebrow || ""} maxLength={80} onChange={(e) => patch({ eyebrow: e.target.value })} />
            </label>
          </div>
          <div className="admin-field">
            <label>
              Tiêu đề chính
              <input value={form.title || ""} maxLength={160} onChange={(e) => patch({ title: e.target.value })} />
            </label>
          </div>
          <div className="admin-field">
            <label>
              Chữ nổi bật (in nghiêng màu nhấn)
              <input value={form.highlight || ""} maxLength={160} onChange={(e) => patch({ highlight: e.target.value })} />
            </label>
          </div>
          <div className="admin-field">
            <label>
              Lời giới thiệu
              <textarea rows={2} value={form.description || ""} maxLength={400} onChange={(e) => patch({ description: e.target.value })} />
            </label>
          </div>

          <div className="admin-field">
            <label>
              Tỷ lệ khung video
              <select value={form.aspectRatio} onChange={(e) => patch({ aspectRatio: e.target.value })}>
                {LOOKBOOK_ASPECT_OPTIONS.map(([val, label]) => (
                  <option key={val} value={val}>{label}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="admin-field">
            <label>
              Số cột trên máy tính
              <select value={form.columnsDesktop} onChange={(e) => patch({ columnsDesktop: Number(e.target.value) })}>
                <option value={1}>1 cột (Toàn khung rộng)</option>
                <option value={2}>2 cột</option>
                <option value={3}>3 cột (Khuyên dùng)</option>
                <option value={4}>4 cột</option>
              </select>
            </label>
          </div>
          <div className="admin-field">
            <label>
              Độ rộng khung ngang
              <select value={form.containerWidth} onChange={(e) => patch({ containerWidth: e.target.value })}>
                {LOOKBOOK_WIDTH_OPTIONS.map(([val, label]) => (
                  <option key={val} value={val}>{label}</option>
                ))}
              </select>
            </label>
          </div>

          {items.map((item, index) => (
            <div className="slogan-design-editor" key={item.id || index}>
              <div className="product-editor-heading">
                <strong>Video {index + 1}</strong>
                <div className="admin-actions">
                  <button
                    type="button"
                    className="admin-btn"
                    disabled={index === 0}
                    onClick={() => moveItem(index, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="admin-btn"
                    disabled={index === items.length - 1}
                    onClick={() => moveItem(index, 1)}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="admin-btn danger"
                    onClick={() => patch({ items: items.filter((_, i) => i !== index) })}
                  >
                    Xóa
                  </button>
                </div>
              </div>

              <label className="admin-check">
                <input
                  type="checkbox"
                  checked={item.enabled !== false}
                  onChange={(e) => updateItem(index, { enabled: e.target.checked })}
                />
                Hiển thị video này
              </label>

              <VideoUploadRow
                value={item.videoUrl}
                onUploaded={({ url, poster }) =>
                  updateItem(index, {
                    videoUrl: url,
                    ...(poster && !item.posterUrl ? { posterUrl: poster } : {}),
                  })
                }
                onChangeUrl={(videoUrl, derivedPoster) =>
                  updateItem(index, {
                    videoUrl,
                    ...(derivedPoster && !item.posterUrl ? { posterUrl: derivedPoster } : {}),
                  })
                }
              />

              <ImageField
                label="Ảnh bìa (tự lấy khung đầu video nếu để trống)"
                value={item.posterUrl || ""}
                onChange={(posterUrl) => updateItem(index, { posterUrl })}
                width={720}
              />

              <div className="admin-field">
                <label>
                  Nhãn góc (tùy chọn, vd: Texture, Review, Cách dùng)
                  <input value={item.tag || ""} maxLength={40} onChange={(e) => updateItem(index, { tag: e.target.value })} />
                </label>
              </div>
              <div className="admin-field">
                <label>
                  Tiêu đề video
                  <input value={item.title || ""} maxLength={120} onChange={(e) => updateItem(index, { title: e.target.value })} />
                </label>
              </div>
              <div className="admin-field">
                <label>
                  Mô tả ngắn
                  <textarea rows={2} value={item.caption || ""} maxLength={240} onChange={(e) => updateItem(index, { caption: e.target.value })} />
                </label>
              </div>
              <div className="admin-field">
                <label>
                  Gắn sản phẩm (hiện nút "Xem sản phẩm →")
                  <select value={item.productId || ""} onChange={(e) => updateItem(index, { productId: e.target.value })}>
                    <option value="">Không gắn sản phẩm</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          ))}

          <button
            type="button"
            className="admin-btn primary"
            onClick={() =>
              patch({
                items: [
                  ...items,
                  {
                    id: crypto.randomUUID(),
                    tag: "",
                    title: "",
                    caption: "",
                    videoUrl: "",
                    posterUrl: "",
                    productId: "",
                    enabled: true,
                  },
                ],
              })
            }
          >
            + Thêm video Lookbook
          </button>
        </div>
      )}

      {tab === "text" && (
        <div className="admin-form" style={{ marginTop: 12 }}>
          {[
            ["eyebrowStyle", "Nhãn nhỏ (Eyebrow)"],
            ["headingStyle", "Tiêu đề khối"],
            ["bodyStyle", "Lời giới thiệu"],
            ["cardTitleStyle", "Tiêu đề từng video"],
            ["cardCaptionStyle", "Mô tả từng video"],
          ].map(([key, title]) => (
            <SloganTypographyEditor
              key={key}
              title={title}
              body={key !== "headingStyle"}
              value={form[key]}
              onChange={(next) => patch({ [key]: { ...form[key], ...next } })}
            />
          ))}
        </div>
      )}

      {tab === "card" && (
        <div className="admin-form" style={{ marginTop: 12 }}>
          <h3>Khung toàn phần Lookbook</h3>
          <SloganAppearanceEditor
            value={form.card}
            onChange={(next) => patch({ card: { ...form.card, ...next } })}
          />
          <h3>Khung từng thẻ video</h3>
          <SloganAppearanceEditor
            allowTitleToggle={false}
            value={form.itemCard}
            onChange={(next) => patch({ itemCard: { ...form.itemCard, ...next } })}
          />
        </div>
      )}
    </div>
  );
}
