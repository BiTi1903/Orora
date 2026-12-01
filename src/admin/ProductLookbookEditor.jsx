import { LOOKBOOK_ASPECT_OPTIONS, normalizeLookbook, productLookbookMode } from "../lib/lookbook";
import LookbookItemsEditor from "./LookbookItemsEditor";

const MODE_OPTIONS = [
  {
    value: "inherit",
    title: "Dùng chung Lookbook trang chủ",
    hint: "Tự động ưu tiên các video ở Trang chủ có gắn sản phẩm này; nếu chưa gắn riêng sẽ hiển thị bộ video chung.",
  },
  {
    value: "custom",
    title: "Dùng bộ video riêng cho sản phẩm này",
    hint: "Tải một hoặc nhiều clip riêng (có thể chọn tỷ lệ dọc 9:16, 4:5 hoặc ngang 16:9 và tiêu đề riêng ngay bên dưới).",
  },
  {
    value: "hidden",
    title: "Ẩn khung Lookbook trên sản phẩm này",
    hint: "Không hiển thị khối video Lookbook khi khách mở trang chi tiết của sản phẩm này.",
  },
];

export default function ProductLookbookEditor({ value, disabled, onUpload, onChange }) {
  const mode = productLookbookMode(value);
  const form = normalizeLookbook(value);

  const patch = (next) =>
    onChange({
      ...value,
      mode,
      enabled: mode !== "hidden",
      ...next,
    });

  return (
    <section className="product-editor-block">
      <div className="product-editor-heading">
        <div>
          <h3>Video Lookbook sản phẩm</h3>
          <small className="admin-muted">
            Chọn cách hiển thị video thực tế trên trang chi tiết sản phẩm này. Kiểu chữ & khung đồng bộ với Giao diện → Chi tiết SP.
          </small>
        </div>
      </div>

      <div style={{ display: "grid", gap: 8, marginTop: 10, marginBottom: mode === "custom" ? 16 : 0 }}>
        {MODE_OPTIONS.map((opt) => {
          const active = mode === opt.value;
          return (
            <label
              key={opt.value}
              style={{
                display: "grid",
                gridTemplateColumns: "auto minmax(0, 1fr)",
                gap: 10,
                alignItems: "start",
                padding: "10px 12px",
                borderRadius: 12,
                border: active ? "1.5px solid #b8446d" : "1px solid #eadbe2",
                background: active ? "#fff7fa" : "#fff",
                cursor: disabled ? "not-allowed" : "pointer",
              }}
            >
              <input
                type="radio"
                name="product-lookbook-mode"
                value={opt.value}
                checked={active}
                disabled={disabled}
                onChange={() =>
                  onChange({
                    ...value,
                    mode: opt.value,
                    enabled: opt.value !== "hidden",
                  })
                }
                style={{ marginTop: 3 }}
              />
              <div>
                <strong style={{ display: "block", fontSize: 13.5, color: "#3a1526" }}>{opt.title}</strong>
                <small style={{ display: "block", marginTop: 2, fontSize: 12, color: "#6b5561", lineHeight: 1.45 }}>
                  {opt.hint}
                </small>
              </div>
            </label>
          );
        })}
      </div>

      {mode === "custom" && (
        <div style={{ display: "grid", gap: 12 }}>
          <div className="admin-field">
            <label>
              Tỷ lệ khung mặc định cho bộ video sản phẩm này
              <select
                disabled={disabled}
                value={form.aspectRatio}
                onChange={(e) => patch({ aspectRatio: e.target.value })}
              >
                {LOOKBOOK_ASPECT_OPTIONS.map(([val, label]) => (
                  <option key={val} value={val}>{label}</option>
                ))}
              </select>
            </label>
          </div>

          <LookbookItemsEditor
            items={form.items}
            defaultAspectRatio={form.aspectRatio}
            products={null}
            disabled={disabled}
            onUpload={onUpload}
            onChangeItems={(items) => patch({ items })}
            addLabel="+ Thêm video riêng cho sản phẩm"
          />
        </div>
      )}
    </section>
  );
}
