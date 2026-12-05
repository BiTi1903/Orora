import StoreSettingsLink from "../StoreSettingsLink";
import CheckoutSettings from "./CheckoutSettings";
import { InspectorGroup } from "./Inspector";
import { useId } from "react";
import { purchaseChannelLabels } from "../../lib/commerce";
import { UnitNumber, SettingGroup, StyleTypographyBlock, ColorField } from "./ui";
import { PURCHASE_BUTTON_COLOR_DEFAULTS } from "../controls/color-defaults";
export default function PurchaseOptionsSettings({ value = {}, onChange, initialGroup = "subtotal", includeCheckoutForm = false }) {
  const id = useId();
  const labels = purchaseChannelLabels(value);
  return (
    <>
      <InspectorGroup title="Bố cục khối mua hàng" open={initialGroup === "subtotal"}>
        <SettingGroup title="Kiểu bố cục">
          <label className="builder-field">
            Bố cục khối mua
            <select value={value.layout === "classic" ? "classic" : "luxury"} onChange={(event) => onChange({ layout: event.target.value })}>
              <option value="luxury">Sang trọng: 2 nút song song, kênh phụ 3 cột</option>
              <option value="classic">Cổ điển: khung kính có tổng giá</option>
            </select>
          </label>
          <small className="builder-help">
            Trên điện thoại vẫn có thanh Mua ngay kính lỏng ghim cuối màn hình (chỉnh ở nhóm bên dưới).
          </small>
          {value.layout !== "classic" && <>
            <label className="admin-check">
              <input type="checkbox" role="switch" checked={value.ctaShowTotal !== false} onChange={(event) => onChange({ ctaShowTotal: event.target.checked })} />
              Gộp tổng tiền vào nút Mua ngay khi mua từ 2 sản phẩm
            </label>
            <label className="admin-check">
              <input type="checkbox" role="switch" checked={value.showStockText !== false} onChange={(event) => onChange({ showStockText: event.target.checked })} />
              Hiện tình trạng hàng cạnh số thứ tự (VD: 02 · CÒN HÀNG)
            </label>
            {value.showStockText !== false && [
              ["stockInLabel", "Chữ còn hàng", "Còn hàng"],
              ["stockLowLabel", "Chữ sắp hết", "Còn ít"],
              ["stockOutLabel", "Chữ hết hàng", "Hết hàng"],
            ].map(([key, label, placeholder]) => (
              <label className="builder-field" key={key}>
                {label}
                <input maxLength={40} value={value[key] || ""} placeholder={placeholder} onChange={(event) => onChange({ [key]: event.target.value })} />
              </label>
            ))}
            <UnitNumber label="Chiều cao 2 nút mua (px)" min={40} max={64} value={value.ctaHeight ?? ""} placeholder="46" onChange={(event) => onChange({ ctaHeight: event.target.value === "" ? "" : Number(event.target.value) })} />
            <label className="builder-field">
              Độ rộng 2 nút mua
              <select value={value.ctaWidth === "buy-wide" ? "buy-wide" : "equal"} onChange={(event) => onChange({ ctaWidth: event.target.value })}>
                <option value="equal">Bằng nhau</option>
                <option value="buy-wide">Nút Mua ngay rộng hơn</option>
              </select>
            </label>
            <UnitNumber label="Bo góc nút mua và kênh phụ (px)" min={0} max={32} value={value.ctaRadius ?? ""} placeholder="14" onChange={(event) => onChange({ ctaRadius: event.target.value === "" ? "" : Number(event.target.value) })} />
            <ColorField label="Màu chữ kênh phụ (Tư vấn · Facebook · TikTok)" value={value.channelColor || ""} onChange={(color) => onChange({ channelColor: color })} />
            <ColorField label="Màu nhấn khi rê chuột kênh phụ" value={value.channelHoverColor || ""} onChange={(color) => onChange({ channelHoverColor: color })} />
          </>}
        </SettingGroup>
      </InspectorGroup>
      <InspectorGroup title="Khối Mua ngay kính lỏng">
        <SettingGroup title="Hiệu ứng kính lỏng và hiển thị giá">
          <small className="builder-help">
            Mặc định đồng bộ chất liệu kính lỏng với thanh điều hướng dưới (MobileShopNav). Có thể tùy chỉnh riêng độ trong suốt, độ mờ nền, bo góc và màu khung bên dưới.
          </small>
          {[
            ["quickBuyOpacity", "Độ đục nền kính (%)", 74, 45, 95],
            ["quickBuyBlur", "Độ mờ kính sau nền (px)", 20, 6, 32],
            ["subtotalRadius", "Bo góc khung kính (px)", 22, 12, 32],
          ].map(([key, label, fallback, min, max]) => (
            <UnitNumber key={key} label={label}
                min={min}
                max={max}
                value={value[key] ?? fallback}
                onChange={(event) => onChange({ [key]: Number(event.target.value) })}/>
          ))}
          <ColorField
            label="Màu nền kính Mua ngay"
            value={value.subtotalBackground || "#fffafc"}
            onChange={(color) => onChange({ subtotalBackground: color })}
          />
          <ColorField
            label="Màu ánh viền kính"
            value={value.subtotalBorderColor || "#ffffff"}
            onChange={(color) => onChange({ subtotalBorderColor: color })}
          />
          <StyleTypographyBlock
            title="Kiểu chữ dòng dung tích & số lượng"
            style={value.subtotalLabelStyle || {}}
            onStyleChange={(patch) =>
              onChange({ subtotalLabelStyle: { ...value.subtotalLabelStyle, ...patch } })
            }
          />
          <StyleTypographyBlock
            title="Kiểu chữ tổng giá trên thanh Mua ngay"
            style={value.subtotalValueStyle || {}}
            onStyleChange={(patch) =>
              onChange({ subtotalValueStyle: { ...value.subtotalValueStyle, ...patch } })
            }
          />
        </SettingGroup>
      </InspectorGroup>
      <InspectorGroup title="Nội dung các kênh mua hàng">
        <SettingGroup title="Nút chọn kênh mua hàng">
          <StoreSettingsLink>Chỉnh liên kết TikTok, Facebook và phương thức thanh toán.</StoreSettingsLink>
          {[
            ["heading", "Tiêu đề kênh phụ", value.layout === "classic" ? "Hoặc mua qua" : "Hỗ trợ tư vấn & đặt qua kênh khác"],
            ["addToCartLabel", "Nút Thêm vào giỏ", "Thêm vào giỏ"],
            ["mobileBuyLabel", "Nút Mua ngay", "Mua ngay"],
            ["tiktokLabel", "Nút TikTok", "Tiktok"],
            ["facebookLabel", "Nút Facebook", "Fb"],
          ].map(([key, label, placeholder]) => (
            <div className="builder-field" key={key}>
              <label htmlFor={`${id}-${key}`}>{label}</label>
              <input
                id={`${id}-${key}`}
                maxLength={80}
                value={value[key] ? (labels[key] ?? value[key]) : ""}
                placeholder={placeholder}
                onChange={(event) =>
                  onChange({
                    [key]: event.target.value,
                    ...(key === "mobileBuyLabel" ? { websiteLabel: event.target.value } : {}),
                    ...(["facebookLabel", "tiktokLabel"].includes(key)
                      ? { [key === "facebookLabel" ? "customFacebookLabel" : "customTiktokLabel"]: true }
                      : {}),
                  })
                }
              />
            </div>
          ))}
        </SettingGroup>
      </InspectorGroup>
      {includeCheckoutForm ? (
        <InspectorGroup title="Form đặt hàng trên website" open={initialGroup === "checkout"}>
          <CheckoutSettings value={value} onChange={onChange} />
          <SettingGroup title="Nút xác nhận trong form đặt hàng">
            {[
              ["orderSubmitLabel", "Chữ nút gửi đơn", "Đặt hàng ngay"],
              ["orderBusyLabel", "Chữ khi đang đặt hàng", "Đang đặt hàng…"],
              [
                "orderTimeoutLabel",
                "Thông báo khi chờ quá lâu",
                "Chưa nhận được phản hồi. Bạn có thể thử gửi lại với cùng thông tin hoặc tra cứu đơn hàng để kiểm tra.",
              ],
            ].map(([key, label, placeholder]) => (
              <div className="builder-field" key={key}>
                <label htmlFor={`${id}-${key}`}>{label}</label>
                <input
                  id={`${id}-${key}`}
                  maxLength={key === "orderTimeoutLabel" ? 240 : 100}
                  value={value[key] || ""}
                  placeholder={placeholder}
                  onChange={(event) => onChange({ [key]: event.target.value })}
                />
              </div>
            ))}
            <small className="builder-help">
              Khi gửi sẽ hiện ba chấm nhỏ cùng màu chữ, giữ đơn không bị gửi lặp. Chỉ báo thành công sau khi máy
              chủ xác nhận.
            </small>
          </SettingGroup>
          <StyleTypographyBlock
            style={value.orderSubmitStyle || {}}
            onStyleChange={(patch) => onChange({ orderSubmitStyle: { ...value.orderSubmitStyle, ...patch } })}
            title="Chữ nút gửi đơn"
          />
          <StyleTypographyBlock
            style={value.loadingStyle || {}}
            onStyleChange={(patch) => onChange({ loadingStyle: { ...value.loadingStyle, ...patch } })}
            title="Chữ khi đang gửi đơn"
          />
        </InspectorGroup>
      ) : (
        <div className="info-builder-subdetails">
          <small className="builder-help" style={{ marginBottom: 8 }}>
            Form đặt hàng có mục chỉnh riêng để tránh chồng chéo trong Chi tiết sản phẩm.
          </small>
          <button
            type="button"
            className="info-replay-btn"
            onClick={() => window.dispatchEvent(new CustomEvent("orora:builder-section", { detail: "orderform" }))}
          >
            Mở trình sửa Form đặt hàng →
          </button>
        </div>
      )}
      <InspectorGroup title="Màu và kiểu chữ các nút">
        <SettingGroup title="Màu nền nút mua hàng">
          {[
            ["websiteBackground", "Nút Mua ngay (Website)"],
            ["addToCartBackground", "Nút Thêm vào giỏ"],
            ["addToCartBorderColor", "Viền nút Thêm vào giỏ"],
            ["tiktokBackground", "TikTok"],
            ["facebookBackground", "Facebook"],
          ].map(([key, label]) => (
            <ColorField
              key={key}
              label={label}
              value={value[key]}
              fallback={key === "addToCartBackground" ? "#fff0f5" : key === "addToCartBorderColor" ? "#efd7e1" : PURCHASE_BUTTON_COLOR_DEFAULTS[key]}
              onChange={(next) => onChange({ [key]: next })}
            />
          ))}
        </SettingGroup>
        <StyleTypographyBlock style={value} onStyleChange={onChange} title="Kiểu chữ chung nút mua hàng" />
        <StyleTypographyBlock
          style={value.addToCartStyle || {}}
          onStyleChange={(patch) => onChange({ addToCartStyle: { ...value.addToCartStyle, ...patch } })}
          title="Chữ riêng nút Thêm vào giỏ"
        />
        <StyleTypographyBlock
          style={value.facebookStyle || {}}
          onStyleChange={(patch) => onChange({ facebookStyle: { ...value.facebookStyle, ...patch } })}
          title="Chữ riêng nút Facebook"
        />
        <StyleTypographyBlock
          style={value.tiktokStyle || {}}
          onStyleChange={(patch) => onChange({ tiktokStyle: { ...value.tiktokStyle, ...patch } })}
          title="Chữ riêng nút TikTok"
        />
      </InspectorGroup>
    </>
  );
}
