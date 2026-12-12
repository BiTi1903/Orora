import ButtonIcon from "./ButtonIcon";
import {translatePhrase, useLocale} from "../lib/i18n";

export default function ProductCartAction({id, name, stock, styles, preview}) {
  const locale = useLocale();
  if (!id || styles.cartEnabled === false) return null;
  const label = styles.cartLabel || "Thêm vào giỏ";
  const text = preview ? label : translatePhrase(label,locale);
  function add(event) {
    if (preview) return;
    event.stopPropagation();
    const {x,y,width,height} = event.currentTarget.getBoundingClientRect();
    window.dispatchEvent(new CustomEvent("orora-cart-add",{detail:{id,source:{x,y,width,height}}}));
  }
  return <button type="button" className="card-cart-button" disabled={styles.cartPending || stock === "out"}
    aria-label={name ? `${text} · ${name}` : text} onClick={add}>
    <ButtonIcon name="productCart" defaultSize={22} allowHidden={false}/>
  </button>;
}
