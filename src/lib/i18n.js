import { policyUsesShippingText } from "./shipping.js";
import { applySheet } from "./translation-rows.js";
import { useSyncExternalStore } from "react";

export const STOREFRONT_LANGUAGES_ENABLED = true;

export const SUPPORTED_LOCALES = [
  { code: "vi", short: "VI", label: "Tiếng Việt" },
  { code: "en", short: "EN", label: "English" },
  { code: "ja", short: "JP", label: "日本語" },
];

const LOCALE_STORAGE_KEY = "orora_locale";

let currentLocale = "vi";
if (STOREFRONT_LANGUAGES_ENABLED && typeof window !== "undefined") {
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === "en" || saved === "ja" || saved === "vi") currentLocale = saved;
    document.documentElement.lang = currentLocale;
  } catch {
    // Storage unavailable
  }
}

const listeners = new Set();

export function getLocale() {
  return currentLocale;
}

export function setLocale(next) {
  if (!STOREFRONT_LANGUAGES_ENABLED) return;
  const normalized = next === "en" || next === "ja" ? next : "vi";
  if (normalized === currentLocale) return;
  currentLocale = normalized;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, normalized);
    } catch {
      // Storage unavailable
    }
    if (typeof document !== "undefined" && document.documentElement) {
      document.documentElement.lang = normalized;
    }
    window.dispatchEvent(new CustomEvent("orora-locale-change", { detail: normalized }));
  }
  listeners.forEach((fn) => fn());
}

function subscribeLocale(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useLocale() {
  return useSyncExternalStore(subscribeLocale, getLocale, () => "vi");
}

// Hàm dịch chữ giao diện cho component cửa hàng: theo ngôn ngữ khách chọn; khi xem trước trong Admin giữ nguyên tiếng Việt.
export function useStorefrontTranslate({ preview = false } = {}) {
  const locale = useLocale();
  return (value) => (preview ? value : translatePhrase(value, locale));
}

// Built-in dictionary of storefront phrases & default CMS copy -> { en, ja }
const PHRASE_DICTIONARY = {
  "Chưa tải được thông tin cửa hàng.": {"en": "Store information is unavailable.", "ja": "ショップ情報を読み込めませんでした。"},
  "Không cần thanh toán": {"en": "No payment required", "ja": "お支払いは不要です"},
  "Nội dung chính": {"en": "On this page", "ja": "目次"},
  "Tình trạng": {"en": "Payment status", "ja": "お支払い状況"},
  "Ngày đặt": {"en": "Order date", "ja": "注文日"},
  "Người nhận": {"en": "Recipient", "ja": "お届け先"},
  "Điện thoại": {"en": "Phone", "ja": "電話番号"},
  "Bạn có thể tra cứu đơn hàng bằng mã đơn ở trên.": {en:"Track your order using the order number above.",ja:"上記の注文番号で注文状況を確認できます。"},
  "Đang gửi…": {en:"Sending…",ja:"送信中…"},
  "Điện thoại / Zalo": {"en": "Phone / Zalo", "ja": "電話 / Zalo"},
  "Địa chỉ": {"en": "Address", "ja": "住所"},
  "Số sao": {"en": "Rating", "ja": "評価"},
  "{{count}} sao": {"en": "{{count}} / 5", "ja": "星{{count}}つ"},
  "Nhận xét cho": {"en": "Review for", "ja": "レビュー対象"},
  "Chưa cập nhật": {"en": "Not available yet", "ja": "未更新"},
  "Kết quả tra cứu đơn {{code}}": {"en": "Order {{code}} details", "ja": "注文 {{code}} の詳細"},
  "Mã QR thanh toán đơn {{code}}": {"en": "Payment QR code for order {{code}}", "ja": "注文 {{code}} の決済用QRコード"},
  "Tải mã QR": {"en": "Save QR code", "ja": "QRコードを保存"},
  "Nội dung CK": {"en": "Transfer reference", "ja": "振込メモ"},
  "Mở cổng thanh toán PayOS": {"en": "Pay with PayOS", "ja": "PayOSで支払う"},
  "ORORA sẽ xác nhận": {"en": "ORORA will confirm", "ja": "ORORAが確認します"},
  "Xem danh sách sản phẩm": {"en": "View products", "ja": "商品一覧を見る"},
  "Đang kiểm tra…": {"en": "Checking…", "ja": "確認中…"},
  "Giá sản phẩm": {"en": "Product price", "ja": "商品価格"},
  "Danh sách sản phẩm đặt mua": {"en": "Items in your order", "ja": "ご注文商品"},
  "Thông tin chi tiết sản phẩm": {"en": "Product details", "ja": "商品詳細"},
  "Nội dung sản phẩm": {"en": "Product information", "ja": "商品情報"},
  "Video trước": {"en": "Previous video", "ja": "前の動画"},
  "Video tiếp theo": {"en": "Next video", "ja": "次の動画"},
  "Chọn ảnh sản phẩm": {"en": "Choose product image", "ja": "商品画像を選択"},
  "Chọn sản phẩm": {"en": "Select a product", "ja": "商品を選択"},
  "Danh mục sản phẩm": {"en": "Product categories", "ja": "商品カテゴリー"},
  "Gợi ý sản phẩm nổi bật": {"en": "Featured products", "ja": "おすすめ商品"},
  "Đang tải sản phẩm": {"en": "Loading products", "ja": "商品を読み込み中"},
  "Đường dẫn trang": {"en": "Breadcrumbs", "ja": "パンくずリスト"},
  "Chọn kênh mua hàng": {"en": "Where to buy", "ja": "購入先を選択"},
  "Đặt hàng trên mạng xã hội": {"en": "Order via social media", "ja": "SNSで注文"},
  "Tư vấn sản phẩm": {"en": "Product advice", "ja": "商品についてのご相談"},
  "Cam kết mua hàng": {"en": "Our commitments", "ja": "ご購入時の保証"},
  "Lọc theo tình trạng đơn hàng": {"en": "Filter by order status", "ja": "注文状況で絞り込む"},
  "Sản phẩm khác": {"en": "Other products", "ja": "その他の商品"},
  "Không tìm thấy sản phẩm": {"en": "Product not found", "ja": "商品が見つかりません"},
  "Sản phẩm này có thể đã ngừng kinh doanh hoặc đường dẫn đã thay đổi. Bạn có thể khám phá thêm các sản phẩm nổi bật khác của ORORA.": {"en": "This product may be discontinued or the link may have changed. Explore other ORORA favourites.", "ja": "販売が終了したか、リンクが変更された可能性があります。ORORAの他のおすすめ商品をご覧ください。"},
  "Nhắn tin trực tiếp với chuyên viên ORORA": {"en": "Message an ORORA advisor", "ja": "ORORAのスタッフに相談"},
  "Trợ lý AI giải đáp nhanh thành phần & cách dùng": {"en": "Ask our AI about ingredients and usage", "ja": "成分や使い方をAIに質問"},
  "Hỗ trợ trực tiếp qua điện thoại": {"en": "Speak with us by phone", "ja": "お電話でのお問い合わせ"},
  "Liên hệ qua email": {"en": "Email us", "ja": "メールで問い合わせる"},
  "Gửi câu hỏi tới đội ngũ ORORA": {"en": "Ask the ORORA team", "ja": "ORORAチームに質問"},
  "Đang tìm:": {"en": "Search results for", "ja": "検索結果"},
  "{{count}} sản phẩm": {"en": "Products: {{count}}", "ja": "{{count}}件"},
  "Xóa tìm kiếm": {"en": "Clear search", "ja": "検索をクリア"},
  "Danh mục này chưa có sản phẩm.": {"en": "No products in this category yet.", "ja": "このカテゴリーにはまだ商品がありません。"},
  "Sản phẩm sẽ sớm được cập nhật.": {"en": "Products coming soon.", "ja": "近日公開予定です。"},
  "ORORA sẽ kiểm tra và liên hệ xác nhận đơn.": {"en": "ORORA will review your order and contact you to confirm.", "ja": "ORORAがご注文内容を確認し、ご連絡します。"},
  "ORORA sẽ chuẩn bị đơn và bàn giao cho đơn vị giao hàng.": {"en": "ORORA will prepare your order and hand it over to the courier.", "ja": "ORORAが商品を準備し、配送業者に引き渡します。"},
  "Giữ điện thoại để đơn vị giao hàng có thể liên hệ.": {"en": "Keep your phone nearby so the courier can reach you.", "ja": "配送業者からの電話に出られるようにしてください。"},
  "Liên hệ ORORA nếu bạn cần hỗ trợ sau khi nhận hàng.": {"en": "Contact ORORA if you need help after delivery.", "ja": "お届け後のご相談はORORAまでご連絡ください。"},
  "Mã vận đơn": {"en": "Tracking number", "ja": "送り状番号"},
  "Hoàn tất thanh toán chuyển khoản": {"en": "Complete your bank transfer", "ja": "銀行振込を完了する"},
  "Đơn hàng đã được hủy. Liên hệ ORORA nếu bạn cần hỗ trợ.": {"en": "This order was cancelled. Contact ORORA if you need help.", "ja": "この注文はキャンセルされました。ご不明な点はORORAまでお問い合わせください。"},
  "Chưa có đơn thuộc tình trạng này trong các đơn đã tải.": {"en": "No orders with this status in the current list.", "ja": "現在の一覧にこの状態の注文はありません。"},
  "Số lượng theo tình trạng tính trên các đơn đã tải. Xem thêm để kiểm tra đơn cũ hơn.": {"en": "Counts include loaded orders only. Load more to see older orders.", "ja": "件数は読み込み済みの注文が対象です。過去の注文は「もっと見る」でご確認ください。"},
  "Trạng thái do ORORA cập nhật khi xử lý đơn. Đây chưa phải hành trình vận chuyển trực tiếp từ đơn vị giao hàng.": {"en": "ORORA updates this status as your order progresses. Live courier tracking is separate.", "ja": "注文状況はORORAが更新します。配送業者のリアルタイム追跡とは異なります。"},
  "Không tìm thấy đơn hàng với thông tin này. Vui lòng kiểm tra mã đơn hoặc số điện thoại đã đặt hàng.": {"en": "No matching order found. Check the order number or phone number used at checkout.", "ja": "該当する注文がありません。注文番号またはご注文時の電話番号をご確認ください。"},
  "Bạn đã đạt giới hạn tra cứu hôm nay. Vui lòng thử lại ngày mai hoặc liên hệ ORORA.": {"en": "You’ve reached today’s lookup limit. Try again tomorrow or contact ORORA.", "ja": "本日の検索回数の上限に達しました。明日再度お試しいただくか、ORORAまでお問い合わせください。"},
  "Bạn đã tra cứu nhiều lần. Vui lòng thử lại sau khoảng 10 phút hoặc liên hệ ORORA.": {"en": "Too many attempts. Try again in about 10 minutes or contact ORORA.", "ja": "検索回数が多すぎます。約10分後にお試しいただくか、ORORAまでお問い合わせください。"},
  "Thông tin tra cứu không hợp lệ.": {"en": "Invalid lookup details.", "ja": "検索情報に誤りがあります。"},
  "Vui lòng nhập thông tin tra cứu hợp lệ.": {"en": "Check the details and try again.", "ja": "検索情報を確認して再度お試しください。"},
  "Vui lòng nhập kèm số điện thoại hoặc 4 số cuối số điện thoại đặt hàng.": {"en": "Enter the phone number used at checkout or its last 4 digits.", "ja": "注文時の電話番号または下4桁を入力してください。"},
  "Mốc tra cứu không hợp lệ. Vui lòng tra cứu lại.": {"en": "Please restart your search.", "ja": "もう一度検索してください。"},
  "Chưa thể tra cứu lúc này. Vui lòng thử lại sau hoặc liên hệ ORORA.": {"en": "Order lookup is unavailable. Try again later or contact ORORA.", "ja": "現在注文を検索できません。後ほど再度お試しいただくか、ORORAまでお問い合わせください。"},
  "Chưa thể tra cứu lúc này. Vui lòng thử lại sau.": {"en": "Order lookup is unavailable. Try again later.", "ja": "現在注文を検索できません。後ほどお試しください。"},
  "Chưa thể tra cứu. Vui lòng thử lại.": {"en": "Couldn’t find your order. Try again.", "ja": "検索できませんでした。もう一度お試しください。"},
  "Chưa thể kết nối. Vui lòng kiểm tra mạng và thử lại.": {"en": "Check your connection and try again.", "ja": "接続を確認して再度お試しください。"},
  "Chưa tải được chi tiết đơn hàng.": {"en": "Couldn’t load order details.", "ja": "注文の詳細を読み込めませんでした。"},
  "Chưa tải được chi tiết đơn hàng. Vui lòng thử lại.": {"en": "Couldn’t load order details. Try again.", "ja": "注文の詳細を読み込めませんでした。もう一度お試しください。"},
  "Tra cứu mất quá nhiều thời gian. Vui lòng thử lại.": {"en": "Search timed out. Please try again.", "ja": "検索がタイムアウトしました。もう一度お試しください。"},
  "Tải chi tiết mất quá nhiều thời gian. Vui lòng thử lại.": {"en": "Loading timed out. Please try again.", "ja": "読み込みがタイムアウトしました。もう一度お試しください。"},
  "Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.": {"en": "Too many attempts. Please try again in a few minutes.", "ja": "数分後にもう一度お試しください。"},
  "Không tìm thấy đơn hàng.": {"en": "Order not found.", "ja": "注文が見つかりません。"},
  "Đơn hàng chưa hoàn tất nên chưa thể đánh giá.": {"en": "You can review this order once it’s complete.", "ja": "注文完了後にレビューできます。"},
  "Chọn số sao từ 1 đến 5 cho mỗi sản phẩm.": {"en": "Rate each product from 1 to 5 stars.", "ja": "各商品を1～5つの星で評価してください。"},
  "Chưa có đánh giá mới để gửi.": {"en": "There are no new reviews to submit.", "ja": "送信できる新しいレビューがありません。"},
  "Chưa sao chép được. Hãy chọn nội dung và sao chép thủ công.": {"en": "Couldn’t copy. Select the text and copy it manually.", "ja": "コピーできませんでした。テキストを選択してコピーしてください。"},
  "Chưa hủy được đơn. Vui lòng thử lại.": {"en": "Couldn’t cancel your order. Please try again.", "ja": "注文をキャンセルできませんでした。もう一度お試しください。"},
  "Đang hủy…": {"en": "Cancelling…", "ja": "キャンセル中…"},
  "Email xác nhận thanh toán thành công & chuẩn bị giao hàng đã được gửi đến hộp thư của bạn.": {"en": "We’ve emailed you to confirm your payment and let you know we’re preparing your order.", "ja": "お支払いの確認と発送準備のお知らせをメールでお送りしました。"},
  "Email xác nhận thanh toán & chuẩn bị giao hàng sẽ được gửi ngay khi hệ thống nhận được chuyển khoản.": {"en": "We’ll email you about payment confirmation and shipping preparations as soon as we receive your transfer.", "ja": "ご入金を確認次第、お支払いの確認と発送準備のお知らせをメールでお送りします。"},
  "Vui lòng kiểm tra email xác nhận và mục thư rác.": {"en": "Check your inbox and spam folder for the confirmation email.", "ja": "確認メールが届いているか、迷惑メールフォルダもご確認ください。"},
  "Đơn đã được nhận nhưng chưa gửi được email xác nhận. Bạn có thể liên hệ ORORA với mã đơn bên trên.": {"en": "We received your order but couldn’t send a confirmation email. Contact ORORA with the order number above.", "ja": "ご注文を受け付けましたが、確認メールを送信できませんでした。上記の注文番号を添えてORORAまでお問い合わせください。"},
  "Thông tin đơn đã nhận": {"en": "Order confirmation", "ja": "ご注文内容の確認"},
  "✓ Đã chép": {"en": "✓ Copied", "ja": "✓ コピー済み"},
  "Sao chép": {"en": "Copy", "ja": "コピー"},
  "Tiến trình đơn hàng": {"en": "Order progress", "ja": "ご注文の状況"},
  "Mã QR chuyển khoản VietQR": {"en": "VietQR bank transfer code", "ja": "振込用VietQRコード"},
  "Chỉ chuyển khoản 1 lần — hệ thống tự xác nhận ngay khi tiền về.": {"en": "Transfer only once. We’ll confirm automatically when we receive your payment.", "ja": "お振り込みは1回のみお願いします。入金後、自動で確認されます。"},
  "Quét mã để chuyển khoản. ORORA sẽ kiểm tra và xác nhận thủ công.": {"en": "Scan to pay. ORORA will verify your transfer manually.", "ja": "コードを読み取ってお振り込みください。ORORAが手動で入金を確認します。"},
  "Đang chờ xác nhận chuyển khoản tự động…": {"en": "Waiting for automatic payment confirmation…", "ja": "入金の自動確認を待っています…"},
  "Thanh toán bằng ứng dụng": {"en": "Pay by app", "ja": "アプリで支払う"},
  "Ngân hàng": {"en": "Bank", "ja": "銀行"},
  "Tải ảnh mã QR, mở MoMo rồi chọn ảnh trong mục Quét mã.": {"en": "Save the QR code, open MoMo and select the image in Scan.", "ja": "QRコードを保存し、MoMoのスキャン画面で画像を選択してください。"},
  "Mở MoMo": {"en": "Open MoMo", "ja": "MoMoを開く"},
  "Tìm ngân hàng": {"en": "Find your bank", "ja": "銀行を検索"},
  "Tìm tên ngân hàng hoặc ứng dụng": {"en": "Search by bank or app name", "ja": "銀行名またはアプリ名で検索"},
  "Chọn ứng dụng ngân hàng của bạn": {"en": "Choose your banking app", "ja": "銀行アプリを選択"},
  "Không tìm thấy ngân hàng phù hợp.": {"en": "No matching banks found.", "ja": "該当する銀行が見つかりません。"},
  "Kiểm tra người nhận và số tiền trước khi xác nhận.": {"en": "Check the recipient and amount before confirming.", "ja": "確定前に振込先と金額をご確認ください。"},
  "Tải mã QR rồi chọn ảnh trong ứng dụng để điền thông tin đơn.": {"en": "Download the QR code and select it in the app to fill in the order details.", "ja": "QRコードを保存し、アプリで画像を選択すると注文情報が入力されます。"},
  "Mở {{bank}}": {"en": "Open {{bank}}", "ja": "{{bank}}を開く"},
  "Quét mã trên màn hình hoặc tải ảnh để mở trong ứng dụng.": {"en": "Scan the code on screen or download the image to open it in your app.", "ja": "画面のコードを読み取るか、画像を保存してアプリで開いてください。"},
  "Tải ảnh mã QR": {"en": "Download QR code", "ja": "QRコードを保存"},
  "Số tài khoản": {"en": "Account number", "ja": "口座番号"},
  "Chủ tài khoản": {"en": "Account holder", "ja": "口座名義"},
  "Số tiền": {"en": "Amount", "ja": "金額"},
  "Nội dung chuyển khoản": {"en": "Transfer reference", "ja": "振込メモ"},
  "ORORA sẽ gửi thông tin tài khoản ngân hàng ngay khi xác nhận đơn hàng của bạn. Nội dung chuyển khoản:": {"en": "ORORA will send bank details once your order is confirmed. Transfer reference:", "ja": "注文確定後にORORAから振込先をご案内します。振込メモ："},
  "ORORA sẽ báo giá khi xác nhận": {"en": "ORORA will confirm the price", "ja": "注文確認時にORORAが価格をご案内します"},
  "Ưu đãi": {"en": "Discount", "ja": "割引"},
  "Xác nhận sau": {"en": "To be confirmed", "ja": "後ほど確定"},
  "ORORA sẽ xác nhận tổng tiền": {"en": "ORORA will confirm the total", "ja": "ORORAが合計金額をご案内します"},
  "Địa chỉ nhận hàng": {"en": "Delivery address", "ja": "お届け先住所"},
  "Ghi chú": {"en": "Notes", "ja": "備考"},
  "Cảm ơn bạn đã đặt hàng tại ORORA. Vui lòng chuyển khoản theo thông tin bên dưới, ORORA sẽ tự xác nhận khi nhận được tiền.": {"en": "Thank you for ordering from ORORA. Please use the bank details below. We’ll confirm automatically when we receive your payment.", "ja": "ご注文ありがとうございます。下記の口座にお振り込みください。入金後、自動で確認されます。"},
  "Đã lưu ảnh đơn hàng vào máy.": {"en": "Order image saved to your device.", "ja": "注文画像を保存しました。"},
  "Chưa lưu được ảnh. Vui lòng thử lại.": {"en": "Couldn’t save the image. Please try again.", "ja": "画像を保存できませんでした。もう一度お試しください。"},
  "Đang chuẩn bị ảnh đơn hàng… vui lòng bấm lại sau giây lát.": {"en": "Preparing your order image. Please try again shortly.", "ja": "注文画像を準備中です。少し待ってからもう一度お試しください。"},
  "Đang lưu ảnh đơn hàng và mở Zalo…": {"en": "Saving your order image and opening Zalo…", "ja": "注文画像を保存してZaloを開いています…"},
  "Đã lưu ảnh đơn hàng — khi qua Zalo bạn có thể chọn ảnh vừa lưu để gửi ngay.": {"en": "Order image saved. Select it in Zalo to send it.", "ja": "注文画像を保存しました。Zaloで画像を選択して送信してください。"},
  "Chưa lưu được ảnh đơn hàng. Bạn có thể bấm nút Lưu ảnh đơn hàng bên dưới.": {"en": "Couldn’t save the image. Try Save order image below.", "ja": "画像を保存できませんでした。下の注文画像の保存ボタンをお試しください。"},
  "Đã mở chia sẻ kèm ảnh đơn hàng — chọn Zalo để gửi trực tiếp cho ORORA.": {"en": "Choose Zalo to send the order image directly to ORORA.", "ja": "Zaloを選択すると注文画像をORORAに直接送れます。"},
  "Đã hủy chia sẻ. Bạn có thể bấm lại hoặc dùng nút Lưu ảnh đơn hàng bên dưới.": {"en": "Sharing cancelled. Try again or save the image below.", "ja": "共有をキャンセルしました。再度お試しいただくか、下のボタンで画像を保存してください。"},
  "Chưa mở được hộp chia sẻ. Bấm Zalo thêm một lần nữa để lưu ảnh và mở Zalo.": {"en": "Couldn’t open sharing. Tap Zalo again to save the image and open Zalo.", "ja": "共有画面を開けませんでした。もう一度Zaloを押して画像を保存し、Zaloを開いてください。"},
  "Đang tạo ảnh…": {"en": "Creating image…", "ja": "画像を作成中…"},
  "Tải ảnh": {"en": "Download image", "ja": "画像を保存"},
  "Bắt đầu cuộc trò chuyện mới": {"en": "Start a new chat", "ja": "新しいチャットを開始"},
  "Cuộc trò chuyện mới": {"en": "New chat", "ja": "新規チャット"},
  "Đóng chat": {"en": "Close chat", "ja": "チャットを閉じる"},
  "Cuộc trò chuyện với ORORA": {"en": "Chat with ORORA", "ja": "ORORAとのチャット"},
  "Chọn nhu cầu tư vấn": {"en": "What would you like help with?", "ja": "ご相談内容を選択"},
  "Tin nhắn của bạn": {"en": "Your message", "ja": "メッセージを入力"},
  "Gửi tin nhắn": {"en": "Send message", "ja": "メッセージを送信"},
  "Tìm sản phẩm ORORA…": {"en": "Search ORORA products…", "ja": "ORORAの商品を検索…"},
  "Đang tải sản phẩm…": {"en": "Loading products…", "ja": "商品を読み込んでいます…"},
  "Chưa tải được danh sách sản phẩm.": {"en": "Couldn’t load products.", "ja": "商品を読み込めませんでした。"},
  "Không tìm thấy sản phẩm phù hợp.": {"en": "No matching products found.", "ja": "該当する商品が見つかりません。"},
  "Trợ lý AI tư vấn sản phẩm": {"en": "AI product advisor", "ja": "AI商品アドバイザー"},
  "Hỗ trợ mua sắm cùng ORORA": {"en": "Shopping support from ORORA", "ja": "ORORAのお買い物サポート"},
  "ORORA lắng nghe bạn": {"en": "How can we help?", "ja": "お気軽にご相談ください"},
  "Trợ lý AI · Thông tin từ ORORA": {"en": "AI assistant · Information from ORORA", "ja": "AIアシスタント · ORORA提供の情報"},
  "Trả lời theo thông tin cửa hàng": {"en": "Based on information from the store", "ja": "店舗の情報に基づいて回答します"},
  "Gặp ORORA": {"en": "Talk to ORORA", "ja": "ORORAに相談"},
  "ORORA đang trả lời…": {"en": "ORORA is typing…", "ja": "ORORAが入力中…"},
  "Thử gửi lại": {"en": "Try sending again", "ja": "再送信"},
  "Bạn": {"en": "You", "ja": "あなた"},
  "Cảm ơn bạn đã đặt hàng tại ORORA. Chúng tôi sẽ liên hệ xác nhận trong thời gian sớm nhất.": {en:"Thank you for ordering from ORORA. We’ll contact you shortly to confirm.",ja:"ご注文ありがとうございます。まもなくORORAから確認のご連絡をいたします。"},
  "207A Nguyễn Văn Thủ, Tân Định, HCM": {en:"207A Nguyễn Văn Thủ, Tân Định, Ho Chi Minh City",ja:"ホーチミン市タンディン、グエンヴァントゥー通り207A"},
  "Dạng lưới": {"en": "Grid view", "ja": "グリッド表示"},
  "Dạng trượt": {"en": "Carousel view", "ja": "スライド表示"},
  "Mở danh sách": {"en": "Open menu", "ja": "メニューを開く"},
  "Mở menu": {"en": "Open menu", "ja": "メニューを開く"},
  "Đóng menu": {"en": "Close menu", "ja": "メニューを閉じる"},
  "Tìm kiếm nhanh sản phẩm": {"en": "Quick product search", "ja": "商品のクイック検索"},
  "Nhập tên sản phẩm cần tìm": {"en": "Enter a product name", "ja": "商品名を入力"},
  "Sản phẩm trước": {"en": "Previous product", "ja": "前の商品"},
  "Sản phẩm sau": {"en": "Next product", "ja": "次の商品"},
  "Ảnh phụ": {"en": "Thumbnail", "ja": "サムネイル"},
  "Ảnh phụ trước": {"en": "Previous thumbnail", "ja": "前のサムネイル"},
  "Ảnh phụ sau": {"en": "Next thumbnail", "ja": "次のサムネイル"},
  "Ảnh": {"en": "Image", "ja": "画像"},
  "Xem ảnh lớn": {"en": "View larger image", "ja": "画像を拡大"},
  "Xem toàn màn hình": {"en": "View full screen", "ja": "全画面表示"},
  "Phóng to ảnh toàn màn hình": {"en": "Open full-screen image", "ja": "画像を全画面で開く"},
  "Chat với ORORA": {"en": "Chat with ORORA", "ja": "ORORAとチャット"},
  "Đóng chat với ORORA": {"en": "Close chat", "ja": "チャットを閉じる"},
  "Trò chuyện với ORORA, kéo để di chuyển": {"en": "Chat with ORORA. Drag to move.", "ja": "ORORAとチャット。ドラッグして移動できます。"},
  "Mô tả": {"en": "Description", "ja": "商品説明"},
  "Sản Phẩm": {"en":"Products","ja":"商品一覧"},
  "Về Orora": {"en":"About Orora","ja":"Ororaについて"},
  "Điều khoản & chính sách": {"en":"Terms & policies","ja":"利用規約・ポリシー"},
  "Mạng xã hội": {"en":"Social media","ja":"公式SNS"},
  "Đăng ký nhận ngay": {"en":"Sign up for","ja":"登録して"},
  "đặc quyền": {"en":"exclusive benefits","ja":"限定特典を受け取る"},
  "Orora sẽ liên hệ xác nhận đơn COD": {"en":"Orora will contact you to confirm your cash on delivery order.","ja":"代金引換のご注文について、Ororaより確認のご連絡をいたします。"},
  "Cảm ơn bạn đã tin tưởng đặt hàng tại Orora": {"en":"Thank you for ordering from Orora.","ja":"Ororaでご注文いただき、ありがとうございます。"},
  "Độ uy tín sản phẩm của Orora": {"en":"How can I verify the quality of Orora products?","ja":"Ororaの商品の品質について教えてください。"},
  "LOOKBOOK": {"en":"LOOKBOOK","ja":"ルックブック"},
  "Cảm nhận chân thực": {"en":"Experience","ja":"肌で感じる"},
  "từng giọt tinh chất": {"en":"every drop","ja":"美容液の一滴一滴"},
  "Khám phá chất sản phẩm mịn nhẹ, cách sử dụng và trải nghiệm thực tế cùng ORORA.": {"en":"Discover the light, smooth texture and see how to use ORORA products in your daily routine.","ja":"ORORAのなめらかで軽いテクスチャーや使い方、実際の使用感をご覧ください。"},
  "tốt quá": {"en":"So good!","ja":"とても良いです！"},
  "Bọt rửa Whip Care mình dùng ổn nha, dạng bọt nên vệ sinh tốt hơn, giảm tình trạng ngứa ngáy khó chịu.": {"en":"Whip Care works well for me. The foam makes it easier to wash and helps relieve the itching and discomfort.","ja":"Whip Careは私に合っていました。泡で洗いやすく、かゆみや不快感も和らぎました。"},
  "Bao bì xinh. Mình đã mua tặng bạn thân.": {"en":"The packaging is lovely. I bought it for my best friend.","ja":"パッケージが可愛くて、親友へのプレゼントに買いました。"},
  "Mê cái White Gel bên này, dùng hiệu quả, vùng nhạy cảm sáng lên 2 tone luôn": {"en":"I love this White Gel. It worked for me and my intimate area looks two shades brighter.","ja":"このWhite Gelが大好きです。私には効果があって、デリケートゾーンが2トーン明るくなったように感じます。"},
  "ORORA – Chăm sóc cơ thể chuẩn Y khoa Nhật Bản": {"en":"ORORA – Japanese medical-grade body care","ja":"ORORA – 日本の皮膚科学発想のボディケア"},
  "Hỗ trợ tư vấn & đặt qua kênh khác": {"en":"Advice and other ways to order","ja":"ご相談・その他のご注文方法"},
  "Trang không tồn tại": {"en":"Page not found","ja":"ページが見つかりません"},
  "Về trang chủ": {"en":"Back to home","ja":"ホームに戻る"},
  "Quý khách được kiểm tra ngoại quan kiện hàng khi nhận. Nếu sản phẩm bị lỗi từ nhà sản xuất, hư hỏng do vận chuyển hoặc giao sai phân loại, vui lòng liên hệ ORORA trong vòng 7 ngày kể từ ngày nhận hàng kèm mã đơn để được hỗ trợ đổi mới hoặc hoàn tiền.": {"en":"You can inspect the outside of the parcel upon delivery. If an item has a manufacturing defect, is damaged in transit or is the wrong variant, contact ORORA within 7 days of receipt with your order code for help with a replacement or refund.","ja":"お受け取りの際に荷物の外装をご確認いただけます。製造上の不具合や配送中の破損、ご注文と異なる種類の商品が届いた場合は、商品到着後7日以内に注文番号を添えてORORAまでご連絡ください。交換または返金についてご案内します。"},
  "Thông tin họ tên, số điện thoại, email và địa chỉ nhận hàng của quý khách chỉ được ORORA sử dụng để xác nhận đơn, gửi thông báo trạng thái đơn hàng, giao nhận và hỗ trợ sau bán hàng. ORORA không chia sẻ thông tin cá nhân cho bên thứ ba ngoài đơn vị vận chuyển phục vụ chính đơn hàng của quý khách.": {"en":"ORORA uses your name, phone number, email and delivery address only to confirm your order, send status updates, arrange delivery and provide after-sales support. We share your personal information only with the carrier handling your order.","ja":"ORORAは、お名前、電話番号、メールアドレス、お届け先を、ご注文の確認、状況のお知らせ、配送、アフターサポートにのみ使用します。お客様の個人情報は、ご注文の配送を担当する配送業者以外の第三者には提供しません。"},
  "Mỗi đơn hàng trên website đều được cấp mã đơn riêng để tra cứu tại trang": {"en":"Use the unique code issued for each online order to check its status here","ja":"オンラインで発行された注文番号で、こちらから状況を確認できます"},
  "Mỗi đơn hàng trên website đều được cấp mã đơn riêng để ORORA xác nhận và hỗ trợ nhanh.": {"en":"Each online order has a unique code to help ORORA confirm it and provide support.","ja":"ご注文の確認やお問い合わせに使用する注文番号が、ご注文ごとに発行されます。"},
  "Ví dụ: Chúc mừng sinh nhật, thương gửi…": {"en":"For example, Happy birthday, with love…","ja":"例　お誕生日おめでとう。心を込めて…"},
  "ORORA viết tay lời nhắn lên thiệp và không kèm hóa đơn giá trong hộp quà.": {"en":"ORORA will handwrite your card and leave the price out of the gift box.","ja":"ORORAがカードにメッセージを手書きし、金額のわかる明細は同封しません。"},
  "Chưa thu tiền tại bước đặt đơn. ORORA sẽ hướng dẫn thanh toán sau khi tiếp nhận.": {"en":"No payment is taken now. ORORA will send payment instructions after receiving your order.","ja":"この時点ではお支払いは発生しません。ご注文受付後にORORAよりお支払い方法をご案内します。"},
  "Đơn chưa thanh toán": {"en":"Payment pending","ja":"お支払いが完了していません"},
  "Bạn chưa hoàn tất chuyển khoản cho đơn {{code}}. Nếu thoát mà không thanh toán, ORORA sẽ hủy đơn để giữ hàng cho khách khác.": {"en":"Your transfer for order {{code}} is incomplete. If you leave without paying, ORORA will cancel the order and release the reserved items.","ja":"注文 {{code}} のお振り込みが完了していません。お支払い前に閉じると、ORORAはご注文をキャンセルし、商品の取り置きを解除します。"},
  "Tiếp tục thanh toán": {"en":"Continue payment","ja":"お支払いを続ける"},
  "Hủy đơn này": {"en":"Cancel this order","ja":"注文をキャンセル"},
  "Đơn sẽ tự hủy nếu chưa thanh toán sau {{minutes}} phút.": {"en":"Unpaid orders are automatically cancelled after {{minutes}} minutes.","ja":"{{minutes}}分以内にお支払いがない場合、ご注文は自動的にキャンセルされます。"},
  "Ảnh có thông tin người nhận. Trên điện thoại hỗ trợ chia sẻ, ấn Zalo sẽ mở hộp chọn gửi kèm ảnh; nếu không hỗ trợ sẽ tải ảnh dự phòng.": {"en":"The image contains recipient details. Tap Zalo to share it on supported phones or download it on other devices.","ja":"画像にはお届け先情報が含まれます。Zaloをタップすると、対応端末では共有画面が開き、それ以外では画像がダウンロードされます。"},
  "Liên hệ ORORA": {"en":"Contact ORORA","ja":"ORORAへのお問い合わせ"},
  "Cần hỗ trợ về đơn hoặc chuyển khoản? Nhắn ORORA qua Zalo": {"en":"Need help with your order or transfer? Message ORORA on Zalo.","ja":"ご注文やお振り込みについては、ZaloでORORAまでお問い合わせください。"},
  "Liên hệ qua Zalo": {"en":"Contact us on Zalo","ja":"Zaloで問い合わせる"},
  "Liên hệ qua Facebook": {"en":"Contact us on Facebook","ja":"Facebookで問い合わせる"},
  "Sau khi nhận được chuyển khoản, ORORA sẽ tự xác nhận đơn và chuẩn bị giao hàng sớm nhất. Nếu cần hỗ trợ, bạn có thể liên hệ ORORA qua Zalo bên trên.": {"en":"Once your transfer arrives, ORORA will confirm your order and prepare it for delivery. For help, contact us on Zalo above.","ja":"ご入金の確認後、ORORAがご注文を確定し、発送準備を進めます。お問い合わせは上記のZaloをご利用ください。"},
  "ORORA · Chia sẻ trải nghiệm": {"en":"ORORA · Share your experience","ja":"ORORA · ご感想をお聞かせください"},
  "Đánh giá sản phẩm": {"en":"Product reviews","ja":"商品レビュー"},
  "Cảm ơn bạn đã tin chọn ORORA. Chấm sao và viết vài dòng cho từng sản phẩm — đánh giá sẽ hiển thị kèm nhãn “Đã mua hàng” sau khi ORORA kiểm duyệt.": {"en":"Thank you for choosing ORORA. Rate each product and leave a short review. Once approved, it will appear with a Verified purchase badge.","ja":"ORORAをご利用いただきありがとうございます。商品ごとに星とコメントでご評価ください。承認後、「購入済み」マーク付きで掲載されます。"},
  "Tên hiển thị": {"en":"Display name","ja":"表示名"},
  "Sản phẩm dùng thế nào, có hợp với bạn không…": {"en":"How did the product work for you?","ja":"使い心地やご感想をお聞かせください…"},
  "Gửi đánh giá": {"en":"Submit review","ja":"レビューを送信"},
  "Cảm ơn bạn! Đánh giá sẽ hiển thị sau khi ORORA kiểm duyệt.": {"en":"Thank you! Your review will appear after approval.","ja":"ありがとうございます。確認後にレビューを掲載します。"},
  "Liên kết đánh giá không hợp lệ hoặc đã hết hạn. Vui lòng mở lại từ email ORORA.": {"en":"This review link is invalid or has expired. Please reopen it from your ORORA email.","ja":"レビュー用リンクが無効か、期限が切れています。ORORAからのメールにあるリンクをもう一度開いてください。"},
  "Đang tải đơn hàng…": {"en":"Loading your order…","ja":"ご注文を読み込んでいます…"},
  "Chọn số sao": {"en":"Choose a rating","ja":"星の数を選んでください"},
  "Không hài lòng": {"en":"Very dissatisfied","ja":"とても不満"},
  "Chưa ổn": {"en":"Dissatisfied","ja":"不満"},
  "Bình thường": {"en":"Neutral","ja":"普通"},
  "Hài lòng": {"en":"Satisfied","ja":"満足"},
  "Rất hài lòng": {"en":"Very satisfied","ja":"とても満足"},
  "Đang chờ duyệt — bạn vẫn có thể sửa trước khi ORORA duyệt.": {"en":"You can edit your review until it is approved.","ja":"承認されるまでは編集できます。"},
  "Đánh giá đã được duyệt và đang hiển thị. Cảm ơn bạn!": {"en":"Your review is published. Thank you!","ja":"レビューを掲載しました。ありがとうございます！"},
  "Đánh giá đã được ghi nhận.": {"en":"Review received.","ja":"レビューを受け付けました。"},
  "Chọn số sao và viết nhận xét cho ít nhất một sản phẩm.": {"en":"Rate and review at least one product.","ja":"少なくとも1つの商品に星とコメントを入力してください。"},
  "Chọn số sao cho sản phẩm bạn đã viết nhận xét.": {"en":"Choose a rating for each product you reviewed.","ja":"コメントを入力した商品の星の数を選んでください。"},
  "Viết vài dòng nhận xét (ít nhất 10 ký tự) để ORORA và khách khác tham khảo nhé.": {"en":"Write at least 10 characters to help other shoppers.","ja":"ほかのお客様の参考になるよう10文字以上でご記入ください。"},
  "Chưa gửi được đánh giá. Vui lòng thử lại sau.": {"en":"Could not submit your review. Please try again.","ja":"送信できませんでした。もう一度お試しください。"},
  "Đang chuẩn bị mã QR. Vui lòng thử lại sau ít giây.": {en:"Preparing your QR code. Try again in a few seconds.",ja:"QRコードを準備中です。数秒後にもう一度お試しください。"},
  "Đã tiếp nhận": {en:"Order received",ja:"ご注文受付"},
  "ORORA đã nhận {{amount}} cho đơn {{code}} và sẽ chuẩn bị giao hàng.": {en:"ORORA received {{amount}} for order {{code}} and will prepare it for shipment.", ja:"ご注文 {{code}} のお支払い {{amount}} を確認しました。発送の準備を進めます。"},
  "Xác nhận & đóng gói": {en:"Confirm and pack",ja:"確認・梱包"},
  "Giao tận nơi": {en:"Delivery",ja:"お届け"},
  "Còn hàng": {"en": "In stock", "ja": "在庫あり"},
  "Số tiền nhận được chưa đủ. Vui lòng liên hệ ORORA với mã đơn để đối soát trước khi chuyển thêm.": {"en": "We received a partial payment. Contact ORORA with your order code before sending any more money.", "ja": "お支払い額が不足しています。追加でお振り込みになる前に、注文番号を添えてORORAにお問い合わせください。"},
  "ORORA đang đối soát khoản thanh toán. Vui lòng không chuyển thêm tiền.": {"en": "ORORA is verifying your payment. Please do not send another transfer.", "ja": "お支払いを確認中です。重複して振り込まないでください。"},
  "ORORA sẽ kiểm tra chuyển khoản thủ công. Vui lòng chỉ chuyển một lần và giữ lại biên lai.": {"en": "ORORA will verify your transfer manually. Please pay only once and keep the receipt.", "ja": "ORORAが入金を確認いたします。お振り込みは一度だけ行い、明細を保管してください。"},
  "Xịt khử mùi chuyên biệt, hỗ trợ kiểm soát mùi cơ thể và mồ hôi, với công thức dược mỹ phẩm từ Nhật Bản.": {"en": "A deodorizing mist for intimate areas that helps control odor and perspiration, developed with a Japanese skincare formula.", "ja": "日本のスキンケア処方を採用し、デリケートゾーンのニオイや汗を抑えるミストです。"},
  "Gel dưỡng trắng nâng tone, cải thiện thâm sạm cho vùng da nhạy cảm": {"en": "A brightening gel that helps even out the tone of delicate skin and reduce the appearance of dark spots.", "ja": "デリケートな肌のキメを整え、くすみをケアするブライトニングジェルです。"},
  "Dung dịch vệ sinh dạng bọt cho vùng nhạy cảm, giảm tình trạng ngứa ngày và kiểm soát mùi khó chịu": {"en": "A gentle intimate foam wash that helps relieve itching and control unwanted odor.", "ja": "かゆみや気になるニオイを抑えるデリケートゾーン用泡ソープです。"},
  "Đã hủy đơn. Sản phẩm đã được trả lại kho, bạn có thể đặt lại bất cứ lúc nào.": {"en": "Order cancelled. You can place a new order at any time.", "ja": "注文をキャンセルしました。いつでも再注文できます。"},
  "Đang chuẩn bị mã QR cho đơn hàng…": {"en": "Preparing your payment QR code…", "ja": "お支払い用のQRコードを準備しています…"},
  "Đã nhận thanh toán thành công!": {"en": "Payment received!", "ja": "お支払いを確認しました。"},

  "Nhập mã đơn gồm 4–40 ký tự, dùng chữ cái, số, dấu gạch ngang hoặc gạch dưới.": {"en": "Enter a 4–40 character order code using letters, numbers, hyphens or underscores.", "ja": "注文番号は半角英数字、ハイフン、アンダースコアを使い、4～40文字で入力してください。"},
  "Nhập số điện thoại gồm 7 đến 15 chữ số.": {"en": "Enter a phone number with 7 to 15 digits.", "ja": "電話番号を7～15桁で入力してください。"},
  "Nhập số điện thoại đặt hàng hoặc 4 số cuối.": {"en": "Enter your phone number or its last four digits.", "ja": "ご注文時の電話番号または下4桁を入力してください。"},
  "Chính sách bảo mật & đổi trả": {"en": "Privacy and returns policy", "ja": "プライバシー・返品ポリシー"},
  "Đóng form? Thông tin liên hệ vẫn được giữ trong tab này.": {"en": "Close checkout? Your contact details will stay in this tab.", "ja": "注文画面を閉じますか？連絡先はこのタブに保持されます。"},
  "Bỏ thông tin đặt hàng vừa nhập?": {"en": "Discard the order details you entered?", "ja": "入力した注文内容を破棄しますか？"},
  "Tiếp tục nhập": {"en": "Keep editing", "ja": "入力を続ける"},
  "Đóng form": {"en": "Close checkout", "ja": "閉じる"},
  "Thay đổi": {"en": "Edit", "ja": "変更"},
  "Thu gọn": {"en": "Collapse", "ja": "閉じる"},
  "Mã quà": {"en": "Promo code", "ja": "クーポンコード"},
  "Áp dụng": {"en": "Apply", "ja": "適用"},
  "Đã áp dụng": {"en": "Applied", "ja": "適用済み"},
  "Bạn tiết kiệm": {"en": "You save", "ja": "割引額"},
  "Nhận tin về sản phẩm mới và mã quà từ ORORA (tùy chọn).": {"en": "Send me ORORA product news and offers (optional).", "ja": "ORORAの新商品やクーポン情報を受け取る（任意）。"},
  "🎁 Gói quà & thiệp lời nhắn": {"en": "🎁 Gift wrapping and card", "ja": "🎁 ラッピングとメッセージカード"},
  "Gói quà giúp tôi": {"en": "Wrap my gift", "ja": "ギフト包装を希望する"},
  "Lời nhắn trên thiệp (không bắt buộc)": {"en": "Card message (optional)", "ja": "カードのメッセージ（任意）"},
  "Hãy áp dụng mã hoặc xóa mã trước khi đặt hàng.": {"en": "Apply or remove the code before placing your order.", "ja": "注文する前にコードを適用または削除してください。"},
  "Chưa kiểm tra được mã.": {"en": "Could not check the code. Please try again.", "ja": "コードを確認できませんでした。もう一度お試しください。"},
  "Phí giao hàng được tính tự động theo Tỉnh/Thành phố và Phường/Xã trước khi quý khách xác nhận đặt đơn.": {"en": "Shipping is calculated automatically from your delivery address before you confirm your order.", "ja": "ご注文の確定前に、配送先住所に基づいて送料が自動で計算されます。"},
  "Phí giao hàng sẽ được xác nhận sau.": {"en": "Shipping costs will be confirmed later.", "ja": "送料は後ほどご案内します。"},
  "🎉 Đơn của bạn được miễn phí vận chuyển": {"en": "🎉 Your order ships free", "ja": "🎉 このご注文は送料無料です"},
  "Chưa tải được ảnh.": {"en":"Could not load the image.","ja":"画像を読み込めませんでした。"},
  "Thử lại": {"en":"Retry","ja":"再試行"},
  "Miễn phí giao hàng cho đơn trên {{threshold}} tại khu vực hỗ trợ": {"en":"Free shipping on orders over {{threshold}} in eligible areas","ja":"対象地域では{{threshold}}を超えるご注文で送料無料"},
  "Đang mở form đặt hàng…": {"en":"Opening checkout…","ja":"注文フォームを開いています…"},
  "Chưa tải được form. Bạn vui lòng thử lại.": {"en":"Could not load checkout. Please try again.","ja":"注文フォームを読み込めませんでした。もう一度お試しください。"},
  "Mua thêm {{amount}} để được miễn phí vận chuyển": {"en": "Add {{amount}} more to get free shipping", "ja": "あと{{amount}}のご購入で送料無料"},
  "Mua thêm {{amount}} để được miễn phí giao hàng": {"en": "Add {{amount}} more to get free shipping", "ja": "あと{{amount}}のご購入で送料無料"},
  "Tuyệt! Đơn đã đạt mức miễn phí giao hàng 🎉": {"en": "Great! Your order now ships free 🎉", "ja": "送料無料になりました 🎉"},
  "Tiến độ miễn phí giao hàng": {"en": "Free shipping progress", "ja": "送料無料までの進捗"},
  "Miễn phí": {"en": "Free", "ja": "無料"},
  "Đơn đã đạt ngưỡng miễn phí vận chuyển.": {"en": "Your order qualifies for free shipping.", "ja": "送料無料の条件を満たしています。"},
  "Chưa có phí giao hàng cho địa chỉ này. Vui lòng liên hệ ORORA.": {"en": "Shipping is unavailable for this address. Please contact ORORA.", "ja": "この住所の送料を計算できません。ORORAへお問い合わせください。"},
  "Lưu ảnh": {"en": "Save image", "ja": "画像を保存"},
  "Chia sẻ": {"en": "Share", "ja": "共有"},
  "Mở ảnh gốc": {"en": "Open original image", "ja": "元の画像を開く"},
  "Ảnh trước": {"en": "Previous image", "ja": "前の画像"},
  "Ảnh sau": {"en": "Next image", "ja": "次の画像"},
  "Đóng ảnh": {"en": "Close image", "ja": "画像を閉じる"},
  "Thu nhỏ ảnh": {"en": "Zoom out", "ja": "縮小"},
  "Phóng to ảnh": {"en": "Zoom in", "ja": "拡大"},
  "Đóng cửa sổ": {"en": "Close dialog", "ja": "閉じる"},
  "Hãy mở ảnh gốc để lưu bằng trình duyệt.": {"en": "Open the original image to save it in your browser.", "ja": "元の画像を開き、ブラウザーで保存してください。"},
  "Đã sao chép liên kết ảnh.": {"en": "Image link copied.", "ja": "画像のリンクをコピーしました。"},
  "Hãy mở ảnh gốc để sao chép liên kết.": {"en": "Open the original image to copy its link.", "ja": "元の画像を開いてリンクをコピーしてください。"},
  "← Về trang chủ": {"en": "← Back to home", "ja": "← ホームに戻る"},
  "ORORA · CHÍNH SÁCH & BẢO MẬT": {"en": "ORORA · POLICIES & PRIVACY", "ja": "ORORA · 規約とプライバシー"},
  "Điều khoản, Chính sách đổi trả & Bảo mật": {"en": "Terms, Returns & Privacy", "ja": "利用規約・返品・プライバシーポリシー"},
  "ORORA cam kết minh bạch thông tin sản phẩm, phí giao hàng và bảo mật dữ liệu khách hàng trong suốt quá trình đặt hàng và chăm sóc sau bán.": {"en": "ORORA is committed to clear product and shipping information and to protecting your data from checkout through after-sales support.", "ja": "ORORAは、ご注文からアフターサポートまで、商品情報と送料を明確にお伝えし、お客様の情報を保護します。"},
  "Cam kết từ ORORA": {"en": "Our commitments", "ja": "ORORAのお約束"},
  "1. Chính sách kiểm hàng & đổi trả": {"en": "1. Inspection and returns", "ja": "1. 商品の確認・返品"},
  "2. Đặt hàng, thanh toán & vận chuyển": {"en": "2. Ordering, payment and delivery", "ja": "2. ご注文・お支払い・配送"},
  "3. Chính sách bảo mật thông tin": {"en": "3. Privacy policy", "ja": "3. プライバシーポリシー"},
  "Liên hệ hỗ trợ": {"en": "Contact support", "ja": "サポートへのお問い合わせ"},
  "Mã QR chuyển khoản được tạo trên thiết bị từ thông tin tài khoản nhận, số tiền và nội dung thanh toán.": {"en": "The bank transfer QR code is generated on your device from the destination account, amount and payment reference.", "ja": "振込用QRコードは、振込先口座、金額、お支払い内容に基づき、お使いの端末で生成されます。"},
  // Navbar & Mobile Nav
  "Về Chúng Tôi": { en: "About Us", ja: "ブランド紹介" },
  "Về chúng tôi": { en: "About Us", ja: "ブランド紹介" },
  "Về ORORA": { en: "About ORORA", ja: "ORORAについて" },
  "Sản phẩm": { en: "Products", ja: "商品一覧" },
  "Tất cả sản phẩm": { en: "All Products", ja: "すべての商品" },
  "Liên Hệ": { en: "Contact", ja: "お問い合わせ" },
  "Liên hệ": { en: "Contact", ja: "お問い合わせ" },
  "Tra cứu đơn": { en: "Track Order", ja: "注文照会" },
  "Tra cứu đơn hàng": { en: "Track Order", ja: "注文照会" },
  "Trang chủ": { en: "Home", ja: "ホーム" },
  "Câu chuyện": { en: "Our Story", ja: "ストーリー" },
  "Nhận tin": { en: "Newsletter", ja: "ニュースレター" },
  "Đánh giá": { en: "Reviews", ja: "レビュー" },
  "Giỏ hàng": { en: "Cart", ja: "カート" },

  // Hero
  "WELCOME TO": { en: "WELCOME TO", ja: "WELCOME TO" },
  "Làn da": { en: "Your skin,", ja: "毎日、素肌を" },
  "mỗi ngày": { en: "every day", ja: "毎日" },
  "dịu nhẹ": { en: "gentle", ja: "やさしく" },
  "rạng rỡ": { en: "radiant", ja: "輝かしく" },
  "tự tin": { en: "confident", ja: "自信に満ちて" },
  "tỏa sáng": { en: "glowing", ja: "きらめく" },
  "Khám phá": { en: "Discover", ja: "詳しく見る" },
  "Xem sản phẩm": { en: "Shop Now", ja: "商品を見る" },
  "Dịu nhẹ cho da": { en: "Gentle on Skin", ja: "肌にやさしい処方" },
  "Thành phần thuần khiết": { en: "Pure Ingredients", ja: "厳選された純粋成分" },
  "Cấp ẩm sâu": { en: "Deep Hydration", ja: "深い潤いケア" },
  "ORORA ✦ SẢN PHẨM ✦ ORORA ✦": { en: "ORORA ✦ COLLECTION ✦ ORORA ✦", ja: "ORORA ✦ コレクション ✦ ORORA ✦" },
  "CUỘN": { en: "SCROLL", ja: "SCROLL" },

  // Ticker / Marquee
  "CHĂM SÓC DỊU NHẸ": { en: "GENTLE CARE", ja: "やさしいスキンケア" },
  "THÀNH PHẦN LÀNH TÍNH": { en: "CLEAN INGREDIENTS", ja: "厳選されたクリーン成分" },
  "TỎA SÁNG TỰ NHIÊN": { en: "NATURAL GLOW", ja: "自然な輝き" },
  "NUÔI DƯỠNG LÀN DA": { en: "SKIN NOURISHMENT", ja: "素肌へのうるおい" },

  // About / Story
  "CÂU CHUYỆN": { en: "OUR STORY", ja: "ブランドストーリー" },
  "Vẻ đẹp từ sự": { en: "Beauty born from", ja: "やさしさから生まれる" },
  "dịu dàng": { en: "gentleness", ja: "本来の美しさ" },
  "ORORA ra đời từ mong muốn mang đến những sản phẩm chăm sóc cơ thể lành tính, tinh tế và nâng niu làn da nhạy cảm mỗi ngày.": {
    en: "ORORA was born from a desire to craft gentle, refined body care that nurtures sensitive skin every single day.",
    ja: "ORORAは、敏感な素肌に毎日寄り添う、やさしく洗練されたボディケアをお届けしたいという想いから誕生しました。",
  },
  "Khách hàng tin dùng": { en: "Happy Customers", ja: "ご愛用のお客様" },
  "Thành phần chọn lọc": { en: "Curated Ingredients", ja: "厳選成分" },
  "Dịu nhẹ mỗi ngày": { en: "Gentle Daily Care", ja: "毎日のやさしいケア" },

  // Philosophy
  "✦ TRIẾT LÝ CỦA CHÚNG TÔI ✦": { en: "✦ OUR PHILOSOPHY ✦", ja: "✦ 私たちの哲学 ✦" },
  "TRÂN TRỌNG TỪNG CHÚT YÊU THƯƠNG DÀNH CHO CHÍNH MÌNH.": {
    en: "CHERISH EVERY GENTLE MOMENT OF SELF-LOVE.",
    ja: "自分自身を慈しむ、すべての瞬間を大切に。",
  },

  // Collection & Catalog Filters
  "BỘ SƯU TẬP": { en: "COLLECTION", ja: "コレクション" },
  "Bộ sưu tập": { en: "Collection", ja: "コレクション" },
  "Chăm sóc": { en: "Daily", ja: "毎日の" },
  "Tìm kiếm sản phẩm": { en: "Search products", ja: "商品を検索" },
  "Tìm theo tên hoặc mô tả…": { en: "Search by name or description…", ja: "商品名や説明で検索…" },
  "Danh mục": { en: "Category", ja: "カテゴリー" },
  "Trắng Da": { en: "Brightening", ja: "ブライトニング" },
  "Dưỡng Da": { en: "Skincare", ja: "スキンケア" },
  "Tất cả": { en: "All", ja: "すべて" },
  "Giá tăng dần": { en: "Price: low to high", ja: "価格が安い順" },
  "Giá giảm dần": { en: "Price: high to low", ja: "価格が高い順" },
  "Chờ phí giao hàng": { en: "Shipping pending", ja: "送料確認中" },
  "Ghi nhớ thông tin trên thiết bị này": { en: "Remember my details on this device", ja: "この端末に入力情報を保存する" },
  "Bỏ chọn để xóa thông tin đã ghi nhớ trên thiết bị.": { en: "Uncheck to remove saved details from this device.", ja: "チェックを外すと、この端末に保存した情報を削除します。" },
  "Sắp xếp": { en: "Sort by", ja: "並び替え" },
  "Mặc định": { en: "Featured", ja: "おすすめ順" },
  "Giá thấp đến cao": { en: "Price: Low to High", ja: "価格が安い順" },
  "Giá cao đến thấp": { en: "Price: High to Low", ja: "価格が高い順" },
  "Giá thấp": { en: "Low Price", ja: "安い順" },
  "Giá cao": { en: "High Price", ja: "高い順" },
  "Lọc & sắp xếp": { en: "Filter & Sort", ja: "絞り込み・並び替え" },
  "Lưới": { en: "Grid", ja: "グリッド" },
  "Trượt": { en: "Carousel", ja: "スライド" },
  "Tên A → Z": { en: "Name: A → Z", ja: "名前順 (A → Z)" },
  "Xem chi tiết": { en: "View Details", ja: "詳細を見る" },
  "Xem": { en: "View", ja: "詳細" },
  "Cách dùng": { en: "How to Use", ja: "ご使用方法" },
  "Thêm vào giỏ": { en: "Add to Cart", ja: "カートに追加" },
  "Mua ngay": { en: "Buy Now", ja: "今すぐ購入" },
  "Hết hàng": { en: "Sold Out", ja: "在庫切れ" },
  "Còn ít": { en: "Low Stock", ja: "残りわずか" },

  // Product Discovery (Needs & FAQ)
  "Chọn sản phẩm theo nhu cầu": { en: "Shop by Skin Need", ja: "お悩みから選ぶ" },
  "Chọn nhu cầu của bạn để xem gợi ý phù hợp từ ORORA.": {
    en: "Select your care need to discover our tailored recommendations.",
    ja: "気になるお悩みを選んで、あなたにぴったりのアイテムを見つけましょう。",
  },
  "Xem tất cả sản phẩm": { en: "View All Products", ja: "すべての商品を見る" },
  "Câu hỏi thường gặp": { en: "Frequently Asked Questions", ja: "よくあるご質問" },

  // Features
  "Nâng cấp bản thân": { en: "Elevate Your Daily Ritual", ja: "毎日のケアを特別な時間に" },
  "Thành phần lành tính": { en: "Gentle Formula", ja: "肌にやさしい処方" },
  "Công thức ưu tiên chiết xuất thiên nhiên, phù hợp cả làn da nhạy cảm.": {
    en: "Formulated with nature-derived extracts, safe even for delicate skin.",
    ja: "植物由来成分を中心に処方し、敏感肌の方にも心地よくお使いいただけます。",
  },
  "Cấp ẩm suốt ngày dài": { en: "All-Day Comfort", ja: "一日中続くうるおい" },
  "Thấm nhanh, không bết dính, để da mềm mượt từ sáng đến tối.": {
    en: "Fast-absorbing and non-sticky, keeping skin silky smooth from morning to night.",
    ja: "すっと馴染んでベタつかず、朝から夜までなめらかな素肌を保ちます。",
  },
  "Hương thơm thanh tao": { en: "Subtle Elegance", ja: "上品でやさしい香り" },
  "Mùi hương nhẹ nhàng như một khoảnh khắc thư giãn cho riêng bạn.": {
    en: "A delicate scent that turns daily care into a calming private ritual.",
    ja: "ふわりと広がる心地よい香りが、リラックスタイムを彩ります。",
  },
  "Đóng gói tinh tế": { en: "Thoughtful Packaging", ja: "洗練されたパッケージ" },
  "Thiết kế xinh xắn, làm quà tặng cho chính mình hay người thương đều đẹp.": {
    en: "Minimalist beauty—lovely as a treat for yourself or a gift for someone special.",
    ja: "自分へのご褒美にも、大切な方へのギフトにもぴったりな上品なデザイン。",
  },

  // Reviews
  "CẢM NHẬN": { en: "TESTIMONIALS", ja: "お客様の声" },
  "Được": { en: "Loved", ja: "多くのお客様に" },
  "yêu thích": { en: "by women", ja: "愛されて" },
  "bởi những cô nàng như bạn": { en: "just like you", ja: "います" },
  "Da mình mềm và dịu hơn hẳn sau vài tuần dùng. Mùi hương rất dễ chịu.": {
    en: "My skin feels noticeably softer and calmer after a few weeks. The scent is so pleasant.",
    ja: "数週間使って肌がしっとり落ち着きました。香りもとても心地よいです。",
  },
  "Bao bì xinh, dùng lên không bết dính. Mình đã mua tặng bạn thân.": {
    en: "Lovely packaging and zero stickiness. I already bought another one as a gift for my best friend.",
    ja: "パッケージも可愛くてベタつかないので、友人へのプレゼントにも購入しました。",
  },
  "Sản phẩm nhẹ nhàng, phù hợp da nhạy cảm như mình.": {
    en: "Super gentle and soothing—perfect for sensitive skin like mine.",
    ja: "とてもマイルドな使い心地で、敏感肌の私にもぴったりでした。",
  },

  // Newsletter
  "Nhận ưu đãi": { en: "Exclusive", ja: "最新情報と" },
  "ngay": { en: "Offers", ja: "限定特典" },
  "Đăng ký email để biết sớm sản phẩm mới và quà tặng dành riêng cho bạn.": {
    en: "Subscribe to be the first to hear about new launches and subscriber-only gifts.",
    ja: "メールアドレスを登録して、新作情報や限定特典をいち早く受け取りましょう。",
  },
  "Email của bạn": { en: "Your email address", ja: "メールアドレスを入力" },
  "Đăng ký": { en: "Subscribe", ja: "登録する" },
  "Tôi đồng ý nhận email về sản phẩm và ưu đãi từ ORORA. Có thể hủy đăng ký bất cứ lúc nào.": {
    en: "I agree to receive product updates and offers from ORORA. You can unsubscribe anytime.",
    ja: "ORORAからの最新情報や特典メールの受信に同意します（いつでも配信停止可能です）。",
  },

  // Footer
  "Chăm sóc làn da, nuôi dưỡng sự tự tin.": {
    en: "Gentle body care that nurtures your everyday confidence.",
    ja: "素肌をいたわり、毎日の自信を育むボディケア。",
  },
  "Thông tin": { en: "Information", ja: "インフォメーション" },
  "Điều khoản sử dụng": { en: "Terms & Conditions", ja: "利用規約" },
  "Chính sách bảo mật": { en: "Privacy Policy", ja: "プライバシーポリシー" },
  "Kết nối với ORORA": { en: "Follow ORORA", ja: "公式SNS" },
  "© 2026 ORORA. Bảo lưu mọi quyền.": {
    en: "© 2026 ORORA. All rights reserved.",
    ja: "© 2026 ORORA. All rights reserved.",
  },

  // Product Detail
  "← Về danh sách sản phẩm": { en: "← Back to Products", ja: "← 商品一覧へ戻る" },
  "Khối lượng": { en: "Net weight", ja: "内容量" },
  "Dung tích": { en: "Volume", ja: "容量" },
  "Số lượng": { en: "Quantity", ja: "数量" },
  "Hoặc mua qua": { en: "Or order via", ja: "その他の購入方法" },
  "Chọn cách mua hàng": { en: "Order Channels", ja: "購入方法を選ぶ" },
  "Tư vấn": { en: "Consult", ja: "相談する" },
  "Tư vấn qua Zalo": { en: "Chat on Zalo", ja: "Zaloで相談する" },
  "Tư vấn cùng AI": { en: "Ask AI Assistant", ja: "AIアシスタントに質問" },
  "Gọi tư vấn": { en: "Call Us", ja: "電話で相談" },
  "Giới thiệu": { en: "Overview", ja: "商品説明" },
  "Thành phần": { en: "Ingredients", ja: "成分" },
  "Hướng dẫn sử dụng": { en: "How to Use", ja: "ご使用方法" },
  "Thông số": { en: "Specifications", ja: "仕様・詳細" },
  "Thông tin đang được cập nhật.": { en: "Information is being updated.", ja: "情報は現在準備中です。" },
  "Sản phẩm gợi ý": { en: "You May Also Like", ja: "おすすめ商品" },
  "Đánh giá từ khách hàng": { en: "Customer Reviews", ja: "カスタマーレビュー" },
  "sản phẩm": { en: "item(s)", ja: "点" },

  // Cart
  "Giỏ hàng của bạn": { en: "Your Cart", ja: "ショッピングカート" },
  "Giỏ hàng chưa có sản phẩm nào.": { en: "Your cart is currently empty.", ja: "カートに商品がありません。" },
  "Giỏ hàng đang trống.": { en: "Your cart is currently empty.", ja: "カートに商品がありません。" },
  "Đã thêm vào giỏ hàng": { en: "Added to cart", ja: "カートに追加しました" },
  "Đã thêm vào giỏ": { en: "Added to cart", ja: "カートに追加しました" },
  "Xem giỏ": { en: "View cart", ja: "カートを見る" },
  "Tạm tính": { en: "Subtotal", ja: "小計" },
  "Chưa gồm phí giao hàng": { en: "Excludes shipping fee", ja: "送料別" },
  "Chọn dung tích": { en: "Select Volume", ja: "容量を選択" },
  "Chọn dung tích muốn đặt.": { en: "Choose your preferred volume.", ja: "ご希望の容量を選択してください。" },
  "Tăng số lượng": { en: "Increase quantity", ja: "数量を増やす" },
  "Giảm số lượng": { en: "Decrease quantity", ja: "数量を減らす" },
  "Phí giao hàng sẽ được tính ở bước đặt hàng": {
    en: "Shipping fee will be calculated at checkout",
    ja: "送料はご注文手続き画面で計算されます",
  },
  "Xóa": { en: "Remove", ja: "削除" },
  "Chi tiết": { en: "Details", ja: "詳細" },
  "Gợi ý dành cho bạn": { en: "Recommended for You", ja: "おすすめの商品" },
  "Hoàn tác": { en: "Undo", ja: "元に戻す" },
  "Mới nhận": { en: "Received", ja: "受付済み" },
  "Đã xác nhận": { en: "Confirmed", ja: "確認済み" },
  "Đang giao": { en: "Shipping", ja: "配送中" },
  "Hoàn tất": { en: "Completed", ja: "完了" },
  "Đã hủy": { en: "Cancelled", ja: "キャンセル" },
  "Đang cập nhật": { en: "Updating", ja: "更新中" },

  // Checkout / Order Form
  "Website đang tạm ngừng nhận đơn mới.": { en: "Online orders are temporarily paused.", ja: "現在、オンラインでのご注文受付を一時停止しています。" },
  "Đặt hàng trên website": { en: "Direct Checkout", ja: "ご注文手続き" },
  "Kiểm tra sản phẩm và nhập thông tin nhận hàng.": {
    en: "Review your items and enter your delivery details.",
    ja: "ご注文内容をご確認のうえ、お届け先情報をご入力ください。",
  },
  "Thông tin người nhận": { en: "Recipient Information", ja: "お届け先のお客様情報" },
  "Họ và tên": { en: "Full Name", ja: "お名前" },
  "Nguyễn Văn A": { en: "Your full name", ja: "山田 花子" },
  "Số điện thoại": { en: "Phone Number", ja: "電話番号" },
  "Email nhận xác nhận đơn": { en: "Email for Order Confirmation", ja: "確認メール送信用アドレス" },
  "Địa chỉ giao hàng": { en: "Delivery Address", ja: "配送先ご住所" },
  "Tỉnh / Thành phố": { en: "Province / City", ja: "都道府県・都市" },
  "Chọn tỉnh/thành": { en: "Select province/city", ja: "都市を選択" },
  "Phường / Xã": { en: "Ward / District", ja: "区・町・村" },
  "Chọn phường/xã": { en: "Select ward", ja: "地区を選択" },
  "Số nhà, tên đường": { en: "Street Address", ja: "番地・建物名" },
  "Số nhà, tên đường, tòa nhà, hẻm…": { en: "House number, street, building…", ja: "番地、マンション名、部屋番号など…" },
  "Chọn địa chỉ để tính phí giao hàng.": {
    en: "Select your address to calculate shipping.",
    ja: "送料を計算するには配送先を選択してください。",
  },
  "Thanh toán": { en: "Payment", ja: "お支払い方法" },
  "Phương thức thanh toán": { en: "Payment Method", ja: "お支払い方法" },
  "Thanh toán khi nhận hàng (COD)": { en: "Cash on Delivery (COD)", ja: "代金引換 (COD)" },
  "Nếu bạn chưa kịp hoàn tất, ORORA có thể gửi 1 email nhắc giỏ hàng.": { en: "If you don't finish, ORORA may send one reminder email about your cart.", ja: "ご注文を完了されなかった場合、カートのお知らせメールを1通お送りすることがあります。" },
  "Email đã thay đổi. Hãy bấm Áp dụng lại mã ưu đãi.": { en: "Your email changed. Please apply the promo code again.", ja: "メールアドレスが変更されました。クーポンを再度適用してください。" },
  "Chuyển khoản ngân hàng": { en: "Bank Transfer", ja: "銀行振込" },
  "Thêm ghi chú cho đơn hàng": { en: "Add an order note", ja: "注文メモを追加する" },
  "Ghi chú (không bắt buộc)": { en: "Order Note (optional)", ja: "備考・ご要望（任意）" },
  "Lời nhắn giao hàng hoặc khung giờ nhận thuận tiện…": {
    en: "Delivery instructions or preferred time window…",
    ja: "配達時間帯のご希望やメモをご記入ください…",
  },
  "Tóm tắt đơn hàng": { en: "Order Summary", ja: "ご注文内容" },
  "Phí giao hàng": { en: "Shipping Fee", ja: "送料" },
  "Chọn tỉnh và phường để tính phí": { en: "Select province and ward to calculate", ja: "都道府県と地区を選択してください" },
  "Tạm tính (chưa gồm phí giao)": { en: "Subtotal (excl. shipping)", ja: "小計（送料別）" },
  "Tổng thanh toán": { en: "Total", ja: "合計金額" },
  "Bạn thanh toán khi nhận hàng.": { en: "Pay in cash upon delivery.", ja: "商品受け取り時にお支払いください。" },
  "ORORA sẽ hiển thị thông tin chuyển khoản sau khi bạn đặt đơn và xác nhận cùng bạn.": {
    en: "Bank transfer details will be shown right after you place the order.",
    ja: "ご注文完了後にお振込先口座をご案内いたします。",
  },
  "Mã VietQR và thông tin chuyển khoản hiện ngay sau khi bạn đặt đơn; ORORA tự xác nhận khi nhận được tiền.": {
    en: "A VietQR code and bank details appear right after you place the order; ORORA confirms automatically once payment arrives.",
    ja: "ご注文直後にVietQRコードと振込先が表示され、入金確認後ORORAが自動で確定します。",
  },
  "Tôi đồng ý để ORORA liên hệ, gửi email xác nhận và xử lý đơn hàng theo thông tin đã cung cấp.": {
    en: "I agree for ORORA to contact me, send confirmation emails, and process my order.",
    ja: "入力した情報に基づき、ORORAからの連絡・確認メール送信および注文処理に同意します。",
  },
  "Đặt hàng ngay": { en: "Place Order", ja: "注文を確定する" },
  "Đang đặt hàng…": { en: "Placing order…", ja: "注文中…" },
  "Đang gửi đơn hàng…": { en: "Placing order…", ja: "注文を送信中…" },
  "Đang đăng ký…": { en: "Subscribing…", ja: "登録中…" },

  // Order Received / Success
  "Đã nhận đơn hàng": { en: "Order Received", ja: "ご注文ありがとうございます" },
  "Mã đơn hàng": { en: "Order Code", ja: "注文番号" },
  "Bước tiếp theo": { en: "Next Steps", ja: "今後の流れ" },
  "ORORA sẽ liên hệ xác nhận đơn và giao hàng trong thời gian sớm nhất. Bạn có thể bấm Zalo bên trên hoặc lưu ảnh đơn hàng để tiện tra cứu.": {
    en: "ORORA will contact you shortly to confirm and ship your order. You can save the receipt image or track your order anytime.",
    ja: "ORORAよりまもなくご注文確認のご連絡を差し上げます。注文画像の保存や注文照会もご利用いただけます。",
  },
  "Thông tin chuyển khoản": { en: "Bank Transfer Details", ja: "お振込先情報" },
  "Chi tiết đơn hàng": { en: "Order Details", ja: "ご注文明細" },
  "Tiền sản phẩm": { en: "Items Subtotal", ja: "商品合計" },
  "Xác nhận đơn nhanh": { en: "Quick Confirmation", ja: "スピード確認" },
  "Gửi ảnh đơn hàng trực tiếp qua Zalo cho ORORA": {
    en: "Send your order receipt directly to ORORA via Zalo",
    ja: "Zaloで注文画像をORORAへ直接送信できます",
  },
  "Xác nhận qua Zalo": { en: "Confirm via Zalo", ja: "Zaloで確認" },
  "Xác nhận qua Facebook": { en: "Confirm via Facebook", ja: "Facebookで確認" },
  "Lưu ảnh đơn hàng": { en: "Save Receipt Image", ja: "注文画像を保存" },
  "Giữ lại thông tin để tiện tra cứu": { en: "Keep a copy for easy reference", ja: "控えとして画像を保存できます" },
  "ORORA sẽ gửi email xác nhận trong ít phút; nếu không thấy hãy kiểm tra thư rác hoặc tra cứu đơn.": {
    en: "A confirmation email will arrive in a few minutes; please check your spam folder or use Order Tracking.",
    ja: "数分以内に確認メールをお送りします。届かない場合は迷惑メールフォルダをご確認いただくか、注文照会をご利用ください。",
  },
  "Tiếp tục mua sắm": { en: "Continue Shopping", ja: "お買い物を続ける" },
  "Đóng": { en: "Close", ja: "閉じる" },

  // Order Tracking Page
  "Trở về trang chủ": { en: "Back to Home", ja: "ホームへ戻る" },
  "ORORA · ĐƠN HÀNG CỦA BẠN": { en: "ORORA · YOUR ORDER", ja: "ORORA · ご注文照会" },
  "Nhập số điện thoại hoặc mã đơn.": {
    en: "Enter your phone number or order code to check delivery status.",
    ja: "電話番号または注文番号を入力して、配送状況をご確認いただけます。",
  },
  "Mã đơn": { en: "Order Code", ja: "注文番号" },
  "Xem danh sách rút gọn các đơn đã đặt bằng số này": {
    en: "View a summary list of orders placed with this phone number",
    ja: "この電話番号で注文された履歴一覧を表示します",
  },
  "Nhập mã đơn kèm số điện thoại (hoặc 4 số cuối) để xem chi tiết": {
    en: "Enter your order code with your phone number (or last 4 digits) to view full details",
    ja: "注文番号と電話番号（または下4桁）を入力して詳細を表示します",
  },
  "Số điện thoại đặt hàng": { en: "Order Phone Number", ja: "ご注文時の電話番号" },
  "Nhập số điện thoại khi đặt hàng": { en: "Enter phone number used at checkout", ja: "電話番号を入力してください" },
  "Ví dụ: OW_1234C": { en: "e.g. OW_1234C", ja: "例: OW_1234C" },
  "Số điện thoại hoặc 4 số cuối": { en: "Phone number or last 4 digits", ja: "電話番号または下4桁" },
  "Ví dụ: 0901234567 hoặc 4567": { en: "e.g. 0901234567 or 4567", ja: "例: 0901234567 または 4567" },
  "Tra cứu": { en: "Track Order", ja: "照会する" },
  "Đang tra cứu…": { en: "Looking up…", ja: "照会中…" },
  "Tra bằng mã đơn cần kèm số điện thoại hoặc 4 số cuối để bảo vệ thông tin đơn hàng.": {
    en: "Looking up by order code requires your phone number or last 4 digits to protect your privacy.",
    ja: "個人情報保護のため、注文番号での照会には電話番号（または下4桁）が必要です。",
  },
  "Hướng dẫn & hỗ trợ": { en: "How It Works & Support", ja: "ご利用案内・サポート" },
  "Chọn cách tra cứu": { en: "Choose Lookup Mode", ja: "照会方法を選択" },
  "Dùng số điện thoại để tìm các đơn của bạn, hoặc mã đơn để xem một đơn cụ thể.": {
    en: "Use your phone number to list your orders, or an order code for a specific receipt.",
    ja: "電話番号で注文一覧を検索するか、注文番号で特定の注文詳細を確認できます。",
  },
  "Nhập thông tin đặt hàng": { en: "Enter Order Info", ja: "注文情報を入力" },
  "Mã đơn có trong email xác nhận hoặc màn hình đặt hàng thành công.": {
    en: "Your order code is in your confirmation email or order receipt screen.",
    ja: "注文番号は確認メールまたは注文完了画面に記載されています。",
  },
  "Xem tình trạng đơn": { en: "Check Order Status", ja: "ステータスを確認" },
  "Lọc theo tình trạng và chọn Xem chi tiết để kiểm tra sản phẩm, thanh toán và tổng tiền.": {
    en: "Filter by status and click View Details to see items, payment status, and total.",
    ja: "状況別に絞り込み、「詳細を見る」から商品・お支払い・合計金額を確認できます。",
  },
  "Áp dụng cho đơn đặt trực tiếp trên website ORORA.": {
    en: "Applies to orders placed directly on the ORORA website.",
    ja: "ORORA公式サイトでのご注文が対象です。",
  },
  "Cần hỗ trợ? Liên hệ ORORA": { en: "Need help? Contact ORORA", ja: "お困りですか？ ORORAへ連絡" },
  "Đơn hàng của bạn": { en: "Your Orders", ja: "ご注文一覧" },
  "Tìm thấy {count} đơn hàng.": { en: "Found {count} order(s).", ja: "{count}件の注文が見つかりました。" },
  "Đã thanh toán": { en: "Paid", ja: "支払い済み" },
  "Chưa thanh toán": { en: "Unpaid", ja: "未払い" },
  "Đã hoàn tiền": { en: "Refunded", ja: "返金済み" },
  "Chờ xác nhận tổng tiền": { en: "Total pending confirmation", ja: "合計金額確認中" },
  "Trang trước": { en: "Previous", ja: "前へ" },
  "Trang sau": { en: "Next", ja: "次へ" },
  "Trang {page}/{pages}": { en: "Page {page}/{pages}", ja: "{page} / {pages} ページ" },
  "Xem thêm đơn hàng": { en: "Load More Orders", ja: "さらに読み込む" },
  "Đang tải…": { en: "Loading…", ja: "読み込み中…" },
  "Tình trạng đơn hàng": { en: "Order Progress", ja: "配送状況" },
  "Đặt lúc": { en: "Placed at", ja: "注文日時" },
  "Cập nhật": { en: "Updated", ja: "更新日時" },
  "Sản phẩm đã đặt": { en: "Ordered Items", ja: "ご注文商品" },
  "Thông tin thanh toán": { en: "Payment Details", ja: "お支払い情報" },
  "Chi tiết số tiền": { en: "Cost Breakdown", ja: "金額内訳" },
  "Tổng tiền": { en: "Total Amount", ja: "合計金額" },

  // Common categories & catalog items
  "Chăm sóc cơ thể": { en: "Body Care", ja: "ボディケア" },
  "Chăm sóc da": { en: "Skin Care", ja: "スキンケア" },
  "Xịt khử mùi": { en: "Deodorant Mist", ja: "デオドラントミスト" },
  "Sữa tắm hương hoa hồng ORORA": { en: "ORORA Rose Petal Body Wash", ja: "ORORA ローズペタル ボディウォッシュ" },
  "Làm sạch dịu nhẹ và lưu hương thanh thoát suốt ngày dài.": {
    en: "Gently cleanses while leaving a delicate floral scent all day long.",
    ja: "やさしく洗い上げ、上品なフローラルの香りが一日中続きます。",
  },
};

// Product description/text smart fallback translations for common ORORA catalog items
const PRODUCT_PHRASES = [
  [
    "Xịt khử mùi dịu nhẹ, chăm sóc vùng da nhạy cảm – cho cảm giác khô thoáng, dễ chịu suốt ngày",
    {
      en: "Gentle deodorant mist crafted for sensitive skin — keeping you fresh, dry, and comfortable all day.",
      ja: "デリケートな肌をやさしくケアするデオドラントミスト。一日中さらりと快適な素肌へ。",
    },
  ],
  [
    "Gel dưỡng sáng và làm dịu vùng da nhạy cảm",
    {
      en: "Brightening and soothing gel formulated for delicate skin.",
      ja: "デリケートな肌をやさしく整え、透明感を与えるブライトニングジェル。",
    },
  ],
];

export function navigationLabel(value, locale = currentLocale) {
  return locale === "vi" ? value : translatePhrase(value, locale);
}

export function exactTranslation(value, locale) {
  return PHRASE_DICTIONARY[value.trim()]?.[locale] || "";
}

export function translatePhrase(value, locale = currentLocale) {
  if (locale === "vi" || typeof value !== "string" || !value.trim()) return value;
  const trimmed = value.trim();
  const hit = exactTranslation(trimmed, locale);
  if (hit) return hit;
  const offer = trimmed.match(/^Miễn phí giao hàng cho đơn trên ([0-9.,]+ đ) tại khu vực được hỗ trợ\.$/);
  if (offer) return locale === "ja" ? `対象地域では${offer[1]}を超えるご注文で送料無料です。` : `Free shipping on orders over ${offer[1]} in eligible areas.`;
  for (const [vn, map] of PRODUCT_PHRASES) {
    if (trimmed.includes(vn) && map[locale]) {
      return trimmed.replace(vn, map[locale]);
    }
  }
  return value;
}

const NON_TRANSLATABLE_KEYS = new Set([
  "id",
  "slug",
  "canonicalSlug",
  "code",
  "href",
  "to",
  "src",
  "image",
  "heroImage",
  "heroImageMobile",
  "storyImage",
  "footerPhone",
  "footerEmail",
  "footerInstagram",
  "footerFacebook",
  "footerTikTok",
  "footerYouTube",
  "facebookUrl",
  "tiktokUrl",
  "zaloUrl",
]);

function applyTranslationsDeep(base, overrideMap, locale) {
  if (locale === "vi" || !base || typeof base !== "object") return base;
  if (Array.isArray(base)) {
    return base.map((item, idx) => {
      const ov = Array.isArray(overrideMap) ? overrideMap[idx] : undefined;
      if (typeof item === "string") {
        return typeof ov === "string" && ov.trim() ? ov : translatePhrase(item, locale);
      }
      if (item && typeof item === "object") {
        return applyTranslationsDeep(item, ov, locale);
      }
      return item;
    });
  }

  const result = { ...base };
  for (const [key, val] of Object.entries(base)) {
    if (
      key === "phraseOverrides" || key === "translationSheet" || key === "translations" ||
      key.endsWith("Styles") ||
      key === "styles" ||
      key === "style" ||
      key === "sectionVisibility" ||
      NON_TRANSLATABLE_KEYS.has(key)
    ) {
      continue;
    }
    const ov =
      overrideMap && typeof overrideMap === "object"
        ? overrideMap[key] !== undefined
          ? overrideMap[key]
          : key === "label"
            ? overrideMap.text
            : key === "text"
              ? overrideMap.label
              : undefined
        : undefined;
    if (typeof val === "string") {
      if (typeof ov === "string" && ov.trim()) {
        result[key] = ov;
      } else {
        result[key] = translatePhrase(val, locale);
      }
    } else if (Array.isArray(val) || (val && typeof val === "object")) {
      result[key] = applyTranslationsDeep(val, ov, locale);
    }
  }
  return result;
}

export function localizeHomeContent(home, locale = currentLocale) {
  if (!home || typeof home !== "object" || locale === "vi") return home;
  const custom = home.translations?.[locale] || {};
  const translated = applySheet(applyTranslationsDeep(home, custom, locale), home, "home", locale);
  // Resolve legacy automatic shipping copy against the original text, before localization.
  if (Array.isArray(translated.productPolicies)) {
    translated.productPolicies = translated.productPolicies.map((item, i) => {
      const original = home.productPolicies[i];
      return original && item ? { ...item, autoText: policyUsesShippingText(original) } : item;
    });
  }
  return translated;
}

export function localizeProduct(product, locale = currentLocale, productTranslations = {}) {
  if (!product || typeof product !== "object" || locale === "vi") return product;
  const pid = product.id || product.slug || "";
  const ov = (pid && productTranslations?.[pid]) || product.translations?.[locale] || {};
  return applySheet({
    ...product,
    name: (typeof ov.name === "string" && ov.name.trim()) ? ov.name : translatePhrase(product.name, locale),
    category:
      typeof product.category === "string"
        ? (typeof ov.category === "string" && ov.category.trim())
          ? ov.category
          : translatePhrase(product.category, locale)
        : product.category,
    description:
      (typeof ov.description === "string" && ov.description.trim())
        ? ov.description
        : translatePhrase(product.description, locale),
    ...(product.shoppingGuide ? { shoppingGuide: translatePhrase(product.shoppingGuide, locale) } : {}),
    details:
      (typeof ov.details === "string" && ov.details.trim())
        ? ov.details
        : translatePhrase(product.details, locale),
  }, product, pid, locale);
}
