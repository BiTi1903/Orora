import { inspectorElements, ELEMENT_SECTIONS } from "./element-options";
import { PAGE_SECTIONS } from "../../lib/page-sections";
import Inspector, { InspectorGroup } from "./Inspector";
import { ColorField, SectionSurfaceControls } from "./ui";
import HeroGlassSettings from "./HeroGlassSettings";
import InformationTabsSettings from "./InformationTabsSettings";
import MobileDetailSettings, { PageBottomSettings } from "./MobileDetailSettings";
import DesktopCardSettings from "./DesktopCardSettings";
import MobileCardSettings from "./MobileCardSettings";
import ReviewCardSettings from "./ReviewCardSettings";
import CatalogFilterSettings from "./CatalogFilterSettings";
import ProductLoadErrorSettings from "./ProductLoadErrorSettings";
import CollectionCarouselSettings from "../CollectionCarouselSettings";
import { NavbarSettings, NavbarSectionSettings } from "./NavbarPanels";
import { PhilosophySettings } from "./PhilosophyPanels";
import { TickerSettings } from "./TickerPanels";
import { FeaturesSettings } from "./FeaturesPanels";
import { ReviewsSettings } from "./ReviewsPanels";
import { FooterSettings } from "./FooterPanels";
import { NewsletterSettings } from "./NewsletterPanels";
import { ProductDetailSettings } from "./ProductDetailPanels";
import PurchaseOptionsSettings from "./PurchaseOptionsSettings";
import RecentlyViewedSettings from "./RecentlyViewedSettings";
import TrustStripSettings from "./TrustStripSettings";
import { CollectionSettings } from "./CollectionPanels";
import { HeroSettings } from "./HeroPanels";
import { SectionSettings, ImageSettings, TextSettings, StatsSettings, StatTextSettings } from "./AboutPanels";
import {
  CartFormSettings,
  CartFormSectionSettings,
  OrderFormBuilderSettings,
  OrderFormSectionSettings,
  OrderSuccessBuilderSettings,
  OrderSuccessSectionSettings,
} from "./FormBuilderPanels";
import {
  HERO_FIELD_MAP,
  COLLECTION_FIELD_MAP,
  PRODUCT_DETAIL_FIELD_MAP,
  FEATURES_TEXT_MAP,
  REVIEWS_TEXT_MAP,
  FOOTER_FIELD_MAP,
  NEWSLETTER_FIELD_MAP,
} from "./registry";

export function StylePanel({
  section,
  selected,
  data,
  about,
  hero,
  collection,
  productDetail,
  detailProduct,
  features,
  reviews,
  newsletter,
  footer,
  ticker,
  navbar,
  philosophy,
  onChange,
  onStyleChange,
  selectionVersion = 0,
  onSelect,
}) {
  if (!data) {
    return <div className="builder-empty">Chọn một thành phần trên preview.</div>;
  }

  const aboutTitleMap = {
    section: "Phần Câu chuyện",
    label: "Nhãn nhỏ",
    title: "Tiêu đề",
    highlight: "Chữ nổi bật",
    text: "Nội dung",
    image: "Hình ảnh",
    stats: "Số liệu",
  };

  const statMatch =
    section === "about" && typeof selected === "string" && selected.match(/^(statValue|statLabel):(\d+)$/);

  const sideLabel =
    section === "hero"
      ? data.meta?.label || HERO_FIELD_MAP[selected]?.label || selected
      : section === "collection"
        ? data.meta?.label || COLLECTION_FIELD_MAP[selected]?.label || selected
        : section === "productdetail"
          ? data.meta?.label || PRODUCT_DETAIL_FIELD_MAP[selected]?.label || selected
          : section === "features"
            ? data.meta?.label || FEATURES_TEXT_MAP[selected]?.label || selected
            : section === "reviews"
              ? data.meta?.label || REVIEWS_TEXT_MAP[selected]?.label || selected
              : section === "footer"
                ? data.meta?.label || FOOTER_FIELD_MAP[selected]?.label || selected
                : section === "newsletter"
                  ? data.meta?.label || NEWSLETTER_FIELD_MAP[selected]?.label || selected
                  : section === "ticker"
                    ? data.meta?.label || selected
                    : statMatch
                      ? `${statMatch[1] === "statValue" ? "Chữ lớn (đồng bộ)" : "Chữ nhỏ (đồng bộ)"} #${Number(statMatch[2]) + 1}`
                      : aboutTitleMap[selected] || selected;

  const settings =
    section === "navbar" ? (
      <NavbarSectionSettings navbar={navbar} onChange={onChange} includeCart={selected !== "navCart"} includeLang={selected !== "navLang"} />
    ) : section === "hero" ? (
      <HeroGlassSettings hero={hero} onChange={onChange} />
    ) : section === "collection" ? (
      <>
        <InspectorGroup title="Nút và giá thẻ sản phẩm">
          <MobileCardSettings
            priceStyle={collection.productCardStyles?.price}
            value={collection.productCardStyles?.mobileActions}
            onChange={(patch) =>
              onChange({ _styleGroup: "productCardStyles", _styleKey: "mobileActions", style: patch })
            }
          />
          <DesktopCardSettings
            value={collection.productCardStyles?.desktopActions}
            onChange={(patch) =>
              onChange({ _styleGroup: "productCardStyles", _styleKey: "desktopActions", style: patch })
            }
          />
        </InspectorGroup>
        {navbar.navStyles?.surfaces?.layout === "pink" && <InspectorGroup title="Màu nền phần sản phẩm">
          {[["middle","Màu giữa","#fff0f5"],["bottom","Màu dưới","#fde2ec"]].map(([key,label,fallback])=>
            <ColorField key={key} label={label} value={collection.collectionStyles?.palette?.[key] || fallback}
              onChange={color=>onChange({_styleGroup:"collectionStyles",_styleKey:"palette",style:{[key]:color}})}/>
          )}
        </InspectorGroup>}
        <InspectorGroup title="Bộ lọc sản phẩm">
          <CatalogFilterSettings
            value={collection.collectionStyles?.filters}
            onChange={(patch) =>
              onChange({ _styleGroup: "collectionStyles", _styleKey: "filters", style: patch })
            }
          />
        </InspectorGroup>
        <InspectorGroup title="Trạng thái tải sản phẩm">
          <ProductLoadErrorSettings
            value={collection.collectionStyles?.loadError}
            onChange={(patch) =>
              onChange({ _styleGroup: "collectionStyles", _styleKey: "loadError", style: patch })
            }
          />
        </InspectorGroup>
        <InspectorGroup title="Dãy sản phẩm trượt">
          <CollectionCarouselSettings
            value={collection.collectionStyles?.carousel}
            onChange={(patch) =>
              onChange({ _styleGroup: "collectionStyles", _styleKey: "carousel", style: patch })
            }
          />
        </InspectorGroup>
      </>
    ) : section === "productdetail" ? (
      <>
        <InspectorGroup title="Hiển thị trên trang chi tiết">
          {[
            ["thumbnails", "Ảnh phụ"],
            ["number", "Mã sản phẩm"],
            ["description", "Mô tả ngắn"],
            ["information", "Thông tin chi tiết"],
            ["reviews", "Đánh giá sản phẩm"],
            ["slogan", "Thẻ slogan"],
          ].map(([key, label]) => (
            <label className="admin-check" key={key}>
              <input
                type="checkbox"
                role="switch"
                checked={productDetail.visibility?.[key] !== false}
                onChange={(event) => onChange({
                  visibility: { ...productDetail.visibility, [key]: event.target.checked },
                })}
              />
              {label}
            </label>
          ))}
        </InspectorGroup>
        {!["pdPurchaseOptions", "pdWebsiteText", "pdAddToCart", "pdFacebookText", "pdTiktokText"].includes(selected) && (
          <PurchaseOptionsSettings
            initialGroup="subtotal"
            value={productDetail.purchaseOptions || {}}
            onChange={(patch) =>
              onChange({ purchaseOptions: { ...productDetail.purchaseOptions, ...patch } })
            }
          />
        )}
        <InspectorGroup title="Trạng thái tải sản phẩm">
          <ProductLoadErrorSettings
            value={productDetail.loadError || {}}
            onChange={(patch) => onChange({ loadError: { ...productDetail.loadError, ...patch } })}
          />
        </InspectorGroup>
        {!["pdInfoMedia", "pdInfoCaption", "pdTabDescription", "pdTabSpecifications", "pdTabUsage"].includes(selected) && (
          <InspectorGroup title="Nội dung chi tiết sản phẩm">
            <InformationTabsSettings
              value={productDetail.informationTabs}
              onChange={(patch) =>
                onChange({ informationTabs: { ...productDetail.informationTabs, ...patch } })
              }
            />
          </InspectorGroup>
        )}
        {selected !== "pdTrustStrip" && (
          <InspectorGroup title="Dải chip Cam kết dưới nút mua">
            <TrustStripSettings
              value={productDetail.trustStrip || {}}
              onChange={(patch) =>
                onChange({ trustStrip: { ...productDetail.trustStrip, ...patch } })
              }
            />
          </InspectorGroup>
        )}
        {selected !== "pdRecentlyViewed" && (
          <InspectorGroup title="Sản phẩm vừa xem (Gợi ý)">
            <RecentlyViewedSettings
              value={productDetail.recentlyViewed || {}}
              onChange={(patch) =>
                onChange({ recentlyViewed: { ...productDetail.recentlyViewed, ...patch } })
              }
            />
          </InspectorGroup>
        )}
        <InspectorGroup title="Khoảng trống cuối trang">
          <PageBottomSettings
            value={productDetail.pageBottom || {}}
            onChange={(patch) => onChange({ pageBottom: { ...productDetail.pageBottom, ...patch } })}
          />
        </InspectorGroup>
        <InspectorGroup title="Bố cục và chữ trên điện thoại">
          <MobileDetailSettings
            value={productDetail.mobileLayout}
            onChange={(patch) => onChange({ mobileLayout: { ...productDetail.mobileLayout, ...patch } })}
          />
        </InspectorGroup>
      </>
    ) : section === "features" ? (
      <>
        <InspectorGroup title="Nền & khoảng đệm mục">
          <SectionSurfaceControls
            value={features.featuresStyles?.section}
            onChange={(patch) =>
              onChange({
                featuresStyles: {
                  ...features.featuresStyles,
                  section: { ...features.featuresStyles?.section, ...patch },
                },
              })
            }
          />
        </InspectorGroup>
        <InspectorGroup title="Khung thẻ ưu điểm">
          <ReviewCardSettings
            title="Khung thẻ ưu điểm"
            value={features.featuresStyles?.card}
            onChange={(patch) =>
              onChange({
                featuresStyles: {
                  ...features.featuresStyles,
                  card: { ...features.featuresStyles?.card, ...patch },
                },
              })
            }
          />
        </InspectorGroup>
      </>
    ) : section === "reviews" ? (
      <>
        <InspectorGroup title="Nền & khoảng đệm mục">
          <SectionSurfaceControls
            value={reviews.testimonialsStyles?.section}
            onChange={(patch) =>
              onChange({
                testimonialsStyles: {
                  ...reviews.testimonialsStyles,
                  section: { ...reviews.testimonialsStyles?.section, ...patch },
                },
              })
            }
          />
        </InspectorGroup>
        <InspectorGroup title="Khung thẻ đánh giá">
          <ReviewCardSettings
            title="Khung thẻ đánh giá"
            value={reviews.testimonialsStyles?.card}
            onChange={(patch) =>
              onChange({
                testimonialsStyles: {
                  ...reviews.testimonialsStyles,
                  card: { ...reviews.testimonialsStyles?.card, ...patch },
                },
              })
            }
          />
        </InspectorGroup>
      </>
    ) : section === "philosophy" ? (
      <InspectorGroup title="Nền & khoảng đệm mục">
        <SectionSurfaceControls
          value={philosophy.philosophyStyles?.section}
          onChange={(patch) =>
            onChange({
              philosophyStyles: {
                ...philosophy.philosophyStyles,
                section: { ...philosophy.philosophyStyles?.section, ...patch },
              },
            })
          }
        />
      </InspectorGroup>
    ) : section === "footer" ? (
      <InspectorGroup title="Nền & khoảng đệm Footer">
        <SectionSurfaceControls
          label="Màu nền Footer"
          value={footer.footerStyles?.surface}
          onChange={(patch) =>
            onChange({
              footerStyles: {
                ...footer.footerStyles,
                surface: { ...footer.footerStyles?.surface, ...patch },
              },
            })
          }
        />
      </InspectorGroup>
    ) : section === "newsletter" ? (
      <InspectorGroup title="Khung nhận tin">
        <ReviewCardSettings
          title="Khung nhận tin"
          value={newsletter.newsletterStyles?.frame}
          onChange={(patch) =>
            onChange({
              newsletterStyles: {
                ...newsletter.newsletterStyles,
                frame: { ...newsletter.newsletterStyles?.frame, ...patch },
              },
            })
          }
        />
      </InspectorGroup>
    ) : section === "cartform" ? (
      <CartFormSectionSettings navbar={navbar} onChange={onChange} />
    ) : section === "orderform" ? (
      <OrderFormSectionSettings productDetail={productDetail} onChange={onChange} />
    ) : section === "ordersuccess" ? (
      <OrderSuccessSectionSettings productDetail={productDetail} onChange={onChange} />
    ) : null;
  return (
    <div className="builder-settings-inner">
      <Inspector
        sourceNote={
          (section === "productdetail" &&
            ["pdName", "pdPrice", "pdDescription", "pdImage", "pdThumbs"].includes(selected)) ||
          (section === "collection" && String(selected).startsWith("card"))
            ? "Nội dung, ảnh và giá sản phẩm sửa trong mục Sản phẩm. Bộ chỉnh này thay đổi cách hiển thị."
            : (section === "cartform" &&
                ["cartImage", "cartItemName", "cartItemVariant", "cartItemPrice", "cartQty", "cartClose"].includes(selected)) ||
              (section === "orderform" && ["ofProductName", "ofPrice", "ofClose"].includes(selected)) ||
              (section === "ordersuccess" && ["osCloseIcon", "osRecipient"].includes(selected))
              ? "Nội dung hiển thị tự động theo sản phẩm / đơn hàng. Bộ chỉnh này chỉ thay đổi giao diện hiển thị."
              : undefined
        }
        elementOptions={inspectorElements(section, { navbar, about, features, reviews })}
        selectedElement={selected}
        onSelect={onSelect}
        sectionLabel={ELEMENT_SECTIONS[section] || PAGE_SECTIONS.find((item) => item.key === section)?.label}
        title={
          inspectorElements(section, { navbar, about, features, reviews }).find(
            (option) => option.value === selected,
          )?.label || sideLabel
        }
        selectionKey={`${section}:${selected}:${selectionVersion}`}
        settings={settings}
        selected={
          <>
            {section === "hero" && (
              <HeroSettings classic={navbar.navStyles?.surfaces?.layout !== "pink"} selected={selected} data={data} hero={hero} onChange={onChange} />
            )}

            {section === "collection" && (
              <>
                <CollectionSettings
                  selected={selected}
                  data={data}
                  collection={collection}
                  onChange={onChange}
                  onStyleChange={onStyleChange}
                />
              </>
            )}

            {section === "productdetail" && (
              <>
                <ProductDetailSettings
                  selected={selected}
                  data={data}
                  productDetail={productDetail}
                  detailProduct={detailProduct}
                  onChange={onChange}
                  onStyleChange={onStyleChange}
                />
              </>
            )}

            {section === "features" && (
              <FeaturesSettings
                selected={selected}
                data={data}
                features={features}
                onChange={onChange}
                onStyleChange={onStyleChange}
              />
            )}

            {section === "reviews" && (
              <>
                <ReviewsSettings
                  selected={selected}
                  data={data}
                  reviews={reviews}
                  onChange={onChange}
                  onStyleChange={onStyleChange}
                />
              </>
            )}

            {section === "footer" && (
              <FooterSettings
                selected={selected}
                data={data}
                footer={footer}
                onChange={onChange}
                onStyleChange={onStyleChange}
              />
            )}

            {section === "newsletter" && (
              <NewsletterSettings
                selected={selected}
                data={data}
                newsletter={newsletter}
                onChange={onChange}
                onStyleChange={onStyleChange}
              />
            )}

            {section === "navbar" && (
              <NavbarSettings
                selected={selected}
                navbar={navbar}
                onChange={onChange}
                onStyleChange={onStyleChange}
              />
            )}

            {section === "cartform" && (
              <CartFormSettings selected={selected} navbar={navbar} onChange={onChange} />
            )}

            {section === "orderform" && (
              <OrderFormBuilderSettings selected={selected} productDetail={productDetail} onChange={onChange} />
            )}

            {section === "ordersuccess" && (
              <OrderSuccessBuilderSettings selected={selected} productDetail={productDetail} onChange={onChange} />
            )}

            {section === "philosophy" && (
              <PhilosophySettings
                selected={selected}
                philosophy={philosophy}
                onChange={onChange}
                onStyleChange={onStyleChange}
              />
            )}

            {section === "ticker" && (
              <TickerSettings
                selected={selected}
                data={data}
                ticker={ticker}
                onChange={onChange}
                onStyleChange={onStyleChange}
              />
            )}

            {section === "about" && data.type === "section" && (
              <SectionSettings data={data.data} onChange={onChange} />
            )}

            {section === "about" && data.type === "image" && (
              <ImageSettings data={data.data} onChange={onChange} />
            )}

            {section === "about" && data.type === "stats" && (
              <StatsSettings stats={about.stats} about={about} onChange={onChange} />
            )}

            {section === "about" && data.type === "statText" && (
              <StatTextSettings data={data.data} onChange={onChange} onStyleChange={onStyleChange} />
            )}

            {section === "about" && data.type === "text" && (
              <TextSettings
                selected={selected}
                data={data.data}
                onChange={onChange}
                onStyleChange={onStyleChange}
              />
            )}
          </>
        }
      />
    </div>
  );
}
