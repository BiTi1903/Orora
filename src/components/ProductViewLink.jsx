import { watchShimmer } from "../lib/shimmer-visibility";
import { Link, useLocation } from "react-router-dom";
import { prepareProductDetail } from "../lib/product-navigation";
import { translatePhrase, useLocale } from "../lib/i18n";
import { toCss } from "../lib/typography";
import ButtonIcon from "./ButtonIcon";

export default function ProductViewLink({slug, image, styles, preview, builderKey, selectedElement, onSelect}) {
  const location = useLocation();
  const locale = useLocale();
  const label = styles.button?.text?.trim() || "Xem sản phẩm";
  const content = <>{preview ? label : translatePhrase(label, locale)}<ButtonIcon name="productView" defaultSize={12}/></>;
  const className = `buy-button ${preview && selectedElement === builderKey ? "builder-selected" : ""}`;
  const style = toCss(styles.button, {responsive:true});
  if (preview) return <span className={className} style={style} data-builder-key={builderKey}
    onClick={event => {event.stopPropagation(); onSelect?.(builderKey);}}>{content}</span>;
  const prepare = () => prepareProductDetail(image);
  return <Link ref={watchShimmer} to={`/product/${slug}`} state={location.pathname === "/" ? {catalogSearch:location.search} : undefined}
    className={className} style={style} onFocus={prepare} onClick={prepare}
    onPointerEnter={event => {if (event.pointerType === "mouse") prepare();}}>{content}</Link>;
}
