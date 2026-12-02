import { LOOKBOOK_ASPECT_OPTIONS, normalizeLookbook } from "../lib/lookbook";
import LookbookItemsEditor from "./LookbookItemsEditor";

export default function ProductLookbookEditor({ value, disabled, onUpload, onChange }) {
  const isEnabled = !value || (value.enabled !== false && value.mode !== "hidden" && value.mode !== "inherit");
  const form = normalizeLookbook(value);

  const patch = (next) => {
    const rest = value && typeof value === "object" ? { ...value } : {};
    delete rest.mode;
    onChange({
      ...rest,
      enabled: isEnabled,
      ...next,
    });
  };

  return (
    <section className="product-editor-block">
      <div className="product-editor-heading">
        <div>
          <h3>Video Lookbook riêng của sản phẩm</h3>
          <small className="admin-muted">
            Mỗi sản phẩm có bộ video Lookbook độc lập (tách biệt với Lookbook Trang chủ). Nếu chưa tải video nào hoặc tắt công tắc bên dưới, trang chi tiết của sản phẩm này sẽ tự ẩn khối Lookbook.
          </small>
        </div>
      </div>

      <label className="admin-check" style={{ marginTop: 10 }}>
        <input
          type="checkbox"
          role="switch"
          disabled={disabled}
          checked={isEnabled}
          onChange={(e) => patch({ enabled: e.target.checked })}
        />
        Hiển thị Lookbook Video trên sản phẩm này
      </label>

      {isEnabled && (
        <div style={{ display: "grid", gap: 12, marginTop: 12 }}>
          <div className="admin-field">
            <label>
              Tỷ lệ khung mặc định cho sản phẩm này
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

          <label className="admin-check">
            <input
              type="checkbox"
              disabled={disabled}
              checked={form.customHeader === true}
              onChange={(e) => patch({ customHeader: e.target.checked })}
            />
            Đặt tiêu đề khối riêng cho sản phẩm này (bỏ chọn sẽ dùng tiêu đề mặc định của trang Chi tiết SP)
          </label>

          {form.customHeader && (
            <div
              style={{
                display: "grid",
                gap: 10,
                padding: 12,
                borderRadius: 12,
                border: "1px solid #eadbe2",
                background: "#fffafc",
              }}
            >
              <div className="admin-field">
                <label>
                  Nhãn nhỏ (Eyebrow)
                  <input
                    disabled={disabled}
                    value={form.eyebrow || ""}
                    maxLength={80}
                    onChange={(e) => patch({ eyebrow: e.target.value })}
                  />
                </label>
              </div>
              <div className="admin-field">
                <label>
                  Tiêu đề chính
                  <input
                    disabled={disabled}
                    value={form.title || ""}
                    maxLength={160}
                    onChange={(e) => patch({ title: e.target.value })}
                  />
                </label>
              </div>
              <div className="admin-field">
                <label>
                  Chữ nổi bật (in nghiêng màu nhấn)
                  <input
                    disabled={disabled}
                    value={form.highlight || ""}
                    maxLength={160}
                    onChange={(e) => patch({ highlight: e.target.value })}
                  />
                </label>
              </div>
              <div className="admin-field">
                <label>
                  Lời giới thiệu
                  <textarea
                    rows={2}
                    disabled={disabled}
                    value={form.description || ""}
                    maxLength={400}
                    onChange={(e) => patch({ description: e.target.value })}
                  />
                </label>
              </div>
            </div>
          )}

          {form.items.length === 0 && (
            <p className="admin-muted" style={{ margin: 0 }}>
              Chưa có video nào cho sản phẩm này. Bấm nút bên dưới để tải clip MP4 / MOV / WebM riêng cho sản phẩm.
            </p>
          )}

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
