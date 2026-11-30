import { normalizeLookbook, productLookbookMode } from "../lib/lookbook";
import LookbookItemsEditor from "./LookbookItemsEditor";

export default function ProductLookbookEditor({ value, disabled, onUpload, onChange }) {
  const mode = productLookbookMode(value);
  const form = normalizeLookbook(value);
  return <section className="product-editor-block">
    <h3>Video lookbook</h3>
    <label className="admin-field">Nguồn video
      <select value={mode} disabled={disabled} onChange={event => onChange({
        ...value, mode: event.target.value, enabled: event.target.value !== "hidden"
      })}>
        <option value="inherit">Dùng video chung</option>
        <option value="custom">Tải video riêng</option>
        <option value="hidden">Ẩn trên sản phẩm này</option>
      </select>
    </label>
    {mode === "custom" && <LookbookItemsEditor mediaOnly items={form.items} disabled={disabled}
      onUpload={onUpload} onChangeItems={items => onChange({ ...value, mode, items })} />}
  </section>;
}
