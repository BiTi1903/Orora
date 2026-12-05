import ReviewCardSettings from "./ReviewCardSettings";
import PurchaseOptionsSettings from "./PurchaseOptionsSettings";
import InformationTabsSettings from "./InformationTabsSettings";
import RecentlyViewedSettings from "./RecentlyViewedSettings";
import TrustStripSettings from "./TrustStripSettings";
import { UnitNumber, ColorField } from "./ui";
import ProductContactSettings from "./ProductContactSettings";
import ProductRelatedSettings from "./ProductRelatedPanels";
import ProductImageSettings from "./ProductImagePanels";
import { SloganAppearanceEditor, SloganTypographyEditor } from "../ProductSloganDesign";
import { SettingGroup, SelectField, StyleTypographyBlock } from "./ui";
import { SPACE_OPTIONS } from "./options";
import { PRODUCT_DETAIL_COLOR_DEFAULTS } from "../controls/color-defaults";

export function ProductDetailSettings({ selected, data, productDetail, onChange, onStyleChange }) {
  if (!data || data.type === "pdEmpty") {
    return <div className="builder-empty">Chọn một thành phần trên preview.</div>;
  }
  if (selected === "pdQuantity") {
    const qty = productDetail.quantityControl || {};
    const set = (patch) => onChange({ quantityControl: { ...qty, ...patch } });
    return <SettingGroup title="Ô tăng giảm số lượng">
      <ColorField label="Màu nền khung" value={qty.background} fallback="#ffffff" onChange={(background) => set({ background })} />
      <ColorField label="Màu viền khung" value={qty.borderColor} fallback="#ead2dc" onChange={(borderColor) => set({ borderColor })} />
      <ColorField label="Màu nền nút − / +" value={qty.buttonBackground} fallback="#fff3f7" onChange={(buttonBackground) => set({ buttonBackground })} />
      <ColorField label="Màu dấu − / +" value={qty.buttonColor} fallback="#b8446d" onChange={(buttonColor) => set({ buttonColor })} />
      <ColorField label="Màu số ở giữa" value={qty.textColor} fallback="#3a1526" onChange={(textColor) => set({ textColor })} />
      <div className="builder-field">
        <label htmlFor="pd-qty-align">Vị trí ô trong hàng</label>
        <select id="pd-qty-align" value={qty.align || "center"} onChange={(event) => set({ align: event.target.value })}>
          <option value="center">Giữa hàng</option>
          <option value="start">Sát nhãn "Số lượng"</option>
          <option value="end">Sát mép phải</option>
        </select>
      </div>
      <UnitNumber label="Bo góc (px)" min={0} max={30} value={qty.radius ?? 30} onChange={(event) => set({ radius: Number(event.target.value) })} />
      <UnitNumber label="Chiều cao máy tính (px)" min={32} max={56} value={qty.height ?? 40} onChange={(event) => set({ height: Number(event.target.value) })} />
      <UnitNumber label="Chiều cao điện thoại (px)" min={36} max={56} value={qty.mobileHeight ?? 44} onChange={(event) => set({ mobileHeight: Number(event.target.value) })} />
      <p className="builder-help" data-spacing="flush">Áp dụng cho ô số lượng ở trang chi tiết của mọi sản phẩm. Kiểu chữ nhãn "Số lượng" chỉnh ở mục Dung tích / số lượng — Nhãn.</p>
    </SettingGroup>;
  }
  if (selected === "pdReviewSection") {
    return <>
      <SettingGroup title="Hiển thị đánh giá sản phẩm">
        <label className="admin-check">
          <input type="checkbox" role="switch" checked={productDetail.visibility?.reviews !== false}
            onChange={event => onChange({visibility: {...productDetail.visibility, reviews: event.target.checked}})} />
          Hiện toàn bộ mục đánh giá
        </label>
      </SettingGroup>
      <ReviewCardSettings title="Khung toàn bộ mục" value={productDetail.reviewSection} onChange={onStyleChange} />
      <ReviewCardSettings title="Khung từng thẻ đánh giá" value={productDetail.reviewCard}
        onChange={patch => onChange({reviewCard: {...productDetail.reviewCard, ...patch}})} />
      <p className="builder-help">Chọn chữ, nhãn hoặc sao trong bản xem trước để chỉnh kiểu hiển thị. Nội dung và số sao của từng đánh giá chỉnh trong Sản phẩm → Đánh giá.</p>
    </>;
  }
  if (selected === "pdTrustStrip") {
    return <TrustStripSettings value={productDetail.trustStrip || {}} onChange={onStyleChange} />;
  }
  if (selected === "pdRecentlyViewed") {
    return <RecentlyViewedSettings value={productDetail.recentlyViewed || {}} onChange={onStyleChange} />;
  }
  if (selected === "pdPurchaseOptions") {
    return (
      <PurchaseOptionsSettings
        initialGroup="checkout"
        value={productDetail.purchaseOptions || {}}
        onChange={onStyleChange}
      />
    );
  }
  if (selected === "pdAddToCart") {
    const value = productDetail.purchaseOptions || {};
    return (
      <>
        <SettingGroup title="Nút Thêm vào giỏ">
          <label className="builder-field">
            Chữ nút Thêm vào giỏ
            <input
              maxLength={80}
              value={value.addToCartLabel || ""}
              placeholder="Thêm vào giỏ"
              onChange={(e) => onStyleChange({ addToCartLabel: e.target.value })}
            />
          </label>
          <ColorField
            label="Màu nền nút"
            value={value.addToCartBackground}
            fallback="#fff0f5"
            onChange={(color) => onStyleChange({ addToCartBackground: color })}
          />
          <ColorField
            label="Màu viền nút"
            value={value.addToCartBorderColor}
            fallback="#efd7e1"
            onChange={(color) => onStyleChange({ addToCartBorderColor: color })}
          />
        </SettingGroup>
        <StyleTypographyBlock
          title="Kiểu chữ nút Thêm vào giỏ"
          style={value.addToCartStyle || {}}
          onStyleChange={(patch) => onStyleChange({ addToCartStyle: { ...value.addToCartStyle, ...patch } })}
        />
      </>
    );
  }
  if (["pdWebsiteText", "pdFacebookText", "pdTiktokText"].includes(selected)) {
    const value = productDetail.purchaseOptions || {},
      channel =
        selected === "pdWebsiteText" ? "website" : selected === "pdFacebookText" ? "facebook" : "tiktok",
      label = channel === "website" ? "Mua ngay" : channel === "facebook" ? "Facebook" : "TikTok";
    return (
      <>
        <SettingGroup title={`Nội dung nút ${label}`}>
          <label className="builder-field">
            {`Chữ nút ${label}`}
            <input
              value={(channel === "website" ? value.mobileBuyLabel || value.websiteLabel : value[`${channel}Label`]) || ""}
              placeholder={channel === "website" ? "Mua ngay" : label}
              onChange={(e) =>
                onStyleChange({
                  [`${channel}Label`]: e.target.value,
                  ...(channel === "website"
                    ? { mobileBuyLabel: e.target.value }
                    : { [channel === "facebook" ? "customFacebookLabel" : "customTiktokLabel"]: true }),
                })
              }
            />
          </label>
          <ColorField
            label={`Nền nút ${label}`}
            value={value[`${channel}Background`]}
            fallback={PRODUCT_DETAIL_COLOR_DEFAULTS.buttonBackground}
            onChange={(color) => onStyleChange({ [`${channel}Background`]: color })}
          />
          {channel === "website" && (
            <>
              <UnitNumber label={"Độ đục kính lỏng (%)"}
                  min={45}
                  max={95}
                  value={value.quickBuyOpacity ?? 74}
                  onChange={(e) => onStyleChange({ quickBuyOpacity: Number(e.target.value) })}/>
              <UnitNumber label={"Độ mờ nền kính (px)"}
                  min={6}
                  max={32}
                  value={value.quickBuyBlur ?? 20}
                  onChange={(e) => onStyleChange({ quickBuyBlur: Number(e.target.value) })}/>
            </>
          )}
        </SettingGroup>
        <StyleTypographyBlock
          title={`Kiểu chữ nút ${label}`}
          style={channel === "website" ? value : value[`${channel}Style`] || {}}
          onStyleChange={(patch) =>
            onStyleChange(
              channel === "website"
                ? patch
                : { [`${channel}Style`]: { ...value[`${channel}Style`], ...patch } },
            )
          }
        />
      </>
    );
  }
  const tabKey = {
    pdTabDescription: "description",
    pdTabSpecifications: "specifications",
    pdTabUsage: "usage",
  }[selected];
  if (tabKey) {
    const tabs = productDetail.informationTabs || {};
    return (
      <>
        <SettingGroup title="Tên tab thông tin">
          <label className="builder-field">
            Tên tab
            <input
              value={tabs.labels?.[tabKey] || ""}
              onChange={(e) =>
                onChange({
                  informationTabs: { ...tabs, labels: { ...tabs.labels, [tabKey]: e.target.value } },
                })
              }
            />
          </label>
        </SettingGroup>
        <p className="builder-help">Màu và kiểu chữ dùng chung cho ba tab để giữ giao diện đồng nhất.</p>
        <StyleTypographyBlock title="Kiểu chữ thanh tab" style={productDetail.navigation || {}} onStyleChange={onStyleChange} />
        <SettingGroup title="Khung tab, ảnh, chú thích & hiệu ứng">
          <InformationTabsSettings
            openSection="tabs"
            value={tabs}
            onChange={(patch) => onChange({ informationTabs: { ...tabs, ...patch } })}
          />
        </SettingGroup>
      </>
    );
  }

  if (selected === "pdInfoMedia" || selected === "pdInfoCaption") {
    return (
      <InformationTabsSettings
        openSection={selected === "pdInfoMedia" ? "media" : "caption"}
        value={productDetail.informationTabs || {}}
        onChange={(patch) =>
          onChange({ informationTabs: { ...productDetail.informationTabs, ...patch } })
        }
      />
    );
  }
  if (selected === "pdContactActions")
    return <ProductContactSettings value={productDetail.contactActions || {}} onChange={onStyleChange} />;
  if (selected === "pdSloganCard")
    return <SloganAppearanceEditor value={productDetail.sloganCard} onChange={onStyleChange} />;
  if (["pdSloganTitle", "pdSloganBody"].includes(selected))
    return (
      <SloganTypographyEditor
        title={selected === "pdSloganTitle" ? "Slogan — Chữ tiêu đề" : "Slogan — Chữ nội dung"}
        body={selected === "pdSloganBody"}
        value={productDetail[selected === "pdSloganTitle" ? "sloganTitle" : "sloganBody"]}
        onChange={onStyleChange}
      />
    );

  if (["relTitle", "relImage"].includes(selected) || data.type === "pdRelImage")
    return (
      <ProductRelatedSettings
        selected={selected}
        data={data}
        productDetail={productDetail}
        onChange={onChange}
        onStyleChange={onStyleChange}
      />
    );
  if (["pdImage", "pdThumbs"].includes(selected) || ["pdImage", "pdThumbs"].includes(data.type))
    return (
      <ProductImageSettings selected={selected} data={data} productDetail={productDetail} onStyleChange={onStyleChange} />
    );

  const meta = data.meta;
  const style = productDetail[meta.styleKey] || {};

  return (
    <>
      {meta.textKey && (
        <SettingGroup title="Nội dung">
          <div className="builder-field">
            <label>Tiêu đề</label>
            <input
              value={style.text ?? meta.sample ?? ""}
              onChange={(e) => onChange({ text: e.target.value })}
            />
          </div>
        </SettingGroup>
      )}

      <StyleTypographyBlock style={style} onStyleChange={onStyleChange} />

      {(meta.textKey || String(selected || "").startsWith("rel")) && (
        <SettingGroup title="Padding / margin">
          <div className="builder-field-row">
            {/* <SelectField label="Margin trên" value={style.marginTop ?? 0} options={SPACE_OPTIONS} suffix="px" onChange={(value) => onStyleChange({ marginTop: Number(value) })} /> */}
            <SelectField
              label="Margin phải"
              value={style.marginRight ?? 0}
              options={SPACE_OPTIONS}
              suffix="px"
              onChange={(value) => onStyleChange({ marginRight: Number(value) })}
            />
          </div>
          <div className="builder-field-row">
            {/* <SelectField label="Margin dưới" value={style.marginBottom ?? 0} options={SPACE_OPTIONS} suffix="px" onChange={(value) => onStyleChange({ marginBottom: Number(value) })} /> */}
            <SelectField
              label="Margin trái"
              value={style.marginLeft ?? 0}
              options={SPACE_OPTIONS}
              suffix="px"
              onChange={(value) => onStyleChange({ marginLeft: Number(value) })}
            />
          </div>
          <div className="builder-field-row">
            {/* <SelectField label="Padding trên" value={style.paddingTop ?? 0} options={SPACE_OPTIONS} suffix="px" onChange={(value) => onStyleChange({ paddingTop: Number(value) })} /> */}
            <SelectField
              label="Padding phải"
              value={style.paddingRight ?? 0}
              options={SPACE_OPTIONS}
              suffix="px"
              onChange={(value) => onStyleChange({ paddingRight: Number(value) })}
            />
          </div>
          <div className="builder-field-row">
            {/* <SelectField label="Padding dưới" value={style.paddingBottom ?? 0} options={SPACE_OPTIONS} suffix="px" onChange={(value) => onStyleChange({ paddingBottom: Number(value) })} /> */}
            <SelectField
              label="Padding trái"
              value={style.paddingLeft ?? 0}
              options={SPACE_OPTIONS}
              suffix="px"
              onChange={(value) => onStyleChange({ paddingLeft: Number(value) })}
            />
          </div>
        </SettingGroup>
      )}

      <SettingGroup title="Gợi ý">
        <p className="builder-help" data-spacing="flush">
          {String(selected || "").startsWith("rel") ? (
            <>
              Kiểu chữ này chỉ áp dụng cho mục <strong>Sản phẩm khác</strong> ở trang chi tiết (không đổi
              Collection ở trang chủ).
            </>
          ) : (
            <>
              Kiểu chữ này áp dụng cho trang chi tiết của <strong>mọi sản phẩm</strong>. Nội dung từng SP sửa
              ở mục Sản phẩm.
            </>
          )}
        </p>
      </SettingGroup>
    </>
  );
}
