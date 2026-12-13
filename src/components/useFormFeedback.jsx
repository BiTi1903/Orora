import {useEffect, useId, useState} from "react";
import {useLocale} from "../lib/i18n";
import "../styles/form-feedback.css";

const messages = {
  email: ["Nhập địa chỉ email hợp lệ.", "Enter a valid email address.", "有効なメールアドレスを入力してください。"],
  newsletterConsent: ["Đánh dấu ô đồng ý để nhận ưu đãi qua email.", "Tick the box to receive offers by email.", "メールで特典を受け取るには、同意欄にチェックしてください。"],
  orderConsent: ["Xác nhận đồng ý với chính sách để đặt hàng.", "Please agree to the policy to place your order.", "注文するには、ポリシーへの同意欄にチェックしてください。"],
  name: ["Nhập tên người nhận (ít nhất 2 ký tự).", "Enter the recipient’s name (at least 2 characters).", "受取人のお名前を2文字以上で入力してください。"],
  phone: ["Nhập số điện thoại gồm 7 đến 15 chữ số.", "Enter a phone number with 7 to 15 digits.", "電話番号を7〜15桁で入力してください。"],
  addressDetail: ["Nhập địa chỉ giao hàng (ít nhất 5 ký tự).", "Enter the delivery address (at least 5 characters).", "配送先住所を5文字以上で入力してください。"],
  address: ["Chọn tỉnh/thành và phường/xã để tiếp tục.", "Select your province or city and ward.", "省・市と地区を選択してください。"],
  selection: ["Kiểm tra dung tích và số lượng sản phẩm.", "Check the product size and quantity.", "商品の容量と数量を確認してください。"],
  variant: ["Vui lòng chọn dung tích sản phẩm để tiếp tục.", "Choose a product size to continue.", "続けるには商品の容量を選択してください。"],
  required: ["Kiểm tra mục này để tiếp tục.", "Check this field to continue.", "この項目を確認してください。"],
  paymentMethod: ["Chọn phương thức thanh toán.", "Choose a payment method.", "支払い方法を選択してください。"],
};

export function useFormFeedback(consentKey) {
  const locale = useLocale();
  const id = useId();
  const [error, setError] = useState(null);
  function show(field) {
    let key = field.name;
    if (key === "consent") key = consentKey;
    else if (field.closest(".checkout-selection-fieldset")) key = "selection";
    else if (field.getAttribute("role") === "combobox") key = "address";
    setError({field, key});
  }
  useEffect(() => {
    if (!error) return;
    const {field} = error;
    const previous = field.getAttribute("aria-describedby");
    field.setAttribute("aria-describedby", [previous,id].filter(Boolean).join(" "));
    field.setAttribute("aria-invalid", "true");
    return () => {
      if (previous) field.setAttribute("aria-describedby", previous);
      else field.removeAttribute("aria-describedby");
      field.removeAttribute("aria-invalid");
    };
  }, [error,id]);
  function onInvalid(event) {
    event.preventDefault();
    const field = event.target;
    if (field !== field.form.querySelector("input:invalid,textarea:invalid,select:invalid")) return;
    show(field);
    field.focus({ preventScroll: true });
    // Wait for the inline error and the sticky checkout footer to settle.
    requestAnimationFrame(() => {
      if (field.isConnected && document.activeElement === field) {
        field.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
      }
    });
  }
  function onChange(event) {
    if (error && error.field.validity.valid) setError(null);
    else if (error?.key === "selection" && event.target.type === "radio") setError(null);
  }
  const message = key => (messages[key] || messages.required)[locale === "en" ? 1 : locale === "ja" ? 2 : 0];
  function note(key) {
    if (error?.key !== key) return null;
    return <small className="orora-field-note" role="alert" id={id}>{message(key)}</small>;
  }
  return {onInvalid,onChange,note,message,show,clear:()=>setError(null),key:error?.key};
}
