import "../styles/purchase-selection.css";
import { useId } from "react";
import { formatProductPrice } from "../lib/commerce";
import { MAX_ORDER_QUANTITY, volumePriceText } from "../lib/product-options";
import { useStorefrontTranslate } from "../lib/i18n";
export default function ProductPurchaseSelection({
  product = {},
  options,
  variantId,
  quantity,
  onVariantChange,
  onQuantityChange,
  disabled = false,
  volumeDisabled = false,
  required = false,
  textProps = () => ({}),
  quantityProps = {},
  labels = {},
  showHelp = true,
  showVolumePrice = true,
}) {
  const id = useId();
  const isAdmin = typeof window !== "undefined" && window.location?.pathname?.startsWith("/admin");
  const tr = useStorefrontTranslate({ preview: isAdmin });
  const unitLabel = labels.volume ?? "Dung tích";
  const byWeight = options.every(option => /[0-9]\s*(?:mg|g|kg)$/i.test(option.label));
  const changeQuantity = (amount) =>
    onQuantityChange(Math.min(MAX_ORDER_QUANTITY, Math.max(1, (Number(quantity) || 1) + amount)));
  return (
    <div className="product-purchase-selection">
      {options.length > 0 && (
        <fieldset className="product-volume-options" disabled={volumeDisabled}>
          <legend {...textProps("pdSelectionLabel", "selectionLabel")}>
            {tr(byWeight && ["Dung tích","Volume","容量"].includes(unitLabel) ? "Khối lượng" : unitLabel)}
          </legend>
          <div className="product-volume-choices">
            {options.map((option) => (
              <label
                className={`product-volume-choice${variantId === option.id ? " is-selected" : ""}`}
                key={option.id}
              >
                <input
                  type="radio"
                  name={`${id}-volume`}
                  value={option.id}
                  checked={variantId === option.id}
                  required={required}
                  onChange={() => onVariantChange(option.id)}
                />
                <span {...textProps("pdSelectionValue", "selectionValue")}>
                  {option.label}
                  {showVolumePrice &&
                    ` · ${formatProductPrice(volumePriceText(product, option)) || tr("Liên hệ")}`}
                </span>
              </label>
            ))}
          </div>
          {showHelp && options.length > 1 && (
            <p
              className={`product-selection-help${variantId ? " is-reserved" : ""}`}
              aria-hidden={Boolean(variantId)}
            >
              {tr(labels.help ?? "Chọn dung tích muốn đặt.")}
            </p>
          )}
        </fieldset>
      )}
      <div className="product-quantity-row">
        <label htmlFor={`${id}-quantity`} {...textProps("pdSelectionLabel", "selectionLabel")}>
          {tr(labels.quantity ?? "Số lượng")}
        </label>
        <div
          {...quantityProps}
          className={`product-quantity-control ${quantityProps.className || ""}`.trim()}
        >
          <button
            type="button"
            aria-label={tr("Giảm số lượng")}
            disabled={disabled || Number(quantity) <= 1}
            onClick={() => changeQuantity(-1)}
          >
            −
          </button>
          <input
            id={`${id}-quantity`}
            name="quantity"
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_ORDER_QUANTITY}
            required
            disabled={disabled}
            value={quantity}
            onChange={(event) =>
              onQuantityChange(
                event.target.value === ""
                  ? ""
                  : Math.min(MAX_ORDER_QUANTITY, Math.max(1, Math.trunc(Number(event.target.value)) || 1)),
              )
            }
            onBlur={() => {
              if (quantity === "") onQuantityChange(1);
            }}
          />
          <button
            type="button"
            aria-label={tr("Tăng số lượng")}
            disabled={disabled || Number(quantity) >= MAX_ORDER_QUANTITY}
            onClick={() => changeQuantity(1)}
          >
            +
          </button>
        </div>
      </div>
    </div>
  );
}
