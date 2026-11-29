import { useRef, useState } from "react";
import { cloudinaryConfigured, uploadVideo, videoPosterFromUrl } from "../lib/cloudinary";
import { LOOKBOOK_ASPECT_OPTIONS, normalizeLookbook } from "../lib/lookbook";
import ImageField from "./ImageField";

function ProductVideoUploader({ id, value, disabled, onUpload, onUploaded, onChangeUrl }) {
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
        {!cloudinaryConfigured && (
          <small className="admin-muted">Chưa cấu hình Cloudinary — bạn có thể dán link HTTPS `.mp4` bên dưới.</small>
        )}
      </div>
      <input
        type="url"
        disabled={disabled}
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

export default function ProductLookbookEditor({ value, disabled = false, onUpload, onChange }) {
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
    <section className="product-editor-block" aria-label="Lookbook Video riêng của sản phẩm">
      <div className="product-editor-heading">
        <div>
          <h3>Lookbook Video riêng cho sản phẩm này</h3>
          <p className="admin-muted">
            Nếu thêm video ở đây, trang chi tiết sản phẩm này sẽ hiển thị đúng bộ video riêng này (kế thừa màu chữ & khung từ Visual Builder → Lookbook Video). Để trống danh sách sẽ dùng video chung của Lookbook trang chủ.
          </p>
        </div>
      </div>

      <label className="admin-check">
        <input
          type="checkbox"
          role="switch"
          disabled={disabled}
          checked={form.enabled !== false}
          onChange={(e) => patch({ enabled: e.target.checked })}
        />
        Hiển thị khung Lookbook Video trên trang sản phẩm này
      </label>

      <label className="admin-check">
        <input
          type="checkbox"
          role="switch"
          disabled={disabled}
          checked={form.autoplayMuted === true}
          onChange={(e) => patch({ autoplayMuted: e.target.checked })}
        />
        Tự chạy êm không tiếng khi lướt tới (Ambient loop)
      </label>

      <div className="admin-form-grid">
        <div className="admin-field">
          <label>
            Nhãn nhỏ (Eyebrow)
            <input disabled={disabled} value={form.eyebrow || ""} maxLength={80} onChange={(e) => patch({ eyebrow: e.target.value })} />
          </label>
        </div>
        <div className="admin-field">
          <label>
            Tỷ lệ khung video
            <select disabled={disabled} value={form.aspectRatio} onChange={(e) => patch({ aspectRatio: e.target.value })}>
              {LOOKBOOK_ASPECT_OPTIONS.map(([val, label]) => (
                <option key={val} value={val}>{label}</option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="admin-form-grid">
        <div className="admin-field">
          <label>
            Tiêu đề khối
            <input disabled={disabled} value={form.title || ""} maxLength={160} onChange={(e) => patch({ title: e.target.value })} />
          </label>
        </div>
        <div className="admin-field">
          <label>
            Chữ nổi bật (in nghiêng màu nhấn)
            <input disabled={disabled} value={form.highlight || ""} maxLength={160} onChange={(e) => patch({ highlight: e.target.value })} />
          </label>
        </div>
      </div>

      <div className="admin-field">
        <label>
          Lời giới thiệu
          <textarea disabled={disabled} rows={2} value={form.description || ""} maxLength={400} onChange={(e) => patch({ description: e.target.value })} />
        </label>
      </div>

      {items.map((item, index) => (
        <div className="slogan-design-editor" key={item.id || index}>
          <div className="product-editor-heading">
            <strong>Video {index + 1}</strong>
            <div className="admin-actions">
              <button type="button" className="admin-btn" disabled={disabled || index === 0} onClick={() => moveItem(index, -1)}>↑</button>
              <button type="button" className="admin-btn" disabled={disabled || index === items.length - 1} onClick={() => moveItem(index, 1)}>↓</button>
              <button type="button" className="admin-btn danger" disabled={disabled} onClick={() => patch({ items: items.filter((_, i) => i !== index) })}>Xóa</button>
            </div>
          </div>

          <label className="admin-check">
            <input
              type="checkbox"
              disabled={disabled}
              checked={item.enabled !== false}
              onChange={(e) => updateItem(index, { enabled: e.target.checked })}
            />
            Hiển thị video này
          </label>

          <ProductVideoUploader
            id={item.id || index}
            value={item.videoUrl}
            disabled={disabled}
            onUpload={onUpload}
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
            disabled={disabled}
            onBusyChange={(busyFlag) => onUpload?.(`lookbook-poster-${item.id || index}`, busyFlag)}
            onChange={(posterUrl) => updateItem(index, { posterUrl })}
            width={720}
          />

          <div className="admin-form-grid">
            <div className="admin-field">
              <label>
                Nhãn góc (tùy chọn)
                <input disabled={disabled} value={item.tag || ""} maxLength={40} placeholder="Texture, Cách dùng…" onChange={(e) => updateItem(index, { tag: e.target.value })} />
              </label>
            </div>
            <div className="admin-field">
              <label>
                Tiêu đề video
                <input disabled={disabled} value={item.title || ""} maxLength={120} onChange={(e) => updateItem(index, { title: e.target.value })} />
              </label>
            </div>
          </div>
          <div className="admin-field">
            <label>
              Mô tả ngắn
              <textarea disabled={disabled} rows={2} value={item.caption || ""} maxLength={240} onChange={(e) => updateItem(index, { caption: e.target.value })} />
            </label>
          </div>
        </div>
      ))}

      <button
        type="button"
        className="admin-btn primary"
        disabled={disabled}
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
        + Thêm video cho sản phẩm này
      </button>
    </section>
  );
}
