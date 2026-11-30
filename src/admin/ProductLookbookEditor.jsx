import { LOOKBOOK_ASPECT_OPTIONS, normalizeLookbook, productLookbookMode } from "../lib/lookbook";
import LookbookItemsEditor from "./LookbookItemsEditor";

const MODE_OPTIONS = [
  ["inherit", "Dùng chung Lookbook trang chủ", "Tự động lấy video từ mục Visual Builder → Lookbook Video (gọn nhất nếu sản phẩm chưa có clip riêng)."],
  ["custom", "Dùng bộ video riêng cho sản phẩm này", "Tải video và đặt tiêu đề, tỷ lệ khung riêng cho đúng sản phẩm này."],
  ["hidden", "Ẩn khung Lookbook trên sản phẩm này", "Không hiển thị khung video ở trang chi tiết của sản phẩm này."],
];

export default function ProductLookbookEditor({ value, disabled = false, onUpload, onChange }) {
  const mode = productLookbookMode(value);
  const form = normalizeLookbook(value);
  const patch = (next) => onChange({ ...form, mode, ...next });

  const selectMode = (nextMode) => {
    if (nextMode === "inherit") {
      onChange({ ...form, mode: "inherit", enabled: true });
    } else if (nextMode === "hidden") {
      onChange({ ...form, mode: "hidden", enabled: false });
    } else {
      onChange({ ...form, mode: "custom", enabled: true });
    }
  };

  return (
    <section className="product-editor-block" aria-label="Lookbook Video riêng của sản phẩm">
      <div className="product-editor-heading">
        <div>
          <h3>Lookbook Video cho sản phẩm này</h3>
          <p className="admin-muted">
            Chọn cách hiển thị khung video ở cột bên trang chi tiết sản phẩm. Kiểu chữ và khung nền kế thừa đồng bộ từ Visual Builder → Lookbook Video.
          </p>
        </div>
      </div>

      <div role="radiogroup" aria-label="Chế độ Lookbook Video" style={{ display: "grid", gap: 8, marginBottom: 14 }}>
        {MODE_OPTIONS.map(([id, title, desc]) => {
          const active = mode === id;
          return (
            <label
              key={id}
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 10,
                padding: "11px 13px",
                borderRadius: 12,
                border: `1px solid ${active ? "#b8446d" : "#e6dbe0"}`,
                background: active ? "#fdf5f8" : "#ffffff",
                cursor: disabled ? "not-allowed" : "pointer",
              }}
            >
              <input
                type="radio"
                name="product-lookbook-mode"
                value={id}
                checked={active}
                disabled={disabled}
                onChange={() => selectMode(id)}
                style={{ marginTop: 3, accentColor: "#b8446d" }}
              />
              <span style={{ display: "grid", gap: 2 }}>
                <strong style={{ fontSize: 13.5, color: "#2b1420" }}>{title}</strong>
                <small className="admin-muted" style={{ lineHeight: 1.45 }}>{desc}</small>
              </span>
            </label>
          );
        })}
      </div>

      {mode === "custom" && (
        <>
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
                Tỷ lệ khung video mặc định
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

          <LookbookItemsEditor
            items={form.items}
            defaultAspectRatio={form.aspectRatio}
            disabled={disabled}
            onUpload={onUpload}
            onChangeItems={(items) => patch({ items })}
            addLabel="+ Thêm video cho sản phẩm này"
          />
        </>
      )}
    </section>
  );
}
