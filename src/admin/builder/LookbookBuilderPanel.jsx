import { useState } from "react";
import { LOOKBOOK_ASPECT_OPTIONS, LOOKBOOK_WIDTH_OPTIONS, normalizeLookbook } from "../../lib/lookbook";
import LookbookItemsEditor from "../LookbookItemsEditor";
import { SloganAppearanceEditor, SloganTypographyEditor } from "../ProductSloganDesign";

export default function LookbookBuilderPanel({ value, products = [], onUpload, onChange, detail = false, onItemChange }) {
  const [tab, setTab] = useState("content");
  const form = normalizeLookbook(value);
  const patch = (next) => onChange(detail ? next : { ...form, ...next });

  return (
    <div className="builder-inspector">
      <header className="inspector-heading">
        <small>LOOKBOOK VIDEO</small>
        <h2>{detail ? "Lookbook trang chi tiết sản phẩm" : "Dải Video Lookbook"}</h2>
        {detail ? <p>Tải video riêng trong Sản phẩm → Lookbook Video.</p> : <p>Tải video dọc/ngang trực tiếp lên Cloudinary, gắn sản phẩm và chỉnh kiểu chữ, khung hiển thị. Bấm Lưu tất cả để áp dụng.</p>}
      </header>

      <nav className="slogan-settings-tabs" aria-label="Nhóm chỉnh sửa Lookbook">
        {[
          ["content", detail ? "Nội dung" : "Nội dung & Video"],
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
            <input type="checkbox" role="switch"
              checked={detail ? form.showOnProductDetail : form.enabled}
              onChange={event => patch({ [detail ? "showOnProductDetail" : "enabled"]: event.target.checked })}/>
            {detail ? "Hiển thị Lookbook trên trang chi tiết sản phẩm" : "Hiển thị Lookbook trên trang chủ"}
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
              Tỷ lệ khung video mặc định
              <select value={form.aspectRatio} onChange={(e) => patch({ aspectRatio: e.target.value })}>
                {LOOKBOOK_ASPECT_OPTIONS.map(([val, label]) => (
                  <option key={val} value={val}>{label}</option>
                ))}
              </select>
            </label>
          </div>
          {detail ? form.items.map((item, index) => <fieldset key={item.id}>
            <legend>Video {index + 1}</legend>
            {[["tag", "Nhãn góc", 40], ["title", "Tiêu đề video", 120], ["caption", "Mô tả video", 240]].map(([key, label, limit]) =>
              <label key={key} className="builder-field">{label}
                <input maxLength={limit} value={item[key]} onChange={event => onItemChange(item.id, { [key]: event.target.value })}/>
              </label>)}
            <label className="builder-field">Tỷ lệ video
              <select value={item.aspectRatio} onChange={event => onItemChange(item.id, { aspectRatio: event.target.value })}>
                <option value="">Theo khung lookbook</option>
                {LOOKBOOK_ASPECT_OPTIONS.map(([ratio, label]) => <option key={ratio} value={ratio}>{label}</option>)}
              </select>
            </label>
          </fieldset>) : <>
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

          <LookbookItemsEditor
            items={form.items}
            defaultAspectRatio={form.aspectRatio}
            products={products}
            onUpload={onUpload}
            onChangeItems={(items) => patch({ items })}
            addLabel="+ Thêm video Lookbook"
          />
          </>}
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
