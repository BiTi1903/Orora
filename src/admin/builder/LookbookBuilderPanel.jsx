import { useState } from "react";
import {
  countProductLookbookVideos,
  LOOKBOOK_ASPECT_OPTIONS,
  LOOKBOOK_DETAIL_LAYOUT_OPTIONS,
  LOOKBOOK_HOME_PLACEMENT_OPTIONS,
  LOOKBOOK_MOBILE_PLACEMENT_OPTIONS,
  LOOKBOOK_SECTION_STYLE_OPTIONS,
  LOOKBOOK_WIDTH_OPTIONS,
  normalizeLookbook,
} from "../../lib/lookbook";
import LookbookItemsEditor from "../LookbookItemsEditor";
import { SloganAppearanceEditor, SloganTypographyEditor } from "../ProductSloganDesign";

export default function LookbookBuilderPanel({
  value,
  products = [],
  currentProduct = null,
  onUpload,
  onChange,
  detail = false,
  onItemChange,
}) {
  const [tab, setTab] = useState("content");
  const form = normalizeLookbook(value);
  const patch = (next) => onChange(detail ? next : { ...form, ...next });

  const ownVideoCount = detail && currentProduct ? countProductLookbookVideos(currentProduct) : 0;
  const sourceBannerText =
    !detail || !currentProduct
      ? ""
      : ownVideoCount > 0
        ? `Sản phẩm "${currentProduct.name}" đang có ${ownVideoCount} video riêng (tải/đổi file video tại mục Sản phẩm → Lookbook Video).`
        : `Sản phẩm "${currentProduct.name}" chưa tải video riêng — đang hiển thị khung mẫu để chỉnh kiểu dáng; trên trang thật chỉ những sản phẩm có tải video riêng mới hiển thị khối này.`;

  return (
    <div className="builder-inspector">
      <header className="inspector-heading">
        <small>LOOKBOOK VIDEO</small>
        <h2>{detail ? "Lookbook trang chi tiết sản phẩm" : "Lookbook Video Trang chủ"}</h2>
        {detail ? (
          <p>Chỉnh vị trí, bố cục và kiểu chữ khung Lookbook cho trang chi tiết sản phẩm. Mỗi sản phẩm quản lý bộ video riêng tại mục Sản phẩm → Lookbook Video.</p>
        ) : (
          <p>Bộ video hiển thị riêng ở Trang chủ (tách biệt với Lookbook riêng của từng sản phẩm). Chọn vị trí đặt, tải video, gắn link sản phẩm và chỉnh khung hiển thị.</p>
        )}
      </header>

      <nav className="slogan-settings-tabs" aria-label="Nhóm chỉnh sửa Lookbook">
        {[
          ["content", detail ? "Bố cục & Nội dung" : "Bố cục & Video"],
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
          {sourceBannerText && (
            <p
              className="builder-help"
              style={{
                margin: "0 0 10px",
                padding: "9px 11px",
                borderRadius: 10,
                background: "#fff6fa",
                border: "1px solid #edd6e0",
                color: "#5b243d",
              }}
            >
              {sourceBannerText}
            </p>
          )}

          <label className="admin-check">
            <input
              type="checkbox"
              role="switch"
              checked={detail ? form.showOnProductDetail : form.enabled}
              onChange={(event) => patch({ [detail ? "showOnProductDetail" : "enabled"]: event.target.checked })}
            />
            {detail ? "Hiển thị Lookbook trên trang chi tiết sản phẩm" : "Hiển thị Lookbook trên trang chủ"}
          </label>

          {detail ? (
            <>
              <label className="admin-check">
                <input
                  type="checkbox"
                  checked={form.showHeaderOnDetail !== false}
                  onChange={(event) => patch({ showHeaderOnDetail: event.target.checked })}
                />
                Hiện phần tiêu đề khối phía trên video
              </label>

              <div className="admin-field">
                <label>
                  Vị trí trên điện thoại (≤ 900px)
                  <select
                    value={form.mobilePlacement || "afterPurchase"}
                    onChange={(e) => patch({ mobilePlacement: e.target.value })}
                  >
                    {LOOKBOOK_MOBILE_PLACEMENT_OPTIONS.map(([val, label]) => (
                      <option key={val} value={val}>{label}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="admin-field">
                <label>
                  Khi có từ 2 video trở lên
                  <select
                    value={form.detailLayout || "carousel"}
                    onChange={(e) => patch({ detailLayout: e.target.value })}
                  >
                    {LOOKBOOK_DETAIL_LAYOUT_OPTIONS.map(([val, label]) => (
                      <option key={val} value={val}>{label}</option>
                    ))}
                  </select>
                </label>
              </div>
            </>
          ) : (
            <>
              <div className="admin-field">
                <label>
                  Vị trí đặt trên trang chủ
                  <select
                    value={form.homePlacement || "afterCollection"}
                    onChange={(e) => patch({ homePlacement: e.target.value })}
                  >
                    {LOOKBOOK_HOME_PLACEMENT_OPTIONS.map(([val, label]) => (
                      <option key={val} value={val}>{label}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="admin-field">
                <label>
                  Phong cách nền khối
                  <select
                    value={form.sectionStyle || "seamless"}
                    onChange={(e) => patch({ sectionStyle: e.target.value })}
                  >
                    {LOOKBOOK_SECTION_STYLE_OPTIONS.map(([val, label]) => (
                      <option key={val} value={val}>{label}</option>
                    ))}
                  </select>
                </label>
              </div>
            </>
          )}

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

          {detail ? (
            form.items.map((item, index) => (
              <fieldset key={item.id}>
                <legend>Video {index + 1}</legend>
                {[
                  ["tag", "Nhãn góc", 40],
                  ["title", "Tiêu đề video", 120],
                  ["caption", "Mô tả video", 240],
                ].map(([key, label, limit]) => (
                  <label key={key} className="builder-field">
                    {label}
                    <input
                      maxLength={limit}
                      value={item[key]}
                      onChange={(event) => onItemChange(item.id, { [key]: event.target.value })}
                    />
                  </label>
                ))}
                <label className="builder-field">
                  Tỷ lệ video
                  <select
                    value={item.aspectRatio}
                    onChange={(event) => onItemChange(item.id, { aspectRatio: event.target.value })}
                  >
                    <option value="">Theo khung lookbook</option>
                    {LOOKBOOK_ASPECT_OPTIONS.map(([ratio, label]) => (
                      <option key={ratio} value={ratio}>{label}</option>
                    ))}
                  </select>
                </label>
              </fieldset>
            ))
          ) : (
            <>
              <div className="admin-field">
                <label>
                  Số cột trên máy tính
                  <select value={form.columnsDesktop} onChange={(e) => patch({ columnsDesktop: Number(e.target.value) })}>
                    <option value={1}>1 cột (Toàn khung rộng)</option>
                    <option value={2}>2 cột</option>
                    <option value={3}>3 cột (Khuyên dùng cho clip dọc)</option>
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
            </>
          )}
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
