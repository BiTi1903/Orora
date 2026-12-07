import { policyDescription, policyUsesShippingText } from "../lib/shipping";
import { assuranceFrameStyle } from "../lib/policy-page";
import { builderMark } from "../lib/builder-selection";
export default function ProductAssurances({
  policies,
  shippingSettings,
  pageContent,
  textProps = () => ({}),
  selectedElement,
  onSelect,
}) {
  const mark = builderMark(true, selectedElement, onSelect);
  const items = Array.isArray(policies)
    ? policies.filter(
        (item) =>
          item.enabled !== false &&
          typeof item.title === "string" &&
          item.title.trim() &&
          ((typeof item.content === "string" && item.content.trim()) || policyUsesShippingText(item)),
      )
    : [];
  if (!items.length) return null;
  return (
    <aside
      {...mark("polAssurance", "product-assurances")}
      aria-label="Cam kết và chính sách mua hàng"
      style={assuranceFrameStyle(pageContent)}
    >
      {items.map((item, index) => (
        <div {...mark(`polItem-${item.id || index}`, "product-assurance")} key={item.id || index}>
          <span className="product-assurance-icon" aria-hidden="true">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path
                d={
                  item.kind === "shipping"
                    ? "M3 6h12v11H3zM15 10h4l3 4v3h-7M5 17a2 2 0 1 0 4 0m8 0a2 2 0 1 0 4 0"
                    : item.kind !== "returns"
                      ? "m12 2 8 3v6c0 5-8 11-8 11S4 16 4 11V5l8-3Zm-4 9 3 3 5-6"
                      : "M4 8h13l-4-4m4 4-4 4M20 16H7l4 4m-4-4 4-4"
                }
              />
            </svg>
          </span>
          <div>
            <h3 {...textProps("pdAssuranceTitle", "assuranceTitle")}>{item.title}</h3>
            <p {...textProps("pdAssuranceBody", "assuranceBody")}>
              {policyDescription(item, shippingSettings)}
            </p>
          </div>
        </div>
      ))}
    </aside>
  );
}
