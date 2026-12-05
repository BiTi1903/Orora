## 05/12/2026 — Hai nút mua bằng nhau trên máy tính; chỉnh kiểu chữ dòng báo miễn phí giao hàng

- **Lý do**: Chủ shop yêu cầu:
  - Nút "Thêm vào giỏ" và "Mua ngay" ở trang chi tiết trên máy tính phải rộng bằng nhau. Trước đây, đo trên ororavn.com ở 1440 px: 190 px và 256 px.
  - Dòng "đã được miễn phí giao hàng" trong giỏ hàng và form đặt hàng chưa có chỗ chỉnh kiểu chữ. Mặc định phải là Noto Serif cỡ 14.
- **Thay đổi**:
  - Hai nút mua (`product-detail.css`, `ProductDetail.jsx`):
    - Mặc định chia hai cột bằng nhau.
    - Màn ≤ 380 px vẫn xếp một cột như cũ.
  - Admin › Tuỳ chọn mua › Bố cục khối mua hàng: thêm ô "Độ rộng 2 nút mua" (Bằng nhau / Nút Mua ngay rộng hơn — kiểu cũ), lưu ở `purchaseOptions.ctaWidth`.
  - Dòng báo miễn phí giao hàng:
    - Thêm `src/lib/free-ship-style.js`: kiểu mặc định Noto Serif 14px, gộp với kiểu đã lưu, tự nạp font.
    - Giỏ hàng (`FreeShipProgress.jsx`) và form đặt hàng (`OrderFormFields.jsx`) áp kiểu này lên dòng báo, cả khi chưa đạt và đã đạt.
  - Admin, bộ chỉnh kiểu chữ có sẵn: font, cỡ máy tính/điện thoại, độ đậm, màu, căn chữ, khoảng cách.
    - Giỏ hàng › Thanh miễn phí giao hàng trong giỏ: thêm "Kiểu chữ dòng báo miễn phí giao hàng"; khung xem trước đổi theo.
    - Form đặt hàng › Báo miễn phí vận chuyển: thêm "Kiểu chữ dòng báo miễn phí vận chuyển"; xem trước form đổi theo.
- **Kiểm tra**:
  - Bản build mới chạy trên dữ liệu thật ororavn.com (chặn mọi yêu cầu ghi): hai nút 223,5 px / 223,5 px ở 1440 px và 145,3 px / 145,3 px ở 1024 px.
  - Thêm test:
    - `qa/product-cta-width.spec.js`: mặc định bằng nhau; chọn "Nút Mua ngay rộng hơn" thì nút Mua ngay rộng hơn; chọn lại thì bằng nhau.
    - `qa/premium-effects.spec.js`: chữ giỏ hàng mặc định Noto Serif 14px; đổi cỡ trong Admin thì giỏ và xem trước đổi theo.
    - `qa/checkout-free-shipping.spec.js`: tương tự cho form đặt hàng.
  - `npx eslint src qa server tests --quiet`: đạt.
  - `npm run check`: thoát mã 0, 377 unit test đạt.
  - Playwright đầy đủ (width-390, width-1440): 437 đạt, 23 bỏ qua (do thiết lập sẵn), 0 lỗi.
- **Database**: không đổi cấu trúc. Thêm trường tuỳ chọn:
  - `purchaseOptions.ctaWidth`
  - `purchaseOptions.freeShipText` (form đặt hàng)
  - `navStyles.cart.freeShipText` (giỏ hàng)
  - Chưa lưu thì dùng mặc định: hai nút bằng nhau, chữ Noto Serif 14px.

## 05/12/2026 — Form đặt hàng báo rõ khi đơn được miễn phí vận chuyển

- **Lý do**: Chủ shop yêu cầu: đơn đạt ngưỡng miễn phí vận chuyển thì form đặt hàng phải cho khách biết. Trước đây dòng Phí ship chỉ hiện "0 đ", kèm một dòng chữ nhỏ dưới ô địa chỉ. Khi chưa chọn địa chỉ thì không báo gì dù tạm tính đã vượt ngưỡng.
- **Kiểm tra phí ship tỉnh còn lại** (chủ shop báo chưa cập nhật): cấu hình trong Firestore đã có phí mặc định và tính ship đang bật. Form trên ororavn.com chọn Đồng Nai (tỉnh không có phí riêng) tính đúng phí mặc định. Không phát hiện lỗi; không đổi mã cho phần này.
- **Thay đổi**:
  - Khung tổng tiền có dòng báo phía trên Tạm tính, hiện ngay cả khi chưa chọn địa chỉ:
    - Đã vượt ngưỡng: "🎉 Đơn của bạn được miễn phí vận chuyển" (nền xanh nhạt, viền trái).
    - Chưa vượt: "Mua thêm {{amount}} để được miễn phí vận chuyển".
    - Ẩn khi địa chỉ đã chọn thuộc khu vực chưa giao.
  - Dòng Phí ship khi được miễn: phí gốc gạch ngang và chữ "Miễn phí" thay cho "0 đ". Bỏ dòng chữ nhỏ trùng ý dưới ô địa chỉ.
  - `src/lib/shipping.js`:
    - `shippingFeeFor` trả thêm `freeShipping` và `waivedFee` (phí gốc được miễn). Số tiền phí không đổi, máy chủ vẫn tính như cũ.
    - Thêm `freeShippingProgress` (đã đạt / còn thiếu bao nhiêu).
  - Các file: `OrderForm.jsx`, `OrderFormFields.jsx`, `checkout-presentation.js`, `checkout.css`.
- **Admin** (Giao diện web › Form đặt hàng › Tóm tắt phí giao & tổng tiền):
  - Thêm chữ ở dòng phí giao khi được miễn phí.
  - Thêm nhóm "Báo miễn phí vận chuyển": chữ khi đã đạt, chữ khi chưa đạt (`{{amount}}` là số tiền còn thiếu; xoá trắng để ẩn), màu nền và màu chữ.
  - Khung xem trước có thêm tình huống "Đạt miễn phí giao hàng".
- **Kiểm tra**:
  - Đo trên ororavn.com với bản build mới (dữ liệu thật, chặn mọi yêu cầu ghi), ở 1440 px và 390 px:
    - 2 sản phẩm (698.000 đ): dòng báo hiện trước và sau khi chọn địa chỉ; Phí ship hiện "~~25.000 đ~~ Miễn phí"; tổng 698.000 đ.
    - 1 sản phẩm (349.000 đ): hiện "Mua thêm 51.001 đ…"; phí 25.000 đ.
  - Thêm unit test trong `tests/shipping.test.js` và `qa/checkout-free-shipping.spec.js` (chữ, màu, ẩn khi xoá trắng; xem trước đổi theo).
  - `npx eslint src qa server tests --quiet`: đạt. `npm run check`: thoát mã 0, 377 unit test đạt.
  - Playwright đầy đủ (width-390, width-1440): 433 đạt, 23 bỏ qua (do thiết lập sẵn), 0 lỗi.
- **Database**: không đổi cấu trúc. Thêm trường tuỳ chọn trong cấu hình form đặt hàng (`formLabels.shippingFreeLabel`, `formLabels.freeShipReachedLabel`, `formLabels.freeShipRemainingLabel`, `freeShipBackground`, `freeShipColor`); chưa lưu thì dùng chữ và màu mặc định.

## 05/12/2026 — Ô tăng giảm số lượng ở trang chi tiết nằm giữa hàng

- **Lý do**: Chủ shop muốn ô − / số / + ở trang chi tiết sản phẩm kéo gần lại, nằm giữa. Trên trang thật, ô bị đẩy sát mép phải, cách xa nhãn "Số lượng" (máy tính khoảng 290 px).
- **Thay đổi**:
  - `src/styles/purchase-selection.css`: hàng số lượng có 3 kiểu vị trí. Mặc định "Giữa hàng": ô nằm đúng giữa hàng, nhãn vẫn bên trái. "Sát nhãn": ô đứng ngay sau nhãn. "Sát mép phải": như trước.
  - `src/components/ProductDetail.jsx`: đọc `quantityControl.align` từ cấu hình trang chi tiết, gắn vào ô số lượng.
  - Admin › Giao diện web › Chi tiết sản phẩm › Ô tăng giảm số lượng: thêm ô chọn "Vị trí ô trong hàng", xem trước ngay và lưu cùng cấu hình trang chi tiết.
  - Chỉ áp dụng ở trang chi tiết; form đặt hàng và hộp chọn giỏ hàng giữ bố cục cũ.
- **Kiểm tra**:
  - Đo trên ororavn.com với bản build mới (dữ liệu thật, chặn mọi yêu cầu ghi): tâm ô trùng tâm hàng (lệch dưới 0,1 px) ở 390 px và 1440 px.
  - Thêm `qa/product-quantity-align.spec.js`: mặc định ở giữa, đổi sang sát nhãn / sát mép phải / giữa trong bảng chỉnh thì xem trước đổi theo; đạt ở width-390 và width-1440.
  - `npx eslint src qa server tests --quiet`: đạt. `npm run check`: thoát mã 0, 376 unit test đạt.
  - Playwright đầy đủ (width-390, width-1440): 431 đạt, 23 bỏ qua (do thiết lập sẵn), 0 lỗi.
- **Database**: không đổi cấu trúc. Thêm trường tuỳ chọn `quantityControl.align` trong cấu hình trang chi tiết; cấu hình cũ không có trường này hiển thị kiểu "Giữa hàng".

## 05/12/2026 — Bỏ nút "Gọi khách" ở Việc cần xử lý

- **Lý do**: Chủ shop yêu cầu bỏ nút "Gọi khách" trên từng đơn trong Việc cần xử lý (Admin → Tổng quan).
- **Thay đổi**: `src/admin/TodayTasks.jsx` bỏ nút và trường SĐT chỉ dùng cho nút đó. `src/styles/admin.css` bỏ 2 quy tắc `.admin-task-call`. Mã đơn vẫn bấm mở chi tiết đơn; SĐT xem và gọi được trong chi tiết đơn như trước.
- **Admin**: không có tuỳ chọn hiển thị liên quan cần thêm.
- **Kiểm tra**:
  - `npx eslint src qa server tests --quiet`: đạt.
  - `npm run check`: thoát mã 0, 376 unit test đạt.
  - Playwright đầy đủ (width-390, width-1440): 429 đạt, 23 bỏ qua (do thiết lập sẵn), 0 lỗi.
- **Database**: không thay đổi.

## 05/12/2026 — Dọn mã đợt 2: bỏ phần tính toán chết, gộp hàm trùng, sửa tài liệu thống kê

- **Lý do**: Chủ shop gửi danh sách rà soát thêm (file chết, hàm/hằng chết, CSS mồ côi, code trùng) và nhắc dọn cùng lúc module số liệu minh hoạ, test của nó và tài liệu thống kê. Không đổi giao diện, không đổi hành vi.
- **Thống kê**: module `analytics-demo.js` và test riêng đã xoá ở đợt trước. Lần này sửa `docs/ANALYTICS.md`, mục "Hiển thị biểu đồ": biểu đồ chỉ vẽ dữ liệu thật từ API báo cáo, không chèn điểm minh hoạ (trước ghi admin vẫn tự chèn dữ liệu mẫu).
- **Phần tính toán chết**:
  - `src/lib/product-slogan.js`: bỏ `SLOGAN_SYMBOLS` và nửa hàm `sloganAppearance` tính biểu tượng/trang trí (`symbol`, `symbolStyle`, `symbolPosition`, `symbolEffect`, `decorationSymbol`, `decorationSolid`, `decorations`, `decorationStyle`…). Các khối Slogan, Lookbook, Cách chăm sóc, Chọn theo nhu cầu, Câu hỏi thường gặp chỉ đọc `style`, `showTitle`, `divider`, `dividerColor`; Admin không còn ô chỉnh biểu tượng.
  - Bỏ hằng/hàm không ai dùng: `SAVE_SECTION_KEYS` (`builder/save-sections.js`), `convertLiteralLineBreaks` (`line-breaks.js`), `MAIN` (`image-cdn.js`).
  - Bỏ chữ `export` ở thêm 9 hằng/hàm chỉ dùng trong file (`searchText`, `payosQueryString`, `PREMIUM_FLAGS`, `LOCALE_STORAGE_KEY`, `subscribeLocale`, `PHRASE_DICTIONARY`, `formatBodyHtml`, `STALE_SENDING_MS`, `LEGACY_PRODUCT_SECTIONS`).
- **CSS mồ côi trong `:is()`/`:not()`/`:where()`** (đợt trước giữ lại để an toàn): bỏ 9 class không phần tử nào dùng: `back-to-top`, `product-contact-primary`, `related-products-sidebar`, `btn-primary`, `btn-outline`, `testimonial-card` (`mobile-glass.css`), `builder-preview`, `admin-workspace-panel` (`admin-theme.css`), `admin-sub-head` (`admin.css`). Mỗi danh sách vẫn còn class khác nên độ ưu tiên CSS không đổi. Các class khác trong danh sách của chủ shop (`.detail-loading`, `.story-visual`, `.arch-small`, `.story-p`, `.purchase-divider`, `.product-information-heading`…) đã bỏ ở đợt trước.
- **Gộp code trùng**:
  - `src/lib/escape-html.js`: một hàm escape HTML thay cho 3 bản (`mail-html.js`, `mail-code.js`, `server/storefront-page.js`). Bản ở `mail-code.js` nay escape thêm dấu `'`, an toàn hơn và hiển thị như cũ.
  - `src/lib/text-fold.js`: bỏ dấu tiếng Việt (kể cả đ→d) để tìm kiếm, thay 4 bản (`customers.js`, `OrdersAdmin.jsx`, `server/orders.js`, `server/chat-knowledge.js`).
  - `subscriberId` (mã băm email người đăng ký): chỉ còn ở `server/newsletter-content.js`, dùng `sha256` của `server/values.js`; `cart-reminders.js` bỏ bản chép.
  - `src/admin/csv-export.js`: xuất CSV UTF-8 có BOM, chặn ô bắt đầu bằng `= + - @`, dùng chung cho Đơn hàng, Chi tiết bán hàng và Thống kê (trước chép 3 lần). `email-export.js` xuất Excel nên không đổi.
  - `src/admin/page-picker.js`: chọn từng dòng và ô "chọn cả trang" (có trạng thái nửa chọn), dùng chung cho Khách hàng và Đơn hàng.
  - `checkRecentOrderMails` (file riêng `admin/order-mail-check.js`, để các test giả lập `order-api.js` vẫn chạy): gọi kiểm tra mail 20 đơn gần nhất và tính có lỗi hay không, dùng chung cho Đơn hàng và Lịch sử email.
  - `builderMark` trong `lib/builder-selection.js`: gắn khả năng bấm chọn và viền chọn trong khung xem trước Admin, thay 8 bản chép ở form giỏ hàng, form đặt hàng, ô nhập đơn, màn đặt hàng thành công (2 chỗ), nút hoá đơn, cam kết sản phẩm, trang chính sách.
  - `builder/ui.jsx`: `NumberStepField` dùng lại khung của `UnitNumber` (cùng HTML), chỉ giữ phần giới hạn min/max và trả về số. Tên đọc màn hình của các ô cỡ chữ, giãn chữ, đệm giữ nguyên.
  - Đổi tên `trackingTemplate` trong `order-tracking-mail.js` thành `mailTrackingText` để khỏi trùng tên với hàm thay `{biến}` trong `order-tracking-copy.js`.
- **Giữ lại**: `public/fonts/licenses/` (giấy phép OFL của Cormorant Garamond và Jost). Hai font này được web tự phục vụ từ gói `@fontsource`, giấy phép OFL yêu cầu đi kèm khi phân phối font nên không xoá.
- **Admin**: không thêm hay bớt tuỳ chọn nào.
- **Kiểm tra**:
  - `npx eslint src qa server tests --quiet`: đạt.
  - `npm run check`: thoát mã 0, 376 unit test đạt, build và kiểm tra dung lượng bundle đạt. CSS sau build 490,2 KB → 489,0 KB.
  - Playwright đầy đủ (width-390, width-1440), lần 1: 5 lỗi. 4 lỗi ở `qa/admin-orders-bulk.spec.js` do test giả lập cả file `order-api.js` nên không có hàm mới `checkRecentOrderMails`; đã tách hàm sang `admin/order-mail-check.js`. Lỗi còn lại `qa/admin-consistency.spec.js` (khoảng cách nút Hero với vạch cuộn 12 thay vì 16 px ở width-1440) chạy riêng 5 lần đạt 5/5. Chạy lại các file liên quan: 25 đạt, 1 bỏ qua.
  - Playwright đầy đủ lần 2: 428 đạt, 23 bỏ qua (do thiết lập sẵn), 1 lỗi: `qa/ui-efficiency.spec.js` "scroll text…" ở width-1440 (đếm 1 lần đọc vị trí thay vì 0), cùng bài chập chờn đã ghi ở đợt hiệu suất. Lần này không đụng ScrollText. Chạy lại riêng file đó 5 lần mỗi chiều rộng: 28/28 đạt.
  - `https://ororavn.com/gallery3.jpg` nay trả 404 (đợt trước còn 200 do bộ nhớ đệm).
- **Database**: không thay đổi.

## 05/12/2026 — Xoá 2 file tĩnh không dùng

- **Lý do**: Chủ shop xác nhận xoá `public/gallery3.jpg` và `public/icons.svg` (đợt dọn mã trước đã giữ lại vì chưa chắc cấu hình Firestore có dùng không).
- **Thay đổi**: xoá 2 file. Mã nguồn, `index.html`, `vercel.json` và dữ liệu công khai (`/api/storefront-shell`, `/api/storefront/catalog`) không nhắc tới 2 file này.
- **Kiểm tra**: `npm run check` thoát mã 0 (376 unit test đạt, lint, build, kiểm tra bundle đạt).
- **Database**: không thay đổi.

## 05/12/2026 — Dọn mã: bỏ code không dùng, gộp đoạn trùng lặp

- **Lý do**: Chủ shop yêu cầu rà toàn bộ mã, bỏ phần dư thừa, trùng lặp, không dùng. Rà bằng script tự viết (đồ thị import từ `src/main.jsx` và `api/`, đối chiếu class CSS với mã JSX/JS/server, so thân hàm giống nhau giữa các file). Không đổi giao diện, không đổi hành vi.
- **Xoá file không dùng**:
  - `src/components/PurchaseSubtotal.jsx` và `src/styles/purchase-subtotal.css`: không trang nào hiển thị (trang chi tiết đã có tạm tính riêng). Xoá kèm `qa/purchase-subtotal.spec.js` và 5 dòng CSS `.purchase-subtotal` trong `product-detail-mobile.css`.
  - `src/lib/analytics-demo.js`: số liệu mẫu cho biểu đồ, không còn màn hình nào gọi. Xoá kèm `tests/analytics-display.test.js`.
- **CSS không còn phần tử nào dùng** (14 file, chủ yếu `admin.css` và `VisualBuilder.css`, phần còn lại của các màn Email/Newsletter/Slogan/khung builder cũ trước khi thiết kế lại):
  - Bỏ 299 selector có class không xuất hiện trong mã. Selector chỉ dùng class đó bên trong `:is()`/`:not()`/`:has()` được giữ để an toàn.
  - Bỏ 5 `@keyframes` không còn quy tắc nào dùng (`badgeFloat`, `bob`, `slogan-float`, `slogan-pulse`, `slogan-twinkle`) và các dòng chú thích của khối đã xoá.
  - CSS sau build: 517,7 KB → 490,2 KB.
- **Gộp đoạn trùng lặp**:
  - `src/lib/builder-selection.js`: hàm chọn phần tử trong khung xem trước Admin (`select`, `selectedClass`) trước chép giống hệt ở 10 chỗ (Hero, Navbar, Footer, Collection, ProductCard, ProductDetail, 3 khối trong Extras). `About` và `ScrollText` có cách chọn khác nên giữ nguyên.
  - `src/lib/bounded.js`: hàm giới hạn số cấu hình chép ở 5 file (`button-press`, `glass-surfaces`, `cart-presentation`, `checkout-presentation`, `ProductCard`). Giữ đúng 2 cách xử lý ô trống như cũ (`bounded`, `boundedOrDefault`).
  - `src/lib/vn-date.js`: định dạng ngày giờ Việt Nam chép ở 8 file Admin và trang tra cứu đơn. Chữ thay thế khi thiếu ngày giữ như cũ ("—", trống, "Chưa cập nhật"). Ngày sai định dạng nay hiện chữ thay thế thay vì "Invalid Date".
  - `server/values.js`: `isUuid`, `sha256`, `millis` chép ở 6 file API.
- **Export thừa**: bỏ chữ `export` ở 28 hàm/hằng chỉ dùng trong chính file đó. Bỏ 3 hằng không dùng trong `builder/options.js` (`SIZE_OPTIONS`, `LETTER_OPTIONS`, `LINE_OPTIONS`). Bỏ các dòng re-export không ai import trong `admin/controls/index.js` và `lib/cloudinary.js`.
- **Đã rà, không đổi**:
  - Thư viện trong `package.json`: đều đang dùng (riêng `@types/react`, `@types/react-dom` chỉ phục vụ gợi ý trong trình soạn thảo).
  - Không còn `console.log`, `debugger`, TODO hay khối mã bị comment.
  - `public/gallery3.jpg`, `public/icons.svg` không được mã nhắc tới, nhưng Admin cho dán đường dẫn ảnh dạng `/gallery1.jpg` và cấu hình Firestore có thể đang dùng nên giữ lại.
  - Các hàm dịch `tr` trong 17 component khác nhau ở điều kiện bỏ qua (xem trước/Admin) nên giữ.
- **Admin**: không thêm hay bớt tuỳ chọn nào.
- **Kiểm tra**:
  - `npx eslint src qa server tests --quiet`: đạt.
  - `npm run check`: thoát mã 0, 376 unit test đạt (bớt 1 do xoá test của `analytics-demo`), build và kiểm tra dung lượng bundle đạt.
  - Playwright đầy đủ (width-390, width-1440): 429 đạt, 23 bỏ qua (do thiết lập sẵn), 0 lỗi (bớt 2 bài do xoá `qa/purchase-subtotal.spec.js`).
- **Database**: không thay đổi.

## 05/12/2026 — Rà hiệu suất trang chủ, trang sản phẩm và các form

- **Lý do**: Chủ shop yêu cầu rà lại độ mượt và chỗ giật ở trang chủ, trang chi tiết sản phẩm và các form. Đo trên ororavn.com bằng Chromium (iPhone 13 với CPU giả lập chậm 4 lần, và máy tính 1440 px), rồi đo lại bản sửa với dữ liệu thật (mã mới thay vào trang thật, chặn mọi yêu cầu ghi).
- **Trang sản phẩm nhảy bố cục khi tải** (`global.css`): khung chờ dùng `margin-top`. Margin này lọt qua `#root` và `body`, đẩy cả trang xuống 104 px rồi giật lên khi trang thật hiện (CLS máy tính 1,07, điện thoại 0,12). Đổi sang `padding-top` và cho khung chờ cao ít nhất một màn hình để chân trang không lộ ra rồi bị đẩy xuống. Khung chờ các trang khác (`.route-loading`) sửa tương tự. Sau sửa CLS khoảng 0,003 trên cả hai kích thước.
- **Trang chủ tính lại kiểu ở mọi khung hình dù đứng yên** (`hero.css`): vạch "cuộn xuống" ở Hero đổi `transform-origin` trong keyframe, thuộc tính không chạy trên GPU, nên trình duyệt tính lại kiểu khoảng 60 lần/giây suốt lúc ở đầu trang. Viết lại chỉ bằng `transform` (trượt + co giãn), hình chạy như cũ. Sau sửa: khoảng 0 lần/giây khi đứng yên. Rà cả 53 keyframe: các hiệu ứng lặp vô hạn còn lại trên trang cửa hàng đã chạy bằng transform/opacity (vệt sáng khung chờ dùng `background-position` chỉ chạy lúc đang tải).
- **Ảnh Hero bị tính là hiện muộn (LCP)** (`hero.css`): ảnh mờ dần từ `opacity: 0`. Chrome bỏ qua phần tử opacity 0 khi đo LCP nên ghi nhận trễ 1–3 giây sau khi ảnh đã hiện. Bắt đầu từ `.01` (mắt thường không thấy khác): LCP còn khoảng 30–80 ms sau khi ảnh sẵn sàng.
- **Ảnh chính trang sản phẩm tải sớm hơn** (`server/storefront-page.js`, `App.jsx`):
  - HTML trang sản phẩm có sẵn `<link rel="preload">` cho ảnh chính, đúng cỡ trang sẽ dùng (800/1200/1800 px theo bề ngang màn hình), đặt sau thẻ viewport để điện thoại chọn đúng cỡ (đặt trước thì điện thoại tính theo 980 px và tải nhầm ảnh 1200).
  - Vào thẳng trang sản phẩm thì tải mã trang chi tiết ngay, song song với cấu hình, thay vì đợi cấu hình xong.
  - Đo: ảnh bắt đầu tải ở khoảng 0,3–0,7 giây thay vì khoảng 2 giây, và chỉ tải một lần. Trang chi tiết vẫn đợi cấu hình đầy đủ mới hiện để không hiện kiểu mặc định rồi đổi.
- **Kết quả đo điện thoại (CPU chậm 4 lần), trước → sau**:
  - Cuộn trang chủ xuống: khung hình chậm 10 → 1, khung chậm nhất 133 → 50 ms, thời gian tính bố cục 236 → 33 ms.
  - Cuộn trang sản phẩm xuống: khung hình chậm 4 → 0.
  - Mở/đóng menu, giỏ hàng, form đặt hàng, gõ và cuộn trong form: khung hình p95 khoảng 16,8 ms. Lần đầu mở form đặt hàng còn một tác vụ khoảng 160 ms (dựng form lần đầu; khoá cuộn chỉ tốn khoảng 12 ms), lần đầu mở giỏ khoảng 100 ms.
- **Chưa làm**: lúc dữ liệu trực tiếp từ Firestore về, React dựng lại cả trang trong một tác vụ (khoảng 270 ms ở CPU chậm 4 lần). Muốn chia nhỏ phải đổi cơ chế nạp dữ liệu dùng chung, rủi ro cao nên để lần sau.
- **Admin**: không thêm tuỳ chọn hiển thị mới. Các chỉnh sửa chỉ đổi cách trình duyệt vẽ và tải, giao diện và các thiết lập trong Admin giữ nguyên.
- **Kiểm tra**:
  - `npx eslint src qa server tests --quiet`: đạt.
  - `npm run check`: thoát mã 0, 377 unit test đạt (thêm `tests/seo.test.js`: HTML trang sản phẩm tải trước đúng URL ảnh theo cỡ màn hình, bỏ qua URL không phải https, mã hoá ký tự đặc biệt).
  - Playwright đầy đủ (width-390, width-1440): 430 đạt, 23 bỏ qua (do thiết lập sẵn), 1 lỗi: `qa/ui-efficiency.spec.js` "scroll text does no offscreen layout work…" ở width-390 (đếm được 1 lần đọc vị trí thay vì 0). Lần sửa này không đụng tới ScrollText. Chạy lại riêng file đó 5 lần mỗi chiều rộng: 30/30 đạt (bài đó 10/10), nên ghi nhận là lỗi chập chờn khi máy kiểm thử chạy nặng.
  - Đo lại bằng Chromium với bản build mới thay vào trang thật (dữ liệu thật, chặn mọi yêu cầu ghi), các số liệu ở trên.
- **Database**: không thay đổi.

## 05/12/2026 — Giao diện cửa hàng: giỏ hàng, form đặt hàng, trang sản phẩm, chính sách, tra cứu bằng SĐT, footer, hiệu suất

- **Lý do**: Chủ shop rà giao diện trên điện thoại và gửi danh sách lỗi: icon giỏ trên thanh đầu trang xấu, nút đổi ngôn ngữ chiếm chỗ (đã có trong menu 3 gạch), dấu × trong giỏ đè lên giá, giỏ trên điện thoại không đều màu, form đặt đơn phủ kín màn hình, ô tăng giảm số lượng rời rạc, khoảng trống cuối trang sản phẩm quá lớn, mũi tên ảnh phụ đè lên ảnh mờ, trang Điều khoản/Chính sách trình bày lệch, muốn tra cứu đơn bằng SĐT, muốn vệt sáng cho nút Xem và Đăng ký, footer thiếu icon mạng xã hội và liên hệ, và rà lại chỗ gây giật.
- **Thanh đầu trang điện thoại** (`Navbar.jsx`, `navbar.css`, `button-icons.js`, `LanguageSwitcherSettings.jsx`):
  - Icon giỏ đổi sang kiểu xe đẩy nét mảnh giống icon cạnh nút Mua ngay (áp dụng cho `navbarCart` và icon `cart` chung; Admin vẫn đổi được kiểu icon).
  - Ẩn nút đổi ngôn ngữ trên thanh đầu trang điện thoại (vẫn có trong menu 3 gạch). Admin › Ngôn ngữ có ô "Hiện cả trên thanh đầu trang điện thoại" để bật lại.
- **Giỏ hàng** (`ShopCart.jsx`, `CartFormPreview.jsx`, `shop-cart.css`, `mobile-glass.css`, `FormBuilderPanels.jsx`):
  - Mỗi dòng chia ô lưới riêng: tên và nút × ở góc phải, dung tích, giá (kèm đơn giá × số lượng), rồi ô số lượng và nút Chi tiết. Nút × không còn đè lên giá.
  - Cả giỏ dùng một màu nền (đầu, thân, chân giỏ). Bỏ lớp khung mờ (glass) và lớp làm mờ nền phía sau trên các hộp thoại cửa hàng (trừ hộp chi tiết tra cứu đơn), bỏ bóng/viền bóng của kiểu nút chung trên nút ×, nút tăng giảm số lượng. Mặc định màu nền trong Admin đổi thành trắng cho khớp với trang thật.
  - Ô số lượng trong giỏ gọn lại: nút tròn 30 px sát ô số.
- **Ô tăng giảm số lượng ở trang sản phẩm** (`purchase-selection.css`, `product-detail-mobile.css`, `ProductPurchaseSelection.jsx`, `ProductDetail.jsx`, `ProductDetailPanels.jsx`, `registry.js`): kiểu viên thuốc, 2 nút tròn sát số ở giữa. Admin › Chi tiết sản phẩm › bấm ô số lượng để chỉnh màu nền, viền, nền nút, màu dấu +/−, màu số, bo góc, chiều cao máy tính và điện thoại.
- **Form đặt hàng trên điện thoại** (`checkout.css`, `checkout-presentation.js`): không còn phủ kín màn hình, chừa khoảng hở phía trên 48 px (Admin › Form đặt hàng › "Khoảng hở phía trên trên điện thoại", 0–160 px; tối đa 1/4 vùng nhìn thấy để khi bàn phím mở form vẫn đủ chỗ). Chiều cao không đổi theo ô đang nhập: bản thử đầu đổi chiều cao khi ô nhập có focus, nên lúc bấm "Áp dụng" mã quà thì form co lại và cú bấm trượt khỏi nút (2 bài kiểm thử mã ưu đãi bắt được lỗi này). Góc trên bo theo "Bo góc form".
- **Hiệu ứng đóng/mở**:
  - Ảnh lớn (lightbox) hiện dần khi mở thay vì bật đột ngột (`product-detail.css`). Chỉ đổi độ trong, không phóng to/thu nhỏ khung, để kích thước đúng ngay từ đầu.
  - Vệt sáng thanh miễn phí ship trong giỏ và vệt sáng quét ảnh lớn khi mở trang sản phẩm chuyển từ `background-position` sang `transform`, nên chạy trên GPU và không phải vẽ lại liên tục.
  - Sửa 2 bài kiểm thử còn giả định giỏ nằm giữa màn hình (`qa/responsive-cleanup.spec.js`, `qa/browser-adaptation.spec.js`): nay kiểm tra giỏ là bảng trượt từ đáy trên điện thoại, ngăn kéo cạnh phải trên máy tính, trượt xuống khi đóng, và nút × không đè lên giá.
- **Trang chi tiết sản phẩm** (`ProductDetail.jsx`, `product-detail.css`, `MobileDetailSettings.jsx`, `StylePanels.jsx`, `ProductImagePanels.jsx`):
  - Khoảng trống từ khối cuối tới chân trang giảm (điện thoại từ khoảng 170 px còn khoảng 77 px đến chữ đầu chân trang; máy tính từ 140 px còn khoảng 80 px). Chân trang đã tự chừa chỗ cho thanh Mua ngay dính dưới màn hình nên trang không đệm thêm. Admin › Chi tiết sản phẩm › "Khoảng trống cuối trang" chỉnh riêng máy tính và điện thoại.
  - Mũi tên trái/phải của hàng ảnh phụ đứng hẳn ra ngoài, không đè lên ảnh phụ mờ. Admin › Ảnh phụ › "Khoảng cách mũi tên với ảnh mờ".
- **Trang Điều khoản & Chính sách** (`PolicyPage.jsx`, `order-tracking.css`, `policy-page.js`, `SharedBuilderPanels.jsx`):
  - Bỏ khoảng trống lớn và tiêu đề lệch giữa. Đầu trang thành một khung (dòng nhỏ, tiêu đề, giới thiệu).
  - Máy tính: mục lục bám cột trái, tự sáng theo phần đang đọc. Điện thoại: mục lục thành hàng chip vuốt ngang.
  - Mỗi mục một thẻ có biểu tượng. Cam kết hiện dạng dấu ✓. Nội dung tự tách đoạn theo dòng xuống. Ưu đãi giao hàng nổi bật trong ô màu nhẹ.
  - Khung Liên hệ thành 3 ô có biểu tượng; SĐT và email bấm được.
  - Admin thêm: tiêu đề mục lục (để trống để ẩn mục lục), nền khung đầu trang, nền ô biểu tượng; màu nhấn áp dụng cho biểu tượng. Các ô chữ, kiểu chữ, khung cũ giữ nguyên.
- **Tra cứu đơn bằng số điện thoại** (`server/order-tracking.js`, `tests/order-tracking.test.js`): trang tra cứu đã có chế độ Số điện thoại (mặc định). Nhưng kiểu tra này cần chỉ mục ghép Firestore (`customer.phone` + `createdAt`). Nếu chỉ mục chưa triển khai, khách nhận lỗi "Danh sách đang cập nhật. Vui lòng tra cứu bằng mã đơn". Nay khi thiếu chỉ mục, máy chủ lấy đơn theo số điện thoại (tối đa 300), tự xếp mới nhất trước và phân trang như cũ. Vẫn chỉ trả bản tóm tắt, vẫn giữ giới hạn số lần tra.
- **Vệt sáng cho nút Xem sản phẩm và Đăng ký nhận tin** (`global.css`, `glass-surfaces.js`, `SurfaceSettings.jsx`, `admin.css`): lướt qua theo cùng chu kỳ và độ sáng với nút Mua ngay, bắt đầu trễ hơn để không nhấp nháy cùng lúc. Admin › Hiệu ứng cao cấp có công tắc riêng và xem trước. Tự tắt khi máy bật giảm chuyển động.
- **Footer** (`Footer.jsx`, `footer.css`, `FooterPanels.jsx`, `home-model.js`, `save-sections.js`):
  - Logo đen cho Instagram, Facebook, TikTok, YouTube.
  - Biểu tượng đen cho Zalo, điện thoại, email, địa chỉ.
  - Bấm một mục liên hệ hoặc mạng xã hội trong Admin › Chân trang để bật/tắt từng nhóm, đổi màu, cỡ biểu tượng (lưu ở `footerIcons`). Link gọi điện bỏ dấu chấm trong số.
- **Hiệu suất** (`navbar.css`, `shop-cart.css`, `product-detail.css`):
  - Đo trên Chromium mô phỏng iPhone 13, giảm CPU 4 lần, cuộn trang chủ và trang sản phẩm: không có tác vụ dài, khung hình p95 khoảng 16,8 ms.
  - Ngăn kéo menu khi đóng giữ lớp làm mờ nền 24 px ngoài màn hình; nay ẩn hẳn sau khi trượt ra.
  - Hai vệt sáng chạy bằng `background-position` (thanh miễn phí ship, ảnh lớn trang sản phẩm) chuyển sang `transform`.
  - Không còn hộp thoại nào dùng lớp làm mờ nền.
  - Chưa đo được trên iPhone thật.
- **Kiểm tra đã chạy**:
  - `npx eslint src qa server tests --quiet`: không lỗi.
  - `npm run check`: thoát mã 0, 376 unit test đạt (gồm unit test mới cho tra cứu bằng SĐT khi thiếu chỉ mục); lint, build, kiểm tra dung lượng bundle đạt.
  - Playwright đầy đủ (width-390 và width-1440): 427 đạt, 23 bỏ qua (do thiết lập sẵn), 4 lỗi, đều ở width-390:
    - 2 bài mã ưu đãi trong `qa/checkout-policy.spec.js` và 1 bài đóng form trong `qa/editor-checkout.spec.js`: do quy tắc đổi chiều cao form khi ô nhập có focus (đã bỏ, xem mục Form đặt hàng).
    - 1 bài lightbox trong `qa/editor-checkout.spec.js`: đo khung đúng lúc hiệu ứng phóng nhẹ đang chạy (đã đổi sang chỉ hiện dần).
    - Sau khi sửa, chạy lại `checkout-policy`, `editor-checkout`, `browser-adaptation`, `responsive-cleanup`, `policy-receipt-copy` ở cả 2 chiều rộng: 60 đạt, 8 bỏ qua.
  - Chụp màn hình bằng dev server (chỉ đọc dữ liệu web thật qua GET, chặn mọi yêu cầu ghi) để xem lại giỏ, form đặt hàng, ô số lượng, ảnh phụ, cuối trang sản phẩm, trang chính sách, trang tra cứu, footer ở 390 và 1440 px. Không đặt đơn thật, không gửi tra cứu thật.
- **Ảnh hưởng database**: Không đổi cấu trúc. Cấu hình trang chủ có thêm các trường tùy chọn: `footerIcons`, `productDetailStyles.quantityControl`, `productDetailStyles.pageBottom`, `productDetailStyles.thumbsLayout.arrowGap`, `productDetailStyles.purchaseOptions.mobileTopGap` (form đặt hàng), `policyPageContent.tocLabel`, `policyPageContent.frame.heroBackground`, `policyPageContent.frame.iconBackground`, `navStyles.languageSwitcher.mobileNavbar`, `navStyles.surfaces.secondaryShimmer`. Thiếu trường thì dùng mặc định. Tra cứu bằng SĐT khi thiếu chỉ mục đọc tối đa 300 đơn của đúng số đó.
- **Chưa làm**: dòng "Đánh" trong yêu cầu bị cắt giữa chừng nên chưa rõ cần gì.

## 05/12/2026 — Admin đợt 4: trang Khách hàng gộp, Email gọn lại, Đơn hàng không trùng thông tin

- **Lý do**: Chủ shop rà lại Admin và thấy nhiều phần trùng nhau. Danh sách khách nằm ở 3 nơi (Đơn hàng › Khách hàng, Email › Đăng ký nhận tin, Email › Người đặt hàng). Bảng và chi tiết đơn lặp cùng một thông tin. Yêu cầu thiết kế lại theo cách các trang thương mại lớn làm (Shopify: một danh sách Khách hàng; Klaviyo: trạng thái đồng ý nhận email gắn với từng người).
- **Trang Khách hàng mới** (menu nhóm Khách hàng, đứng trước Email):
  - Mỗi người một dòng, gộp người đăng ký nhận tin với người đặt hàng. Khóa gộp là email. Đơn không có email gộp theo SĐT vào đúng người từng đặt bằng email với cùng SĐT. Tên/SĐT lấy theo đơn mới nhất.
  - Cột: Khách hàng, Loại, Nhận email, Đơn hàng, Tổng giá trị, Hoạt động gần nhất.
  - Loại khách hiện dạng nhãn: Đăng ký nhận tin / Nhận tin khi đặt, Đặt hàng, Mua lại (từ 2 đơn chưa hủy), VIP (tổng giá trị từ 1.000.000 đ), Nhắc mua lại · N ngày (đơn hoàn tất gần nhất cách 30–45 ngày và chưa đặt thêm). Trước đây VIP gồm cả "từ 2 đơn"; nay tách thành Mua lại và VIP.
  - Tổng giá trị không tính đơn hủy, đơn hoàn tiền; đơn chưa có giá tính là đơn cần báo giá. "Đã thanh toán" chỉ tính đơn đã đánh dấu đã thanh toán.
  - Nút nhóm xem nhanh có số đếm: Tất cả, Đang nhận tin, Đã mua, Chưa mua, Mua lại, VIP, Nên nhắc mua lại, Không nhận tin. Tìm theo tên, email, SĐT, mã đơn. Sắp xếp theo hoạt động gần nhất, tổng giá trị, số đơn, tên.
  - Bấm vào khách mở hồ sơ: số đơn, tổng giá trị, đã thanh toán, khách từ ngày nào; liên hệ; trạng thái nhận email (nguồn, ngày đồng ý, thư chào mừng); danh sách đơn và nút mở từng đơn.
  - Chọn nhiều khách: Gửi email (chỉ người đang nhận tin, tối đa 100, mở Email › Gửi thư với người nhận đã chọn sẵn), đổi trạng thái nhận email (Tạm ngưng / Cho nhận tin lại / Xóa khỏi danh sách nhận tin), Bỏ chọn.
  - ⋯ › Xuất Excel đúng danh sách đang lọc (tên, email, SĐT, loại, nhận email, nguồn, ngày đăng ký, số đơn, đơn hủy, tổng giá trị, đã thanh toán, đơn gần nhất).
  - Không cho Admin bật lại nhận tin cho email đã tự hủy hoặc bị trả lại: kiểm tra ở cả máy chủ (`manageContacts` bỏ qua và báo số email bị bỏ qua) và giao diện.
  - Tài khoản chỉ có quyền Email (không có quyền Đơn hàng) chỉ thấy người đăng ký, có ghi chú rõ.
  - File: `src/admin/CustomersAdmin.jsx` (mới), `src/lib/customers.js` (mới), `server/newsletter-admin.js` (thay `?buyers=1` bằng `?customers=1`), `AdminApp.jsx`, `admin.css`.
- **Email gọn lại còn 4 tab**: Gửi thư, Thư đã gửi, Thư tự động, Thư cần xử lý.
  - Bỏ tab Đăng ký nhận tin và Người đặt hàng (đã chuyển sang trang Khách hàng).
  - "Thư đã gửi" gộp thư gửi người nhận tin và thư đơn hàng, chọn loại bằng nút "Thư gửi người nhận tin" / "Thư đơn hàng". Bỏ mục menu riêng "Thư đơn hàng". Địa chỉ cũ `#order-mails` và `#export` vẫn mở đúng chỗ.
  - Xuất Excel trên đầu trang Email còn 2 loại: Thư gửi người nhận tin, Thư đơn hàng đã gửi. Xóa phần xuất danh sách đăng ký cũ trong `email-export.js` (đã thay bằng xuất ở trang Khách hàng).
  - File: `NewsletterAdmin.jsx`, `EmailTabs.jsx`, `EmailExportMenu.jsx`, `email-export.js`, `AdminApp.jsx`.
- **Đơn hàng: bảng và chi tiết không lặp thông tin** (`OrdersAdmin.jsx`, `admin.css`):
  - Bỏ tab Khách hàng trong Đơn hàng (xóa `src/admin/OrderCustomers.jsx`, bỏ `summarizeOrderCustomers` trong `src/lib/order-summary.js`).
  - Bảng còn các cột: Đơn (mã + ngày), Khách hàng (tên + SĐT), Sản phẩm (sản phẩm đầu + "+N sản phẩm khác", số món), Tổng tiền, Thanh toán (nhãn màu), Trạng thái. Bỏ cột Thư xác nhận và nút Xem chi tiết: bấm vào dòng hoặc mã đơn để mở. Thư xác nhận chỉ hiện dưới Trạng thái khi bị lỗi, kèm nút Gửi lại mail. Lọc theo thư xác nhận chuyển vào "Bộ lọc khác".
  - Chi tiết đơn chia 2 cột. Bên trái: Sản phẩm (SL, đơn giá, thành tiền, tổng), Thanh toán (cách thanh toán, đã thanh toán, hoàn tiền), Xử lý đơn hàng, Thư đã gửi cho khách. Bên phải: Khách hàng (tên, SĐT, email, gửi email riêng), Giao hàng (địa chỉ, ghi chú của khách, gói quà, mã vận đơn), Ghi chú nội bộ. Bỏ các nút gọi/chép bị lặp và khối "Quy tắc tồn kho".
  - ⋯ có thêm "Thư đơn hàng đã gửi (Email)".
- **Kiểm tra đã chạy**:
  - `npx eslint src qa server tests --quiet`: không lỗi.
  - `npm run check`: thoát mã 0 (gồm unit test và build). Unit test mới `tests/customers.test.js`; sửa `tests/email-export.test.js`, `tests/newsletter.test.js`, `tests/order-summary.test.js`.
  - Playwright đầy đủ (width-390 và width-1440): 424 qua, 21 bỏ qua (do thiết lập sẵn), 1 lỗi ở `qa/admin-mobile-menu.spec.js`: test tìm chữ "Khách hàng" thì gặp cả tên nhóm lẫn mục menu mới. Đã sửa test để tìm đúng tên nhóm và chạy lại spec này: 2 qua, 2 bỏ qua. Spec mới `qa/admin-customers.spec.js`; sửa `qa/admin-appearance.spec.js`, `qa/admin-email-hub.spec.js`, `qa/admin-navigation.spec.js`, `qa/admin-mobile-menu.spec.js`, `qa/review-followup.spec.js`.
  - Chưa thử trên dữ liệu thật của web (không đặt đơn thật).
- **Ảnh hưởng database**: Không đổi cấu trúc dữ liệu, không ghi thêm. Trang Khách hàng chỉ đọc `newsletterSubscribers` và `orders` (mỗi loại tối đa 5.000 bản ghi, chỉ lấy các trường cần, báo khi danh sách bị cắt). `manageContacts` không còn bật lại nhận tin cho email đã hủy hoặc bị trả lại.
- **Trang thật đọc cấu hình**: Đây là công cụ nội bộ Admin, dùng giao diện chung của Admin, không có nội dung hiển thị ra web cần chỉnh.

## 05/12/2026 — Chuyển ảnh sản phẩm, giỏ hàng và form đặt hàng

- Gallery giữ ảnh trước cho đến khi ảnh đã chọn tải xong, rồi chuyển trong 180 ms. Trên điện thoại, chạm mở ảnh toàn màn hình, vuốt ngang đổi ảnh và vuốt dọc để đọc tiếp. Đồng bộ góc bo của thẻ thông tin với gallery ở bố cục mới.
- ShopCart dùng ngăn kéo cạnh phải trên desktop và bảng trượt từ đáy trên mobile, khóa cuộn nền và tải trước form. Giỏ đợi form sẵn sàng trước khi đóng để chuyển sang đặt hàng. Thu gọn nút xóa trên từng dòng và bỏ lớp mờ trong giỏ.
- ModalDialog đồng bộ lớp nền và chuyển động của khung. Form chọn dung tích và đặt hàng mở từ đáy trên mobile. OrderForm chuyển sang biên lai trong cùng hộp thoại và hiển thị lời nhắc nội bộ khi khách đang nhập dở. Nội dung lời nhắc chỉnh được trong admin.
- Kiểm tra bằng Chromium ở 390 và 1440 px cho gallery, giỏ, form, biên lai và nhắc chuyển khoản. 372 unit test đạt, build và kiểm tra dung lượng bundle đạt. Lint còn 3 cảnh báo. Chưa thử bàn phím ảo và cử chỉ trên thiết bị thật. Không thay đổi database.

## 05/12/2026 — Khung hình đầu của Hero, dải chữ và xử lý cuộn

- Hero và Marquee khởi động hiệu ứng ngay khi trang đang hiển thị và người dùng cho phép chuyển động. Observer dùng ngưỡng 0 cho hai khối; carousel và slideshow tiếp tục dùng ngưỡng 15%. Hero desktop gộp tọa độ chuột và đo khung tối đa một lần mỗi frame có chuyển động chuột.
- Hook thanh công cụ chỉ đăng ký sự kiện cuộn trên Safari mobile. Android tiếp tục theo dõi resize, focus và zoom.
- 372 unit test đạt, lint, build và kiểm tra bundle đạt. Chromium ở 390/1440 px: 32 ca đạt, 6 ca dành cho mobile bỏ qua ở desktop. Đã kiểm tra trước callback observer, khi còn 10 px Hero, sau khi khuất và khi quay lại. 20 sự kiện chuột đồng bộ cho 0 lần đọc rect trực tiếp và 1 lần ở frame kế tiếp. Chưa đo trên điện thoại thật. Không đổi database.

## 04/12/2026 — Giảm công việc khi cuộn trên Home và chi tiết sản phẩm

- Thẻ nội dung trên mobile dùng nền hồng nhạt và viền thay cho blur nền. Giảm số lớp kính nổi chồng nhau. Đốm nền dùng radial-gradient tĩnh; ảnh sản phẩm bỏ will-change thường trực.
- Navbar dùng chiều cao đo sẵn; trên Home, menu dưới dùng chung một lịch đo cho hiển thị và chọn mục. Lưu vị trí section khi bố cục thay đổi. ChatHint dùng IntersectionObserver cho va chạm; thanh tab tự theo dõi DOM cục bộ cả ở preview.
- Hero desktop dịch ảnh bằng transform; card hiện theo nhóm một lần. Hero và ticker tạm dừng khi khuất. Cô lập bố cục các khối sâu và cho trình duyệt trì hoãn render footer ngoài màn hình.
- 372 unit test, lint, build và kiểm tra bundle đạt. Chromium 390/1440 px đã kiểm tra thanh điều hướng, carousel, tab, gợi ý chat, hero/ticker dừng và chạy lại. Trong fixture cuộn 1.500 px qua 75 bước, không đọc lại bounding rect của các section sau khi bố cục ổn định, mục Sản phẩm được chọn đúng ở 390 px. Chưa đo FPS/VRAM trên điện thoại thật. Không thay đổi database.

## 04/12/2026 — Admin đợt 3: gộp Email, "Giao diện web", xử lý nhiều đơn + in phiếu giao hàng, menu điện thoại dạng ngăn kéo, phí ship mặc định, Tìm nhanh Ctrl+K

- **Lý do**: Chủ shop rà lại Admin và yêu cầu 6 mục ①–⑥ bên dưới.
- **① Gộp Email**:
  - "Thư cần xử lý" và "Xuất danh sách" chuyển vào trang Email, có tab riêng. Bỏ trang/mục menu rời. Xóa `src/admin/EmailExport.jsx`, thêm `EmailExportMenu.jsx` và `OrderMailsPage.jsx`.
  - Sửa giao diện `MailReview.jsx`.
  - File: `EmailTabs.jsx`, `NewsletterAdmin.jsx`, `MoreMenu.jsx`, `AdminApp.jsx`.
- **② Đổi tên mục menu "Trang chủ" thành "Giao diện web"** cùng các dòng hướng dẫn nhắc tới mục này (`AdminApp.jsx`, `ChatSettings.jsx`, `CartReminderSettings.jsx`, chú thích `brand-typography.js`).
- **③ Đơn hàng: chọn nhiều đơn, xử lý hàng loạt, in phiếu giao hàng** (`OrdersAdmin.jsx`):
  - Ô chọn ở từng dòng, ô "Chọn tất cả đơn trên trang này", và trên điện thoại có ô chọn tất cả ở đầu danh sách. Đổi bộ lọc thì bỏ chọn.
  - Thanh thao tác dính đáy màn hình: "Xác nhận đơn", "Chuyển Đang giao", "In phiếu giao hàng", "Bỏ chọn".
  - Trước khi xử lý có hộp xác nhận ghi rõ: bao nhiêu khách sẽ nhận email, bao nhiêu đơn chưa có mã vận đơn, bao nhiêu đơn bị bỏ qua vì sai trạng thái.
  - Xử lý lần lượt từng đơn. Đơn nào lỗi thì vẫn được chọn và được báo theo mã đơn.
  - Phiếu giao hàng in mỗi đơn một trang và chỉ in phần phiếu. Phiếu gồm người gửi, mã đơn, mã vận đơn, người nhận, sản phẩm, tiền và dòng thu hộ COD hoặc "Đã thanh toán — không thu tiền". Tùy chọn thêm ghi chú khách, gói quà/thiệp và ghi chú nội bộ.
  - Trang mới **Cài đặt › Phiếu giao hàng** (`PackingSlipSettings.jsx`). Ở đây sửa được:
    - Tiêu đề, thông tin người gửi, lời nhắn cuối phiếu.
    - Khổ giấy: A5, A4, A6 hoặc nhãn 100×150mm.
    - Bật/tắt từng phần của phiếu.
    - Kiểu chữ tiêu đề và chữ trong phiếu: font, cỡ in, màu, độ đậm, căn chữ.
    - Có khung xem trước bằng đơn mẫu. Bản in thật đọc đúng cấu hình đã lưu.
  - File mới: `src/lib/packing-slip.js`, `src/admin/PackingSlip.jsx`, `packing-slip.css`, `packing-slip-api.js`. `SloganTypographyEditor` thêm chế độ `print`: một cỡ chữ in, không có cỡ riêng cho điện thoại.
- **④ Menu Admin trên điện thoại (≤800px)** (`AdminApp.jsx`, `admin.css`, `VisualBuilder.css`):
  - Thanh trên cao 56px, luôn ở đỉnh màn hình: ☰, ORORA, Tìm nhanh và chuông có số đơn chờ xác nhận (bấm vào mở trang Đơn hàng).
  - ☰ mở menu dạng ngăn kéo trượt từ trái, có nền mờ, hiện tên nhóm. Đóng menu bằng Esc, bấm nền mờ hoặc chọn một mục; đóng xong focus quay về nút ☰. Khi menu mở, phần còn lại của trang bị khóa (`inert`).
  - Các thanh công cụ dính trên cùng được đẩy xuống dưới thanh 56px (`--admin-top-offset`).
- **⑤ Phí vận chuyển mặc định cho các tỉnh/thành chưa đặt phí riêng** (`src/lib/shipping.js`, `ShippingAdmin.jsx`, `tests/shipping.test.js`).
- **⑥ Tìm nhanh Ctrl+K / ⌘K và thay hộp xác nhận của trình duyệt**:
  - `CommandPalette.jsx` mới. Mở bằng Ctrl+K, bằng nút "Tìm nhanh" trong menu trái hoặc nút trên thanh điện thoại. Tìm được:
    - Trang Admin và tab Email.
    - Đơn hàng: từ 3 ký tự, tìm trên máy chủ theo mã OW_, SĐT, email hoặc tên. Có thêm lựa chọn "Mọi đơn của SĐT …" và "Tìm “…” trong Đơn hàng".
    - Sản phẩm (mở thẳng vào màn sửa).
    - Các mục chỉnh giao diện web.
  - Chọn bằng ↑/↓ rồi Enter.
  - `OrdersAdmin.jsx` nhận yêu cầu tìm từ hộp Tìm nhanh. `ProductsAdmin.jsx` nhận yêu cầu mở sản phẩm (nếu đang có thay đổi chưa lưu thì hỏi trước).
  - Thay `window.confirm` ở Admin bằng hộp xác nhận của Admin:
    - Rời mục khi có thay đổi chưa lưu, gồm cả khi bấm nút Quay lại của trình duyệt (`AdminApp.jsx`).
    - Tải lại bản dịch (`TranslationAdmin.jsx`).
    - Xóa bản dịch (`PhraseTranslationForm.jsx`).
    - Xóa danh mục (`SharedBuilderPanels.jsx`).
  - `window.confirm` còn ở trang đặt hàng ngoài web (`OrderForm.jsx`), không thuộc Admin nên chưa đổi.
- **Giao diện công cụ nội bộ**: Thanh điện thoại, ngăn kéo, hộp Tìm nhanh và thanh thao tác nhiều đơn dùng kiểu chung của Admin và không có mục chỉnh riêng. Đây là công cụ nội bộ, khách không thấy. Phiếu in (phần chủ shop cần đổi) chỉnh được ở Cài đặt › Phiếu giao hàng.
- **Test mới**:
  - `tests/packing-slip.test.js`
  - `qa/admin-orders-bulk.spec.js`
  - `qa/admin-mobile-menu.spec.js`
  - `qa/admin-command-palette.spec.js`
  - `qa/admin-email-hub.spec.js`
  - `qa/admin-shipping.spec.js`
- **Test cập nhật**: `qa/translation-admin.spec.js` (bấm trong hộp xác nhận mới), `qa/admin-navigation.spec.js`, `qa/admin-appearance.spec.js`, `qa/fixtures.js`.
- **Kiểm tra**:
  - `npx eslint src qa server tests --quiet`: sạch.
  - `npm run check`: đạt (372/372 unit test, build, kiểm tra dung lượng gói đầu trang đạt).
  - Playwright đầy đủ (390 và 1440): 419 đạt, 21 bỏ qua theo thiết kế (test chỉ dành cho điện thoại hoặc máy tính), 0 lỗi.
- **Database**:
  - `settings/home` có thêm trường không bắt buộc `shippingSettings.defaultFee`.
  - Thêm document `settings/packingSlip`. Chỉ admin đọc/ghi được, theo luật hiện có (`settings/{docId}` ngoài `home`/`productCategories` chỉ cho admin). Không đổi `firestore.rules`.
  - Không đổi dữ liệu đơn hàng. Thao tác hàng loạt dùng lại API đổi trạng thái hiện có.
## 04/12/2026 — Bỏ hiệu ứng kéo ảnh ngang khi mở sản phẩm, dùng chuyển trang mượt chuẩn editorial

- **Lý do**: Hiệu ứng phóng/kéo ảnh sản phẩm ngang màn hình (`orora-product-image` View Transition) gây méo tỷ lệ ảnh và thiếu tinh tế; chủ shop yêu cầu bỏ và chuyển sang kiểu chuyển trang mượt gọn gàng như các website thương hiệu cao cấp.
- **Thay đổi chính**:
  - `src/lib/product-navigation.js`, `src/components/ProductCard.jsx`, `src/styles/product-detail.css`: Bỏ `navigateWithImage`, `imageTransitionActive` và quy tắc CSS `view-transition-name: orora-product-image`. Giữ nguyên cơ chế tải sẵn mã trang chi tiết và ảnh sản phẩm khi rảnh / lúc chạm (`prefetchProductDetail`, `prepareProductDetail`) để mở trang tức thì.
  - `src/components/StorefrontRouter.jsx`, `src/styles/page-motion.css`: Toàn bộ luồng chuyển từ thẻ sản phẩm sang trang chi tiết đi qua hiệu ứng chuyển trang thống nhất (mờ dần + nổi nhẹ lên êm với đường cong `cubic-bezier(.22, 1, .36, 1)`, thanh điều hướng trên và thanh dưới đứng yên). Vẫn chỉnh được kiểu chuyển trang (*Nổi nhẹ lên* / *Mờ dần* / *Trượt ngang*), thời gian và bật/tắt trong **Admin › Thiết kế toàn trang › Chuyển trang và thanh tải**.
  - `src/admin/builder/SurfaceSettings.jsx`: Gỡ công tắc thừa *"Ảnh sản phẩm chuyển mượt sang trang chi tiết"* và cập nhật dòng hướng dẫn trỏ xuống mục *Chuyển trang và thanh tải* ngay bên dưới.
- **Kiểm tra**:
  - `npm run check`: đạt (367/367 unit test qua, ESLint sạch, Vite build và giới hạn dung lượng gói đạt).
- **Database**: không thay đổi cấu trúc, không ghi dữ liệu.

## 04/12/2026 — Chat AI: đổi model OpenAI mặc định sang GPT-6 Luna (`gpt-6-luna`)

- **Lý do**: Chủ shop yêu cầu chuyển model Chat AI sang GPT-6 Luna (`gpt-6-luna`).
- **Thay đổi chính**:
  - `server/chat.js`: Đổi model mặc định khi không đặt `OPENAI_CHAT_MODEL` từ `gpt-4.1-mini` sang `gpt-6-luna`; đặt `reasoning: { effort: "low" }` cho các model `gpt-6*` để phản hồi nhanh trong khung chat và tăng `max_output_tokens` lên `1600` (tránh cắt ngắn JSON vì token suy luận tính vào giới hạn output).
  - `tests/chat.test.js`: Cập nhật kiểm thử model mặc định `gpt-6-luna`, `reasoning.effort = "low"` và `max_output_tokens = 1600`.
- **Kiểm tra**:
  - `npm run check`: đạt (367/367 unit test qua, ESLint sạch, Vite build và giới hạn dung lượng gói đạt).
  - Giới hạn: chưa gọi API OpenAI thật trong môi trường test (dùng mock `fetchImpl`); nếu Vercel đang đặt biến môi trường `OPENAI_CHAT_MODEL`, cần cập nhật thành `gpt-6-luna` hoặc xóa biến để dùng mặc định.
- **Database**: không thay đổi cấu trúc, không ghi dữ liệu.

## 04/12/2026 — Chat AI: bỏ 3 câu hỏi gợi ý sau mỗi câu trả lời của trợ lý

- **Lý do**: Chủ shop yêu cầu bỏ 3 nút câu hỏi gợi ý tiếp theo hiển thị bên dưới mỗi phản hồi trong khung Chat AI.
- **Thay đổi chính**:
  - `src/components/ChatPanel.jsx`: Bỏ khối `.orora-chat-followups` hiển thị 3 câu hỏi gợi ý sau mỗi tin nhắn của trợ lý AI.
  - `src/lib/chat-appearance.js`: Bỏ nhóm chỉnh kiểu chữ `Câu hỏi tiếp theo` (`followups`) trong phần Kiểu chữ của Admin › Chat AI để không còn mục chỉnh thừa.
  - Giữ nguyên cấu trúc phản hồi của API `server/chat.js` và 4 lựa chọn ban đầu (có thể xóa/sửa trong Admin › Chat AI › Câu hỏi gợi ý).
- **Kiểm tra**:
  - `npm run check`: đạt (367/367 unit test qua, ESLint sạch, Vite build và giới hạn dung lượng gói đạt).
- **Database**: không thay đổi cấu trúc, không ghi dữ liệu.

## 04/12/2026 — Email › Người đặt hàng: bỏ cột "Đơn gần nhất" và bấm vào mở nhanh đơn hàng theo email

- **Lý do**: Chủ shop muốn bảng **Email › Người đặt hàng** gọn hơn (bỏ cột "Đơn gần nhất") và khi bấm vào một email/dòng thì chuyển thẳng sang mục **Đơn hàng** có sẵn địa chỉ email đó trong ô tìm kiếm để xem nhanh toàn bộ đơn của khách.
- **Thay đổi chính**:
  - `src/admin/NewsletterAdmin.jsx`, `src/styles/admin.css`: Bỏ cột **Đơn gần nhất** khỏi bảng **Người đặt hàng**; biến từng dòng và địa chỉ email thành nút bấm mở nhanh danh sách đơn hàng của email đó.
  - `src/admin/AdminApp.jsx`, `src/admin/OrdersAdmin.jsx`: Truyền `onOpenOrdersByEmail` từ `AdminApp` sang `NewsletterAdmin`; khi mở **Đơn hàng** kèm `pendingRequest.search`, tự chuyển bộ lọc về **Tất cả trạng thái**, điền sẵn email vào ô tìm kiếm và gọi thêm `customerEmail` từ server để nạp đủ cả các đơn cũ hơn của email đó.
- **Kiểm tra**:
  - `npm run check`: đạt (367/367 unit test qua, ESLint sạch, Vite build và giới hạn dung lượng gói đạt).
- **Database**: không thay đổi cấu trúc hay ghi dữ liệu; chỉ đọc thêm truy vấn đơn hàng theo `customerEmail` khi bấm chuyển từ bảng Người đặt hàng.

## 04/12/2026 — Gỡ nút đồng bộ mẫu và khung quy tắc gửi tự động ở Thư tự động (giữ nguyên chuẩn 3 bước & xem trước theo loại thư)

- **Lý do**: Chủ shop đã đồng bộ xong các mẫu thư đơn hàng sang chuẩn 3 bước (`1. Đã xác nhận` · `2. Đang giao hàng` · `3. Hoàn tất`) và yêu cầu gỡ nút đồng bộ cùng khung quy tắc gửi để giao diện gọn gàng.
- **Thay đổi chính**:
  - Gỡ nút **Đồng bộ mẫu này / Đồng bộ tất cả mẫu chuẩn** và khung **Quy tắc gửi tự động** khỏi `src/admin/OrderEmails.jsx`, CSS liên quan trong `src/styles/admin.css` và các action `saveOrderMailRules` / `syncDefaultOrderTemplates` trong `server/newsletter-admin.js`.
  - Gỡ đọc `orderMailRules` khỏi `server/orders.js` (trở về luồng gửi chuẩn mặc định), xóa file `src/lib/order-mail-rules.js` và `tests/order-mail-rules.test.js`.
  - Cập nhật câu mô tả ngắn trong `src/lib/mail-presets.js`. Giữ nguyên bộ 3 bước chuẩn (`1. Đã xác nhận` · `2. Đang giao hàng` · `3. Hoàn tất`), bước sáng đúng cho từng mẫu và bản xem trước theo loại thư (`sampleOrderForStage`).
- **Kiểm tra**:
  - `npm run check`: đạt (367/367 unit test qua, ESLint sạch, Vite build và giới hạn dung lượng gói đạt).
- **Database**: không đổi cấu trúc, không ghi thêm dữ liệu (nếu trước đó có lưu `newsletterSettings/orderMailRules` thì hệ thống không đọc nữa).

## 04/12/2026 — Chuẩn hóa 3 bước mẫu thư đơn hàng (1. Đã xác nhận · 2. Đang giao hàng · 3. Hoàn tất) và thêm quy tắc gửi tự động theo sự kiện & loại thanh toán

- **Lý do**: Thanh tiến trình 3 bước trên các mẫu thư đơn hàng đang đặt tên và tô sáng lệch nhau (vd. mẫu Đang giao hàng hiển thị bước 3, mẫu Cảm ơn lại ghi 3 bước khác), bản xem trước trong form soạn thư chỉ dùng 1 đơn COD mẫu chung, và quản trị viên chưa có tùy chọn bật/tắt, chọn thời điểm gửi hoặc lọc loại thanh toán (COD / Chuyển khoản) cho từng mẫu thư tự động.
- **Thay đổi chính**:
  - **Đồng bộ thanh tiến trình 3 bước chuẩn** (`src/lib/mail-design.js`, `src/lib/mail-html.js`, `src/lib/mail-presets.js`):
    - Chuẩn hóa toàn bộ mẫu thư đơn hàng và form chỉnh (`Khung và màu email › Mã đơn`) về cùng 3 bước: **`1. Đã xác nhận`** · **`2. Đang giao hàng`** · **`3. Hoàn tất`** (Hoàn tất chính là thư Cảm ơn sau khi nhận hàng).
    - Sửa bước đang sáng (`orderActiveStep`): mẫu **1. Đã xác nhận đơn** & **Đã thanh toán (PayOS)** sáng bước `1`; mẫu **2. Đang giao hàng** sáng bước `2` (`✓ 1. Đã xác nhận` · `✓ 2. Đang giao hàng` · `3. Hoàn tất`); mẫu **3. Hoàn tất (Cảm ơn)** sáng đủ 3 bước (`✓` cả 3 bước); mẫu **Nhắc thanh toán** tắt thanh tiến trình mặc định vì đơn chưa thanh toán.
    - Thêm nút **Đồng bộ mẫu này** và **Đồng bộ tất cả mẫu chuẩn** trong `Admin › Email / Đơn hàng › Thư tự động` (`OrderEmails.jsx`, `server/newsletter-admin.js` action `syncDefaultOrderTemplates`) để cập nhật nhanh các mẫu đã lưu cũ trong Firestore về chuẩn mới.
  - **Xem trước đúng trạng thái từng mẫu trong form** (`src/admin/mail-order-preview.js`, `src/admin/MailWriter.jsx`):
    - Thêm `sampleOrderForStage(stage)` để khung xem trước hiển thị đúng đơn minh họa theo loại thư đang chọn (Đã thanh toán, Chờ chuyển khoản có khung ngân hàng, Đang giao kèm mã vận đơn, Hoàn tất, Đã hủy, Đã hoàn tiền).
  - **Quy tắc gửi tự động theo thời điểm & loại thanh toán** (`src/lib/order-mail-rules.js` mới, `src/admin/OrderEmails.jsx`, `server/newsletter-admin.js`, `server/orders.js`, `src/styles/admin.css`):
    - Cho phép bật/tắt gửi tự động từng mẫu thư đơn hàng, chọn thời điểm gửi (vd. *Ngay khi khách đặt đơn* hoặc *Khi Admin chuyển sang Đã xác nhận*; hủy đơn chọn gửi tay hay gửi mọi lần hủy), chọn loại thanh toán áp dụng (*Tất cả*, *COD & Chuyển khoản thủ công*, *Chỉ COD*, *Chỉ Chuyển khoản*), và chỉnh số phút chờ gửi **Nhắc thanh toán** (`5–1440` phút).
    - Server (`server/orders.js`) đọc `newsletterSettings/orderMailRules` để áp dụng thật trên các luồng: tạo đơn, fallback PayOS, webhook PayOS, nhắc thanh toán, tự hủy quá hạn, đổi trạng thái đơn và hoàn tiền.
- **Kiểm tra**:
  - `npm run check`: đạt (370/370 unit test qua, gồm bộ test mới `tests/order-mail-rules.test.js` và cập nhật `tests/mail-html.test.js`; ESLint sạch; Vite build và kiểm tra dung lượng gói đạt).
  - Giới hạn: chưa chạy Playwright trực tiếp trên VM này do môi trường chưa cài sẵn binary Chromium của Playwright; đã đối chiếu `qa/admin-confirm.spec.js` giữ nguyên các nhãn và selector.
- **Database**: Thêm tài liệu tùy chọn `newsletterSettings/orderMailRules` khi quản trị viên bấm lưu quy tắc gửi (chưa lưu thì dùng mặc định giữ nguyên hành vi cũ); không đổi cấu trúc bảng hiện có.

## 04/12/2026 — Bấm sản phẩm mở nhanh, hết giật; bỏ con trỏ "Xem" + nút hút chuột, cánh hoa rơi, 14 ngôi sao lấp lánh và chữ cực quang ở Hero

- **Lý do**: Chủ shop thấy mở trang sản phẩm hơi lag và yêu cầu bỏ con trỏ "Xem" + nút hút theo chuột (mục 7 vừa làm). Chủ shop cũng yêu cầu xóa các hiệu ứng không dùng: nút Bật/Tắt cánh hoa (tạo dải trắng lẻ loi dưới Footer khi bật cánh hoa), chữ tiêu đề Hero chạy màu cực quang + quầng mờ đổi màu phía sau, 14 ngôi sao Sparkles nhấp nháy.
- **Mở trang sản phẩm nhanh hơn, ảnh bay không còn khựng**:
  - Đo trên bản build ở máy làm việc, dùng dữ liệu thật của web, Chromium giả lập điện thoại, CPU chậm 4 lần. Chạm vào thẻ sản phẩm ở trang chủ rồi đo đến lúc tên sản phẩm hiện.
  - Trước khi sửa (bản 1bf95d3, trước các thay đổi hôm nay): tên sản phẩm hiện sau khoảng 730–910ms. Giữa lúc ảnh đang bay có một lần khựng 216–260ms.
  - Sau khi sửa: tên sản phẩm hiện sau 343–356ms ở 3/4 lần đo (1 lần 562ms). Trang chi tiết dựng xong ngay trong bước chuyển, nên ảnh bay không còn bị khựng giữa chừng.
  - Mã trang chi tiết được tải sẵn khi trình duyệt rảnh, sau khi trang chủ đã hiện sản phẩm (bỏ qua khi máy bật tiết kiệm dữ liệu). Mã cũng bắt đầu tải ngay lúc ngón tay/chuột nhấn xuống thẻ sản phẩm. Đã tải thì trang mở ngay, không qua khung chờ. (`src/lib/product-navigation.js`, `src/App.jsx`, `Collection.jsx`, `ProductCard.jsx`)
  - Danh sách sản phẩm trang chủ đã tải sẵn thì trang chi tiết lấy luôn sản phẩm từ đó, không đợi mạng; sau đó vẫn tải bản mới như cũ (tải bản mới lỗi thì vẫn giữ sản phẩm đang hiện, không nhảy sang trang báo lỗi). Sản phẩm ẩn vẫn không hiện. (`src/lib/product-catalog-peek.js` mới, `src/lib/api.js`, `ProductDetail.jsx`)
  - Bỏ các chỗ bắt trình duyệt tính lại bố cục giữa lúc mở trang:
    - Chiều cao thanh mua dưới đáy (điện thoại) chỉ đo bằng ResizeObserver.
    - Cuộn về đầu trang chỉ chạy khi đổi sản phẩm.
    - Hiệu ứng hiện dần các khối ẩn sẵn bằng style trực tiếp, thay cho `gsap.set`.
    - Thanh tải không đọc lại style khi kết thúc.
    - Navbar đọc vị trí cuộn ban đầu ở khung hình kế tiếp, không đọc ngay lúc đổi trang; cuộn xuống lần đầu vẫn ẩn navbar như cũ.
  - File: `ProductDetail.jsx`, `src/hooks/useProductReveal.js`, `TopProgress.jsx`, `Navbar.jsx`.
- **Bỏ con trỏ "Xem" + nút hút theo chuột**:
  - Xóa `src/components/PointerEffects.jsx` và `src/lib/pointer-effects.js`. Bỏ khỏi `App.jsx`, bỏ `data-cursor-label` ở `ProductCard.jsx`, bỏ CSS trong `page-motion.css` và `admin.css`.
  - Admin bỏ nhóm "Con trỏ "Xem" và nút hút theo chuột — máy tính" (`MotionSettings.jsx`).
- **Bỏ cánh hoa rơi và nút Bật/Tắt cánh hoa**:
  - Xóa `src/components/Petals.jsx`, `src/styles/petals.css`, `src/lib/petals.js` và `src/admin/builder/PetalSettings.jsx`.
  - Bỏ khỏi `App.jsx` và `SurfaceSettings.jsx`. Bỏ CSS liên quan trong `global.css` và `VisualBuilder.css`.
  - Nhóm Admin "Hiệu ứng, cánh hoa và icon nút" đổi tên thành "Hiệu ứng và icon nút" (`NavbarPanels.jsx`).
  - Cấu hình web thật lúc kiểm tra: cánh hoa đang tắt, nên trang thật không đổi gì.
- **Bỏ 14 ngôi sao Sparkles ở Hero**:
  - Xóa `Sparkles` khỏi `Extras.jsx` và `Hero.jsx`, cùng CSS `.sparkles`/`twinkle` trong `extras.css` và `hero.css`.
  - Trước đây các ngôi sao này hiện ở Hero khi máy không bật giảm chuyển động, nhấp nháy 3 lượt rồi dừng.
- **Bỏ chữ cực quang + quầng mờ sau tiêu đề Hero** (`hero.css`, `Hero.jsx`):
  - Chữ tiêu đề Hero giờ là màu đơn: mặc định màu mận của thương hiệu. Màu, font và cỡ chữ vẫn chỉnh ở Admin › Hero › Tiêu đề như cũ.
  - Bỏ dải màu chạy, quầng mờ đổi màu phía sau và hiệu ứng chữ trượt lên khi có màu riêng (`data-custom-color`, `--letter-delay`). Tiêu đề hiện ngay như phần còn lại của màn hình đầu.
  - Cấu hình web thật lúc kiểm tra: tiêu đề Hero đang để trống, nên không thấy khác biệt.
- **Test**:
  - Đổi tên `qa/petals-icons.spec.js` → `qa/button-icons.spec.js` và `tests/petals-icons.test.js` → `tests/button-icons.test.js`, bỏ phần cánh hoa, giữ phần icon nút. Cập nhật `playwright.browsers.config.js`.
  - Đổi tên nhóm trong `qa/admin-consistency.spec.js`, `qa/button-press.spec.js` và `qa/editor-checkout.spec.js`.
  - Bỏ kiểm tra `.sparkles` trong `qa/performance.spec.js`. Bỏ test con trỏ trong `qa/page-motion.spec.js`.
  - Thêm `tests/product-catalog-peek.test.js`: tìm sản phẩm theo đường dẫn/mã, không trả sản phẩm ẩn, chưa có danh mục thì trả về rỗng.
  - Thêm `qa/product-open.spec.js`: sản phẩm có sẵn trong danh mục hiện ngay và vẫn giữ khi tải bản mới lỗi; chưa có danh mục thì chờ tải và lỗi thì hiện màn "Chưa tải được sản phẩm" + nút Thử tải lại.
- **Kiểm tra**:
  - `npx eslint src qa server tests --quiet`: sạch.
  - `npm run check`: đạt (367/367 unit test, build, kiểm tra dung lượng gói đầu trang đạt).
  - Playwright đủ bộ, chiều rộng 390 và 1440: 399 đạt, 19 bỏ qua (test chỉ dành cho máy tính hoặc chỉ cho điện thoại), 0 lỗi.
    - Lượt chạy thứ nhất: các test Admin hỏng vì nhiều test giả lập `lib/api.js` không có hàm đọc danh mục mới; đã tách hàm này sang `src/lib/product-catalog-peek.js`.
    - Lượt chạy thứ hai: 2 lỗi. `nav-direction`: bản đầu sửa Navbar làm lần cuộn xuống đầu tiên không ẩn navbar (đã sửa bằng cách đọc ở khung hình kế tiếp). `admin-consistency`: khoảng cách Hero lệch 4px do đo sớm (chạy riêng 3/3 lần đều đạt).
    - Lượt cuối trên mã hoàn chỉnh: kết quả như trên.
  - Đo tốc độ mở sản phẩm: số liệu ở trên. Đây là đo trên bản build ở máy làm việc, CPU chậm 4 lần; chưa đo trên điện thoại thật.
- **Database**: không đổi cấu trúc, không xóa dữ liệu. Khóa cũ `navStyles.surfaces.petals` và các khóa con trỏ (nếu từng lưu) vẫn nằm trong `settings/home` nhưng web không đọc nữa.

## 04/12/2026 — Hiệu ứng chuyên nghiệp: chuyển trang mượt + thanh tải, con trỏ "Xem" + nút hút theo chuột, khung chờ lấp lánh, số giỏ lăn + thông báo có ảnh

- **Lý do**: Chủ shop chọn làm 4 gợi ý (6, 7, 8, 9) để giao diện giống web chuyên nghiệp hơn; tất cả chỉnh được trong Admin, tự tắt khi máy bật giảm chuyển động, không chạy hiệu ứng chuột trên điện thoại.
- **Chuyển trang mượt + thanh tải** (`src/components/StorefrontRouter.jsx`, `TopProgress.jsx` mới, `src/lib/top-progress.js` mới, `src/hooks/useLoadingProgress.js` mới, `src/styles/page-motion.css` mới, `src/lib/product-navigation.js`, `src/App.jsx`):
  - Đổi sang trang khác (không tính đổi neo `#` hay bộ lọc trên cùng trang, không tính Admin) thì trang cũ mờ/trượt ra, trang mới hiện vào bằng View Transitions; 3 kiểu: Nổi nhẹ lên (mặc định), Mờ dần, Trượt ngang (lùi trang thì trượt ngược). Navbar và thanh điều hướng dưới đứng yên. Trình duyệt không hỗ trợ thì chuyển như cũ; vuốt lùi trên điện thoại không chạy thêm hiệu ứng.
  - Bấm ảnh sản phẩm vẫn dùng hiệu ứng ảnh bay sẵn có (bộ chuyển trang chung nhường, không chạy chồng). Bấm nhanh nhiều link liên tiếp luôn hiện trang mới nhất.
  - Thanh tải mảnh trên đầu trang khi đang tải trang con, trang sản phẩm, danh sách sản phẩm hoặc chờ ảnh trước khi bay; chỉ hiện nếu tải lâu hơn 0,12 giây.
- **Con trỏ "Xem" + nút hút theo chuột** (`src/components/PointerEffects.jsx` mới, `src/lib/pointer-effects.js` mới, `ProductCard.jsx`):
  - Rê chuột vào ảnh thẻ sản phẩm: con trỏ thành vòng tròn chữ "Xem" (dịch sang EN/JA) đi theo chuột mượt.
  - Nút ở đầu trang chủ, Thêm vào giỏ / Mua ngay ở trang sản phẩm, Mua ngay trong giỏ và nút Đặt hàng hơi dịch theo chuột (tối đa 6px mặc định), trả về chỗ cũ khi rời.
  - Chỉ chạy trên máy tính có chuột, màn rộng hơn 768px; điện thoại/tablet cảm ứng không đổi.
- **Khung chờ lấp lánh** (`src/components/ProductSkeleton.jsx` mới, `Collection.jsx`, `ProductDiscovery.jsx`, `ProductDetail.jsx`, `storefront-polish.css`, `product-detail.css`):
  - Lúc đang tải danh sách sản phẩm: hiện khung giống thẻ thật (ảnh 4:5, tên, giá, nút) có ánh sáng chạy qua, 3 cột máy tính / 2 cột ≤1000px / 1–2 cột điện thoại theo cài đặt carousel. Gợi ý theo nhu cầu đổi chữ "Đang tải sản phẩm…" thành khung chờ.
  - Màu, tốc độ, bo góc và bật/tắt ánh sáng áp dụng cho cả khung chờ trang chi tiết.
- **Số giỏ lăn + thông báo có ảnh** (`src/components/RollingCount.jsx` mới, `CartToast.jsx` mới, `CartButton.jsx`, `MobileShopNav.jsx`, `ShopCart.jsx`, `src/lib/cart-presentation.js`, `cart-copy.js`, `i18n.js`, `shop-cart.css`, `rolling-count.css` mới):
  - Số lượng trên nút giỏ (máy tính), nút giỏ tròn điện thoại và thanh điều hướng dưới lăn như đồng hồ đếm khi thêm/bớt (tăng lăn lên, giảm lăn xuống). Ô số của nút giỏ tròn chuyển từ `::after` sang phần tử thật để lăn được, giữ nguyên màu Admin.
  - Thông báo "Đã thêm vào giỏ" có ảnh nhỏ sản phẩm (kèm dấu ✓), dòng "tên · dung tích" và nút **Xem giỏ** mở giỏ ngay. Thêm cùng sản phẩm lần nữa thì thông báo hiện lại và tính lại thời gian. Chữ "Xem giỏ" có bản dịch EN/JA.
- **Admin**:
  - Thiết kế toàn trang (dưới "Hiệu ứng cao cấp") thêm 3 nhóm (`src/admin/builder/MotionSettings.jsx` mới, `SurfaceSettings.jsx`, `admin.css`):
    - **Chuyển trang và thanh tải**: bật/tắt, kiểu, thời gian (150–700ms); bật/tắt thanh tải, màu, độ dày (2–6px). Có nút "Xem thử chuyển trang".
    - **Khung chờ khi tải sản phẩm**: bật/tắt ánh sáng, màu nền, màu ánh sáng, tốc độ, bo góc. Có khung xem trước.
    - **Con trỏ "Xem" và nút hút theo chuột — máy tính**: bật/tắt, chữ, kích thước, màu nền, kiểu chữ (font, cỡ, màu, độ đậm…); bật/tắt nút hút, độ hút (2–16px). Có khung xem trước rê chuột thử.
  - Giỏ hàng (`CartSettings.jsx`):
    - Thêm công tắc "Số lượng lăn như đồng hồ đếm".
    - Thêm nhóm **Thông báo "Đã thêm vào giỏ"**: chữ thông báo, bật/tắt ảnh, bật/tắt và chữ nút mở giỏ, thời gian hiện (1,5–6 giây, mặc định 3 giây), bo góc, kích thước ảnh, màu nền/viền, màu nút, kiểu chữ dòng thông báo và tên sản phẩm. Có xem trước dùng ảnh sản phẩm thật.
  - Lưu vào `navStyles.surfaces` và `navStyles.cart` như các cài đặt khác; trang thật đọc qua `applyGlassSurfaces`, `TopProgress`, `PointerEffects`, `ShopCart`.
- **Ghi chú**: Thẻ sản phẩm đã có sẵn ảnh thứ 2 khi rê chuột từ trước (không làm lại).
- **Kiểm tra**:
  - `npx eslint src qa server tests --quiet`: không lỗi.
  - `npm run check`: thoát 0, 367/367 test đơn vị qua, build và giới hạn dung lượng JS đạt.
  - Playwright đầy đủ `--project=width-390 --project=width-1440`: 399 qua, 19 bỏ qua, 0 lỗi. Thêm `qa/page-motion.spec.js` (chuyển trang chỉ chạy khi đổi trang và bật trong Admin, tắt khi giảm chuyển động; thanh tải không nháy khi tải nhanh; khung chờ đúng số cột và màu Admin; con trỏ "Xem" + nút hút chỉ chạy trên máy tính; lưu cài đặt Admin) và 2 test trong `qa/cart-settings.spec.js` (thông báo có ảnh, tên · dung tích, nút mở giỏ, số lăn rồi chỉ còn số mới; lưu cài đặt thông báo và số lăn). Test ô số nút giỏ điện thoại đổi sang đọc phần tử `.cart-badge`.
  - Chụp ảnh kiểm tra thông báo giỏ (390/1440), khung chờ (1440) và khung chỉnh Admin (390): không tràn ngang.
  - Giới hạn: chưa thử trên Safari/iPhone thật và trên ororavn.com với dữ liệu thật; không đặt đơn thật.
- **Database**: không đổi cấu trúc. Chỉ thêm khóa cài đặt mới (tùy chọn) trong `settings/home` khi quản trị bấm Lưu; chưa lưu thì dùng mặc định.

## 04/12/2026 — Admin: nhóm "Cài đặt" kiểu Shopify, danh sách mục Chỉnh giao diện thu/mở theo nhóm, chỉ số "Khách quay lại"

- **Lý do**: Chủ shop yêu cầu làm 3 góp ý còn lại sau review: gom các phần cài đặt đang rải rác về một nhóm "Cài đặt"; chia nhóm gọn danh sách mục bên trái của trình chỉnh Home; thêm số khách quay lại mua trong Thống kê.
- **Nhóm Cài đặt** (`src/admin/AdminApp.jsx`, `SettingsTabs.jsx`, `SettingsHome.jsx`, `PaymentSettings.jsx` mới, `src/styles/admin.css`):
  - Menu trái thêm mục **Cài đặt** (nhóm "Cửa hàng", biểu tượng bánh răng); bỏ 3 mục "Phí vận chuyển", "Chat AI", "Bản dịch" khỏi menu. Menu còn 10 mục.
  - Trang Cài đặt có thanh tab: Tất cả cài đặt · Thanh toán · Phí vận chuyển · Chat AI · Bản dịch. Trang "Tất cả cài đặt" chia nhóm Bán hàng / Khách hàng / Website, mỗi dòng có mô tả ngắn, bấm để mở đúng chỗ (kể cả Mời đánh giá, Kênh mua TikTok/Facebook, Tra cứu đơn hàng trong Chỉnh giao diện).
  - Trang mới **Thanh toán**: nút "Kết nối Webhook PayOS" (chuyển từ menu "⋯" của Đơn hàng sang, bỏ bản trùng ở Đơn hàng); nút mở "Kênh mua & thanh toán"; nút mở thẳng thiết lập "Tự hủy đơn chưa thanh toán" và lời nhắc khi khách rời trang (trong mục Form đã đặt hàng).
  - Đường dẫn cũ `#shipping`, `#chat`, `#translations` vẫn mở đúng trang; mục Cài đặt sáng trên menu, tiêu đề tab trình duyệt giữ tên trang con.
  - Trình chỉnh giao diện nhận yêu cầu dạng "mục:phần-tử" (vd. `ordersuccess:osLeave`) để mở thẳng một phần tử (`builder/VisualBuilder.jsx`).
- **Chỉnh giao diện – danh sách mục gọn hơn** (`builder/VisualBuilder.jsx`, `VisualBuilder.css`, `src/lib/page-sections.js`):
  - Navbar và Footer chuyển vào nhóm đầu "Chung cho mọi trang" (cùng Thiết kế toàn trang); nhóm Trang chủ chỉ còn các khối thân trang (vẫn đổi thứ tự ↑/↓ như cũ).
  - Mỗi nhóm có nút tiêu đề thu/mở, hiện số mục và số mục đang ẩn. Mặc định chỉ mở nhóm chung và nhóm đang chỉnh; chọn mục ở nhóm khác (kể cả bấm trên khung xem trước toàn trang) thì nhóm đó tự mở; khi gõ tìm kiếm thì mở hết.
  - Chỉ đổi cách hiển thị trong Admin; không đổi dữ liệu đã lưu hay giao diện trang khách.
- **Khách quay lại** (`server/analytics.js`, `src/admin/analytics-metrics.js`, `AnalyticsDashboard.jsx`, `AnalyticsKit.jsx`, `SalesReport.jsx`):
  - API `?sales=1` quét thêm lịch sử đơn 12 tháng trước kỳ (chỉ đọc 3 trường `createdAt`, `status`, `customer`; dừng ở 30.000 đơn và báo `historyTruncated`). Trả `returningBuyers`, `newBuyers`, `returningRate`, `returningRevenue`, `returningRevenueShare`; `&compare=1` trả thêm `previous.returningRate`. Một lần quét dùng cho cả kỳ này và kỳ trước.
  - Định nghĩa: khách quay lại = khách đặt đơn trong kỳ mà đã có đơn (không hủy) trong 12 tháng trước đó, hoặc đặt từ 2 đơn trong kỳ; nhận diện theo email, không có email thì theo SĐT. Có nút (i) giải thích.
  - Thống kê thêm thẻ **Khách quay lại** (tỷ lệ %, thay đổi "điểm %" so với kỳ trước, số khách quay lại / khách mới).
  - Trong "Chi tiết bán hàng", ô "Khách mua lặp lại" (chỉ tính trong kỳ, trùng ý) thay bằng **Doanh thu từ khách quay lại** (số tiền, % doanh thu, số khách).
- **Kiểm tra**:
  - `npx eslint src qa server tests --quiet` và `npm run check` (367 test, lint, build, dung lượng bundle): đạt. Thêm test API khách quay lại: khách có đơn 40 ngày trước tính là quay lại, khách mua 2 đơn trong kỳ tính là quay lại, đơn cũ hơn 1 năm hoặc đơn đã hủy không tính, tỷ lệ kỳ trước đúng.
  - Toàn bộ Playwright (width-390, 1440): 383 đạt, 19 bỏ qua, 0 lỗi.
  - Trong quá trình sửa: test cũ bấm thẳng vào mục ở nhóm đang thu → thêm hàm `expandSections` (`qa/fixtures.js`) mở các nhóm trước khi bấm; `adminNav` mở trang Phí vận chuyển / Chat AI / Bản dịch / Thanh toán qua mục Cài đặt. `builder-stability` chọn mục theo tên chính xác vì nút ↑/↓ (bản main) cũng chứa tên mục.
  - Sửa thêm lỗi tràn ngang ở màn 390px của thanh chọn kỳ Thống kê (6 lựa chọn Hôm nay…90 ngày từ bản main): trên điện thoại xếp lưới 3 cột. Thẻ phụ Thống kê xếp 2 cột trên điện thoại.
  - Danh sách mục Chỉnh giao diện trên điện thoại: mỗi nhóm thành hàng chip cuộn ngang (nút nhóm + các mục).
  - Đã xem ảnh chụp trang Cài đặt, Thanh toán, Chỉnh giao diện (1440) và Thống kê (390). Số liệu trong ảnh là dữ liệu giả của test.
- **Database**: không đổi cấu trúc, không ghi thêm. API thống kê đọc thêm các đơn trong 12 tháng trước kỳ (3 trường) mỗi lần mở Thống kê/Tổng quan có báo cáo bán hàng.

## 04/12/2026 — Review Admin lần 2: gộp mục Email, bỏ chỗ trùng, tiêu đề và chữ thống nhất

- **Lý do**: Chủ shop yêu cầu review lại toàn bộ Admin vừa sửa (thống kê, giao diện, email, đơn hàng, chỗ chỉnh Home) so với các trang quản trị chuyên nghiệp; thiếu thì bổ sung, dư hoặc trùng thì xóa.
- **Menu trái** (`src/admin/AdminApp.jsx`, `src/admin/EmailTabs.jsx` mới):
  - 3 mục "Email", "Thư cần xử lý", "Xuất danh sách email" gộp thành 1 mục **Email**, bên trong có thanh tab: Danh sách email · Gửi thư · Đã gửi · Thư cần xử lý · Xuất file. Số thư cần xử lý hiện trên mục Email và trên tab.
  - Menu còn 12 mục. Đường dẫn cũ (`#mail-review`, `#export`) vẫn mở đúng tab, mục Email vẫn sáng.
  - Bỏ 2 nút "Xuất Excel / CSV" trùng trong trang Email (đã có tab Xuất file).
- **Tiêu đề và chữ thống nhất**:
  - Trang Email, Thư cần xử lý, Xuất file dùng chung tiêu đề "Email" và mô tả một dòng.
  - "Kiểm Hàng" → "Kiểm kho" ở mọi chỗ (`InventoryAdmin.jsx`, `ProductVolumeEditor.jsx`, `admin-cache.js`, `OrdersAdmin.jsx`).
  - "Làm mới" → "Tải lại" (Thống kê, Thư cần xử lý) cho giống các trang khác.
  - Nút "Check" tiếng Anh → "Kiểm tra" (`OutlookCheck.jsx`, `NewsletterAdmin.jsx`, tiêu đề cột trong file xuất `email-export.js`; "Chưa check" → "Chưa kiểm tra").
  - Bỏ dấu "—" trong bảng email: tên trống hiện "Chưa có tên", thư chưa gửi hiện "Chưa gửi".
- **Thư cần xử lý** (`MailReview.jsx`): bộ lọc dùng ô nhập chuẩn của Admin, ô "Chọn tất cả" kiểu chung, khi trống hiện "Không có thư cần xử lý. Mọi thư đã gửi ổn.".
- **Danh sách email** (`NewsletterAdmin.jsx`): mỗi dòng bỏ cặp "Chọn thao tác + Áp dụng", thay bằng menu "⋯" (Tạm ngưng gửi / Cho nhận tin lại / Xóa email…, xóa vẫn hỏi xác nhận). Thao tác hàng loạt cho email đã chọn giữ nguyên. Menu "⋯" (`MoreMenu.jsx`) tự cuộn để hiện đủ khi nằm ở dòng cuối của bảng có thanh cuộn.
- **Đơn hàng** (`OrdersAdmin.jsx`, `admin.css`): trong chi tiết đơn, nhóm nút chọn trạng thái (trùng với các nút "Xác nhận đơn / Giao hàng / Hoàn tất") đổi thành thanh tiến trình Mới nhận → Đã xác nhận → Đang giao → Hoàn tất; đơn hủy hiện "Đơn đã hủy.". Các nút chuyển trạng thái giữ nguyên.
- **Chỉnh giao diện** (`HomeAdmin.jsx`, `builder/VisualBuilder.jsx`, `VisualBuilder.css`):
  - Bỏ tiêu đề "Trang chủ" lặp phía trên trình chỉnh; thanh công cụ hiện "Chỉnh sửa giao diện" và "Đang chỉnh: <tên mục>".
  - Công tắc bật/tắt mục trên khung xem trước trùng với con mắt ở danh sách: nay chỉ hiện nút "Hiện lại mục này" khi mục đang ẩn.
- **Đánh giá, Nhắc giỏ hàng** (`admin.css`): nút "Lưu cài đặt" về độ rộng bình thường thay vì kéo dài.
- **Phí vận chuyển** (`ShippingAdmin.jsx`): các dòng giải thích cùng cỡ chữ nhỏ màu nhạt; ô ngưỡng miễn phí dùng kiểu ô chuẩn; nút đổi tên "Lưu cài đặt tính ship" và là nút chính.
- **Kiểm tra**:
  - `npx eslint src qa --quiet` và `npm run check` (lint, test, build, dung lượng bundle): đạt.
  - Toàn bộ Playwright (width-390, 1440): 381 đạt, 19 bỏ qua, 2 lỗi — cả 2 là bài `admin-appearance` "email workflows…" còn tìm thanh tab email cũ ("Các mục email marketing", 3 nút). Đã sửa test theo thanh tab mới (5 tab), chạy lại `admin-appearance` + `admin-navigation` ở 390 và 1440: 16/16 đạt.
  - Đã xem ảnh chụp tab Danh sách email và chi tiết đơn (1440): thanh tiến trình trạng thái và nút "⋯" hiển thị đúng. Số liệu trong ảnh là dữ liệu giả của test.
- **Database**: không đổi cấu trúc dữ liệu, không ghi thêm dữ liệu. Chỉ đổi giao diện và chữ hiển thị (kể cả tiêu đề cột trong file Excel xuất ra).

## 04/12/2026 — Nâng cấp Thống kê (Hôm nay/Hôm qua, GMV, dung tích, hoàn tiền), Phân khúc VIP & Visual Builder (toàn trang chủ, đổi thứ tự, bản chụp)

- **Lý do**: Bổ sung trọn vẹn các hạng mục nâng cấp Admin theo chuẩn thương hiệu D2C cao cấp trên nền giao diện Admin gọn mới (`da519af`), giữ nguyên 100% giao diện trang khách mặc định.
- **Thay đổi chính**:
  - **Thống kê & Tổng quan** (`src/lib/analytics.js`, `server/analytics.js`, `src/admin/analytics-metrics.js`, `src/admin/AnalyticsDashboard.jsx`, `src/admin/Dashboard.jsx`, `src/admin/SalesReport.jsx`):
    - Sửa `paidOrderSummary` và truy vấn `untrackedDays` trừ `refundedAmount` đồng nhất với `paidRevenue`.
    - Bổ sung tham số `offset` và mốc **Hôm nay** (ở cả `Tổng quan` và `Thống kê`), **Hôm qua** (ở `Thống kê`) kèm so sánh kỳ liền trước.
    - Bổ sung khối **Doanh thu đặt hàng (GMV)**, **COD / Chờ thanh toán**, **Khách mua lặp lại (`repeatRate`)** và bảng **Theo dung tích / phiên bản (`variants`)** trong `Chi tiết bán hàng` + xuất CSV.
  - **Phân khúc khách hàng VIP & Nhắc tái mua** (`src/admin/OrderCustomers.jsx`, `src/styles/admin.css`): thêm bộ lọc 1 chạm *Tất cả · Mua lặp lại ≥ 2 đơn · Khách VIP · Sắp hết sản phẩm (30–45 ngày)* và nhãn phân khúc trên từng khách hàng.
  - **Cầu nối nhanh Sản phẩm ↔ Chỉnh sửa giao diện** (`src/admin/ProductsAdmin.jsx`, `src/admin/builder/VisualBuilder.jsx`): thêm nút **Chỉnh giao diện trang SP ↗** mở thẳng mục `Chi tiết SP` (`productdetail`) trong Visual Builder.
  - **Visual Builder nâng cao & Đổi thứ tự mục Trang chủ** (`src/lib/page-sections.js`, `src/admin/builder/save-sections.js`, `src/App.jsx`, `src/admin/builder/VisualBuilder.jsx`, `src/admin/builder/VisualBuilder.css`):
    - Thêm chế độ **Xem toàn trang chủ liền mạch** (`Mục đang chọn` | `Toàn trang chủ`) cho phép bấm trực tiếp từng khối để chỉnh sửa.
    - Cho phép **đổi thứ tự các mục thân Trang chủ (`↑ / ↓`)** lưu vào khóa tùy chọn `homeSectionOrder` và áp dụng thật tại `src/App.jsx` (khi chưa cấu hình vẫn giữ nguyên 100% thứ tự hiện tại).
    - Thêm **Bản chụp giao diện (`Bản chụp`)** lưu tối đa 8 bản trong trình duyệt (tự động chụp khi lưu + lưu thủ công + khôi phục 1 chạm vào bản nháp).
- **Kiểm tra đã chạy**: `npm run check` (366 unit tests, ESLint 0 lỗi / 0 cảnh báo, Vite build và kiểm tra giới hạn bundle).
- **Ảnh hưởng database**: Tương thích ngược hoàn toàn; thêm khóa tùy chọn `homeSectionOrder` trên tài liệu `homeContent` khi Admin đổi thứ tự mục Trang chủ.

## 04/12/2026 — Admin gọn hơn: menu trái có biểu tượng, gom nút phụ vào "⋯", màu & font chung, thống kê một định nghĩa

- **Lý do**: Chủ shop gửi danh sách góp ý giao diện Admin (menu trái, Đơn hàng, Sản phẩm, Chỉnh giao diện, Thống kê, Tổng quan) và yêu cầu "làm những phần này"; kèm yêu cầu trước đó "nút nhỏ lại" ở khối mua hàng.
- **Menu trái** (`src/admin/AdminApp.jsx`, `src/styles/admin.css`):
  - Bỏ khung quanh từng nhóm, thêm biểu tượng cho từng mục; mục đang mở tô nền hồng nhạt.
  - Tài khoản thu thành nút nhỏ ở đáy (ảnh đại diện chữ cái + email); bấm mở ra UID, "Xem website", "Đăng xuất".
  - Vào Chỉnh giao diện thì menu tự thu thành thanh biểu tượng (trừ khi người dùng đã bấm mở rộng trước đó).
- **Đơn hàng** (`src/admin/OrdersAdmin.jsx`):
  - Chỉ giữ 1 nút chính "Tải lại"; "Xuất CSV", "Kiểm tra mail 20 đơn gần nhất", "Kết nối Webhook PayOS" vào menu "⋯".
  - Bộ lọc "Mọi email / Mail lỗi / Chưa gửi mail" thành nhóm phân đoạn, mục đang chọn tô hồng nhạt thay cho nền hồng đậm.
  - Tiêu đề cột không xuống dòng; cột đầu đổi thành "Mã đơn".
- **Sản phẩm** (`src/admin/ProductsAdmin.jsx`): nút "Xóa" chuyển vào menu "⋯" của từng dòng ("Xóa sản phẩm…"), vẫn hỏi xác nhận như cũ.
- **Menu "⋯" dùng chung** (`src/admin/MoreMenu.jsx` mới): đóng khi bấm ra ngoài, nhấn Esc hoặc chọn một mục.
- **Chỉnh giao diện** (`src/admin/builder/VisualBuilder.jsx`, `VisualBuilder.css`, `SiteStyleSettings.jsx` mới, `NavbarPanels.jsx`):
  - "Khôi phục mặc định mục này" chuyển vào menu "⋯" cạnh Hoàn tác / Làm lại.
  - Công tắc hồng ở danh sách mục thay bằng biểu tượng con mắt mờ; mục đang ẩn hiện con mắt gạch chéo nền hồng nhạt. Nút "Đang bật/Đang tắt" trên khung xem trước cũng chỉ nổi bật khi mục đang tắt.
  - Nút mới "Màu & font chung" trên thanh công cụ: màu nhấn, màu chữ chính, màu nền trang và 2 font toàn site ở một chỗ, xem trước ngay. Ô "Font chữ toàn site" trong Navbar dùng lại cùng thành phần.
  - Nút đổi thiết bị xem trước (Desktop / Tablet / Mobile) có biểu tượng, gọn dạng phân đoạn.
- **Màu chung trên website** (`src/lib/brand-colors.js` mới, `src/lib/glass-surfaces.js`): khi admin chọn màu thì ghi đè các biến `--rose-deep`, `--rose`, `--store-button-pink`, `--plum`, `--bg`… cho mọi chỗ chưa có màu riêng; để trống thì giữ nguyên bảng màu gốc. Trang thật và bản xem trước dùng cùng hàm.
- **Thống kê** (`src/admin/AnalyticsDashboard.jsx`, `SalesReport.jsx`, `AnalyticsKit.jsx` và `analytics-metrics.js` mới):
  - Một định nghĩa duy nhất cho Doanh thu (đơn đã thanh toán, không tính đơn hủy, trừ hoàn tiền, theo ngày đặt) và Tỷ lệ chuyển đổi (đơn không hủy ÷ khách truy cập); mỗi chỉ số có nút (i) giải thích.
  - 4 thẻ chính: Doanh thu, Đơn hàng, Tỷ lệ chuyển đổi, Giá trị TB/đơn; thêm Khách truy cập, Lượt xem trang. Mỗi thẻ có % thay đổi so với kỳ trước (tỷ lệ dùng "điểm %") và biểu đồ nhỏ theo ngày.
  - % thống nhất dấu phẩy, 1 chữ số thập phân; trục tiền hiện "250k", "1,5tr".
  - Phễu mua hàng: Khách truy cập → Bấm vào sản phẩm → Thêm vào giỏ → Đặt hàng → Đã thanh toán, có % so với bước trước; bảng theo thiết bị để trong mục mở rộng.
  - Biểu đồ "Sản phẩm bán chạy" theo doanh thu. Giữ bảng nguồn khách và mã ưu đãi (gộp vào "Chi tiết bán hàng", bỏ các ô tổng trùng lặp). Bỏ dòng "Top 0 sản phẩm".
  - Trang chỉ gọi API một lần (trước đây 2 lần).
- **Tổng quan** (`src/admin/Dashboard.jsx`): 4 thẻ chỉ số giống trang Thống kê (chọn 7 hoặc 30 ngày), có % so với kỳ trước và biểu đồ nhỏ; bỏ dấu "—". Đơn chờ xác nhận / Đang xử lý / Sản phẩm thành các nút nhỏ, chỉ hiện khi đã có số. Danh sách việc cần xử lý nằm ngay dưới.
- **API thống kê** (`server/analytics.js`): `?sales=1` trả thêm `sales.daily` (doanh thu, đơn, đơn đã thanh toán theo từng ngày, cùng cách tính với tổng); `&compare=1` trả thêm `sales.previous` là tổng của kỳ liền trước cùng số ngày. Chỉ đọc thêm đơn hàng và số truy cập của kỳ trước khi có `compare=1`.
- **Khối mua hàng – nút nhỏ lại** (`src/styles/product-detail.css`, `PurchaseOptionsSettings.jsx`): chiều cao mặc định 2 nút mua từ 52px còn 46px; nút Tư vấn / Facebook / TikTok từ 44px còn 40px. Vẫn chỉnh được trong Admin (40–64px).
- **Kiểm tra**:
  - `npm run check` đạt (364 test, lint, build, bundle). Thêm test màu chung: chỉ ghi đè biến CSS khi admin chọn màu hợp lệ. Thêm test API: doanh thu theo ngày cộng lại bằng tổng, kỳ trước đúng khoảng ngày, không có `compare` thì không trả kỳ trước.
  - Playwright các spec admin/builder (`admin-appearance`, `admin-consistency`, `admin-navigation`, `builder-spacing`, `builder-stability`, `visual-builder-focus`, `translation-admin`, `dashboard-tasks`) ở width-390 và 1440: đạt.
  - Thêm kiểm tra trong `admin-appearance`: menu "⋯" mở/đóng bằng Esc, con mắt ẩn/hiện đổi trạng thái và màu, đổi màu nhấn trong "Màu & font chung" áp ngay vào khung xem trước và đánh dấu "Có thay đổi chưa lưu". Test trang Admin nay chờ mục tải xong mới kiểm tra (trước đây chụp lúc "Đang tải mục quản trị…").
  - Lần chạy đầu phát hiện trang Tổng quan bị tràn ngang ở 390px do bong bóng (i); đã sửa và chạy lại đạt.
  - Đã xem ảnh chụp Tổng quan, Thống kê (390, 1440), Đơn hàng, Chỉnh giao diện và bảng Màu & font chung (1440). Số liệu trong ảnh là dữ liệu giả của test.
  - Toàn bộ Playwright (width-390, 1440): 380 đạt, 19 bỏ qua, 3 lỗi.
    - 2 lỗi ở `qa/editor-simplification.spec.js` (390 và 1440): ô "Font tiêu đề" nay có ở 2 nơi (Navbar và bảng "Màu & font chung"), test chọn trùng. Đã giới hạn test trong bảng "Thiết lập mục" và kiểm tra thêm bảng chung cũng ẩn ô font khi chuyển sang "Tùy chỉnh"; chạy lại đạt.
    - 1 lỗi ở `qa/ui-efficiency.spec.js` (scroll text, 1440): chạy riêng 3 lần đều đạt; chạy cùng `editor-simplification` 3 lần thì lần đầu lỗi, 2 lần sau đạt. Bản trước thay đổi chạy riêng 3 lần và cùng tổ hợp 1 lần đều đạt. Lần sửa này không đụng `ScrollText`; nhiều khả năng test chập chờn khi máy chạy nặng nhưng chưa xác minh chắc chắn.
- **Gộp với bản trên main** (commit `4b43a35` "Thiết kế toàn trang", bảng màu thương hiệu, font tiếng Việt):
  - Giữ cách tổ chức mới của main (nhóm mục, mục "Thiết kế toàn trang", ô font có gợi ý font tiếng Việt). Con mắt ẩn/hiện áp vào danh sách mục đã chia nhóm.
  - Mục "Thiết kế toàn trang" có thêm nhóm "Màu chung toàn site" (cùng 3 ô màu với nút "Màu & font chung"); ô font trong nút "Màu & font chung" cũng hiện gợi ý font tiếng Việt.
  - Bỏ "Khôi phục mặc định mục này" ở mục "Thiết kế toàn trang" vì mục này không có bộ giá trị mặc định riêng.
  - Sau khi gộp: `npm run check` đạt (364 test); toàn bộ Playwright (width-390, 1440): 383 đạt, 19 bỏ qua, 0 lỗi.
- **Database**: Không cần chuyển dữ liệu. `navStyles.surfaces` (tài liệu `settings/home`) có thêm khóa tùy chọn `brandAccent`, `brandInk`, `brandBackground`. Không thêm collection hay chỉ mục mới.

## 04/12/2026 — Nâng cấp giao diện & thao tác Admin / Visual Builder, sửa lỗi cỡ chữ mobile `0px`

- **Lý do**: Chủ shop yêu cầu rà soát và hoàn thiện toàn bộ trải nghiệm quản trị giao diện (font tiếng Việt, bảng màu thương hiệu, phân nhóm mục, Thiết kế toàn trang, chỉnh nền/đệm đồng đều giữa các section, bỏ control cũ bị trùng), đồng thời giữ nguyên giao diện mặc định của trang chủ hiện tại.
- **Thay đổi chính**:
  - **Sửa lỗi cỡ chữ điện thoại `0px`** (`src/components/About.jsx`): chỉ xuất `--mobile-font-size` khi `Number(s.mobileFontSize) > 0`, tránh lỗi thu nhỏ chữ về `0px` khi ô mobile để trống/0.
  - **Font chữ chuẩn tiếng Việt & nạp font động trong Admin** (`src/lib/typography.js`, `src/admin/builder/ui.jsx`, `src/admin/builder/NavbarPanels.jsx`, `src/admin/builder/VisualBuilder.jsx`): thêm `Be Vietnam Pro` và `Plus Jakarta Sans` vào danh sách font toàn site; hiển thị gợi ý font tiếng Việt chuẩn dấu khi chọn font chưa hỗ trợ đầy đủ dấu Việt (`Jost`, `Poppins`, `DM Sans`); tự động nạp Google Fonts trong Visual Builder khi mở và khi đổi font toàn trang.
  - **Bảng màu thương hiệu ORORA trong mọi bộ chọn màu** (`src/admin/controls/fields.jsx`, `src/styles/admin.css`): thêm 8 ô chọn nhanh màu thương hiệu ORORA (Mận đậm, Mận dịu, Hồng nhấn, Hồng phấn, Nền hồng sương, Kem ngà, Trắng sứ, Đen mềm) ngay dưới `ColorField`.
  - **Tổ chức lại sidebar Visual Builder & tách mục `Thiết kế toàn trang`** (`src/lib/page-sections.js`, `src/admin/builder/VisualBuilder.jsx`, `src/admin/builder/VisualBuilder.css`, `src/admin/HomeAdmin.jsx`):
    - Phân nhóm 4 khu vực rõ ràng: *Thiết kế chung*, *Trang chủ* (đúng thứ tự hiển thị thực tế), *Trang sản phẩm*, *Giỏ hàng · Đặt hàng · Chính sách*.
    - Tách mục `Thiết kế toàn trang` (`theme`) lên đầu để chỉnh Font chữ toàn site và Nền/Kính toàn site với khung xem trước `Hero` + `Collection` (vẫn giữ bản dùng chung trong `Navbar` để tương thích luồng cũ).
    - Mở mặc định vào `Hero` thay vì `About`; Việt hóa tiêu đề `"Visual Builder"` → `"Chỉnh sửa giao diện"`.
  - **Dọn control cũ & trùng lặp** (`src/admin/builder/NavbarPanels.jsx`, `src/admin/builder/AboutPanels.jsx`): bỏ mục đệm/lề cũ trùng ở Navbar và nhóm lồng đôi `Menu bên — mobile`; thay các dropdown px cũ ở `AboutPanels` bằng `UnitNumber` và gộp `StatTextSettings` dùng `StyleTypographyBlock`.
  - **Chỉnh màu nền & đệm trên/dưới tùy chọn cho các section còn thiếu** (`src/admin/builder/ui.jsx`, `src/admin/builder/StylePanels.jsx`, `src/components/Extras.jsx`, `src/components/ScrollText.jsx`, `src/components/Footer.jsx`): thêm `SectionSurfaceControls` cho `Features`, `Testimonials` (`reviews`), `ScrollText` (`philosophy`) và `Footer`. Hoàn toàn tùy chọn, không làm thay đổi giao diện trang thật khi chưa cấu hình.
- **Kiểm tra đã chạy**: `npm run check` (362 unit tests bao gồm test mới cho font tiếng Việt và `PAGE_SECTION_GROUPS`, ESLint 0 lỗi/0 cảnh báo, Vite build và kiểm tra giới hạn bundle).
- **Ảnh hưởng database**: Tương thích ngược hoàn toàn; thêm các khóa tùy chọn `background`, `paddingTop`, `paddingBottom` trên `featuresStyles`, `reviewsStyles`, `philosophyStyles`, `footerStyles` khi Admin cấu hình.

## 04/12/2026 — Hoàn tác về bản giao diện trước (`cbd7a29`)

- **Lý do**: Chủ shop yêu cầu quay lại hoàn toàn bản giao diện trước commit `8bf20e0`.
- **Thay đổi chính**: Hoàn tác toàn bộ thay đổi bố cục Trang chủ, phối nền xen kẽ, kiểu chữ, Navbar mobile và Footer Mận Espresso của commit `8bf20e0` về đúng trạng thái `cbd7a29` (`src/App.jsx`, `src/components/Extras.jsx`, `src/components/Footer.jsx`, `src/admin/builder/FooterPanels.jsx`, `src/admin/builder/home-model.js` và các file CSS liên quan).
- **Kiểm tra đã chạy**: `npm run check` (unit tests, ESLint, Vite build, kiểm tra giới hạn bundle).
- **Ảnh hưởng database**: Không ảnh hưởng database.

## 04/12/2026 — Trang sản phẩm: khối mua hàng bố cục "sang – xịn – mịn"

- **Lý do**: Chủ shop gửi bố cục khối mua theo chuẩn các thương hiệu skincare cao cấp: một luồng dọc, không lặp giá, 2 nút song song có chữ, kênh phụ chia 3 cột đều cùng tông trầm.
- **Thay đổi chính** (`src/components/ProductDetail.jsx`, `src/styles/product-detail.css`, `src/styles/product-detail-mobile.css`):
  - Thêm cài đặt bố cục `productDetailStyles.purchaseOptions.layout`. Mặc định là "Sang trọng"; chọn "Cổ điển" để giữ khung kính có tổng giá như trước.
  - **Dòng trên tên sản phẩm**: hiện "02 · CÒN HÀNG" (chữ nhỏ viết hoa, bỏ khung viên thuốc). Khi sắp hết hoặc hết hàng thì hiện "Còn ít" / "Hết hàng" ngay dòng này, thay cho nhãn riêng bên dưới.
  - **Bố cục khối mua**:
    - Có đường kẻ mảnh dưới mô tả.
    - Hàng Số lượng căn hai đầu: nhãn bên trái, cụm − 1 + sát phải.
  - **Hai nút ngay sau số lượng**:
    - "Thêm vào giỏ": viền mảnh, có chữ, không chỉ còn biểu tượng.
    - "Mua ngay": nền đặc. Từ 2 sản phẩm trở lên nút tự gộp tổng tiền, ví dụ "Mua ngay · 900.000 đ".
    - Trên máy tính, khối 2 nút nằm ngay dưới số lượng, không bị đẩy xuống đáy cột.
  - **Kênh phụ**:
    - Tiêu đề mặc định đổi thành "Hỗ trợ tư vấn & đặt qua kênh khác", có đường kẻ hai bên.
    - Tư vấn · Facebook · TikTok chia đều cột, cùng tông chữ trầm; rê chuột mới ánh màu nhấn.
  - Trên điện thoại vẫn giữ thanh Mua ngay kính lỏng ghim cuối màn hình.
  - Gom xử lý "Thêm vào giỏ" / "Mua ngay" thành một hàm dùng chung cho thanh điện thoại và khối máy tính.
- **Admin** (`src/admin/builder/PurchaseOptionsSettings.jsx`), nhóm mới "Bố cục khối mua hàng":
  - Chọn bố cục; công tắc gộp tổng tiền vào nút Mua ngay; công tắc hiện tình trạng hàng.
  - Sửa chữ "Còn hàng / Còn ít / Hết hàng".
  - Chỉnh chiều cao và bo góc 2 nút, màu chữ và màu nhấn của kênh phụ.
  - Ô "Nút Mua ngay (kính lỏng)" đổi tên thành "Nút Mua ngay" vì áp dụng cho cả 2 khối. Tiêu đề kênh phụ hiện gợi ý theo bố cục đang chọn.
- **Kiểm tra**:
  - `npm run check` đạt (362 test, lint, build, bundle).
  - Toàn bộ Playwright (width-390, 1440) sau khi thêm bố cục: 375 đạt, 19 bỏ qua, 4 lỗi. Cả 4 lỗi đều ở `qa/editor-checkout.spec.js`, do test còn kiểm tra khung kính cũ trên máy tính và nhãn tồn kho riêng; đã cập nhật test theo bố cục mới.
  - Thêm 2 test: bố cục "Cổ điển" giữ khung kính và nhãn tồn kho; Admin đổi bố cục, chữ tồn kho và công tắc gộp tổng tiền.
  - Chạy lại `editor-checkout`, `editor-simplification`, `product-detail-mobile`: 0 lỗi.
  - Đã xem ảnh chụp khối mua ở 1440px và 390px.
- **Database**: Không cần chuyển dữ liệu. `productDetailStyles.purchaseOptions` có thêm khóa tùy chọn: `layout`, `ctaShowTotal`, `showStockText`, `stockInLabel`, `stockLowLabel`, `stockOutLabel`, `ctaHeight`, `ctaRadius`, `channelColor`, `channelHoverColor`.

## 03/12/2026 — Bấm vào bản xem trước Cam kết & Chính sách để chỉnh; xuống dòng bằng "\n" ở mọi chữ

- **Lý do**: Chủ shop báo:
  - Phần Cam kết & Chính sách chưa bấm vào bản xem trước để chỉnh được như các mục khác.
  - Yêu cầu mọi chỗ trên web đều tự xuống dòng khi nhập "\n".
- **Thay đổi chính**:
  - **Bấm để chỉnh**:
    - Trong bản xem trước, bấm được vào: dòng nhỏ, tiêu đề, đoạn giới thiệu, tiêu đề từng khung, nội dung mục 1/2/3, ghi chú QR, từng cam kết, khung trang, khung Liên hệ, và khung cam kết cạnh nút mua (`PolicyPage.jsx`, `ProductAssurances.jsx`).
    - Bấm xong, bảng bên phải mở đúng nhóm, cuộn tới, đặt con trỏ vào ô chữ và làm sáng cả bảng kiểu chữ tương ứng (`SharedBuilderPanels.jsx`, `VisualBuilder.jsx`, `VisualBuilder.css`).
    - Trên điện thoại, Admin tự chuyển sang "Chỉnh sửa".
  - **Xuống dòng ở mọi chữ**:
    - `src/lib/line-breaks.js` mới: theo dõi trang thật (`src/main.jsx`) và khung xem trước Admin (`PreviewFrame.jsx`), đổi "\n" gõ tay thành dấu xuống dòng thật.
    - Không đổi chữ trong ô nhập, textarea, code và giao diện Admin.
    - `src/styles/global.css` thêm `white-space: pre-line` (độ ưu tiên 0 qua `:where`) cho các thẻ chữ, nên Enter trong ô nhiều dòng cũng hiện thành dòng mới. Quy tắc riêng như `nowrap` trên nút vẫn được giữ.
- **Kiểm tra**:
  - `npm run check` đạt (362 test, lint, build, bundle).
  - Toàn bộ Playwright (width-390, 1440): 378 đạt, 19 bỏ qua. Một lỗi duy nhất là test mới viết chưa chặt; đã sửa và chạy lại `qa/policy-receipt-copy.spec.js` 2 lần mỗi khổ: 20/20 đạt.
  - Test mới: bấm tiêu đề trong bản xem trước thì ô "Tiêu đề trang" / "Tiêu đề mục 3" được chọn và bảng kiểu chữ sáng lên; "\n" hiện thành 2 dòng, kể cả khi chữ đổi sau đó; textarea giữ nguyên.
- **Database**: Không đổi.

## 03/12/2026 — Cam kết & Chính sách sửa được thật; phiếu đơn chuyển khoản dùng chữ "Liên hệ…"

- **Lý do**: Chủ shop báo:
  - Phần Cam kết & Chính sách sửa không ăn.
  - Khối "Xác nhận đơn nhanh / Xác nhận qua Zalo" và câu "ORORA sẽ liên hệ xác nhận đơn…" chỉ đúng với đơn COD. Đơn chuyển khoản cần chữ dạng "Liên hệ…".
- **Nguyên nhân**: `policyDescription` (`src/lib/shipping.js`) luôn thay nội dung cam kết có tên FREESHIP, hoặc loại Giao hàng có chữ "miễn phí", bằng câu tự sinh từ Cài đặt phí giao hàng. Vì vậy nội dung admin gõ vào không hiện. Tiêu đề, chữ và kiểu của trang /chinh-sach thì đang viết cố định trong code.
- **Thay đổi chính**:
  - **Cam kết**:
    - Thêm cờ `autoText` cho từng cam kết. Công tắc "Tự lấy nội dung theo Cài đặt phí giao hàng" chỉ hiện với cam kết loại Giao hàng hoặc đang tự lấy.
    - Khi tắt công tắc, nội dung tự viết được dùng đúng như nhập. Cam kết cũ chưa có cờ vẫn chạy như trước.
    - Cam kết tự lấy theo phí giao hàng vẫn hiện dù ô nội dung trống.
  - **Trang /chinh-sach** (`src/lib/policy-page.js` mới, `PolicyPage.jsx`):
    - Sửa được dòng nhỏ trên tiêu đề, tiêu đề trang, đoạn giới thiệu, tiêu đề khung Cam kết, tiêu đề mục 1/2/3, ghi chú mã QR và tiêu đề Liên hệ. Dòng nhỏ, đoạn giới thiệu và ghi chú QR để trống thì ẩn.
    - Có 5 bảng kiểu chữ: dòng nhỏ, tiêu đề, giới thiệu, tiêu đề khung, nội dung. Mỗi bảng có font, cỡ máy tính/điện thoại, màu, độ đậm, căn chữ và khoảng cách.
    - Khung chỉnh được nền, viền, nền khung Liên hệ, màu nhấn, bo góc và đệm trong.
    - Câu ưu đãi giao hàng chuyển vào trong khung mục 2; trước đây nằm lẻ giữa các khung.
  - **Khung cam kết cạnh nút mua** (`ProductAssurances.jsx`, `product-detail.css`): chỉnh được nền, viền, màu biểu tượng, bo góc và đệm hai bên.
  - Bảng Admin "Cam kết & Chính sách" chia nhóm (`SharedBuilderPanels.jsx`). Xem trước dùng đúng cấu hình. Dữ liệu lưu trong `policyPageContent` (`copy`, `styles`, `frame`, `assurance`).
  - **Phiếu đã đặt hàng**:
    - `receiptCopyKey`/`receiptText` (`src/lib/checkout-presentation.js`) chọn bộ chữ theo cách thanh toán.
    - Đơn chuyển khoản dùng bộ chữ riêng (`…Transfer`): "Liên hệ ORORA", "Cần hỗ trợ về đơn hoặc chuyển khoản? Nhắn ORORA qua Zalo", "Liên hệ qua Zalo/Facebook", Bước tiếp theo "Sau khi nhận được chuyển khoản, ORORA sẽ tự xác nhận đơn…", và lời nhắn riêng.
    - Đơn COD giữ chữ "Xác nhận…" như cũ.
    - Admin (`FormBuilderPanels.jsx`, `CheckoutSettings.jsx`) có ô riêng cho đơn COD và đơn chuyển khoản. Xem trước có nút chuyển "Đơn chuyển khoản / Đơn COD". Khối thông tin chuyển khoản chỉ hiện khi xem đơn chuyển khoản.
  - **Máy chủ** (`server/orders.js`): đơn chuyển khoản đã biết phí giao hàng trả lời nhắn "Vui lòng chuyển khoản theo thông tin bên dưới, ORORA sẽ tự xác nhận khi nhận được tiền." Đơn COD và đơn chưa biết phí giao hàng giữ nguyên.
- **Kiểm tra**:
  - `npm run check` đạt (362 test, lint, build, bundle).
  - Playwright (width-390, 1440), 10 file spec gồm spec mới `qa/policy-receipt-copy.spec.js`: 98 đạt, 4 bỏ qua, 0 lỗi.
  - `qa/editor-simplification.spec.js` đổi nhãn ô sang "Nội dung mục 3 · Bảo mật thông tin".
- **Database**: Không cần chuyển dữ liệu. `settings/home.policyPageContent` có thêm khóa tùy chọn. Cam kết có thêm cờ `autoText` khi admin lưu. Cấu hình phiếu đơn có thêm các khóa `…Transfer`.

## 03/12/2026 — Admin: chuyển nốt các ô số còn lại trong Chỉnh sửa giao diện sang kiểu mới

- **Lý do**: Chủ shop yêu cầu chuyển nốt các ô số còn kiểu cũ (nhãn tách riêng hoặc viết nhiều dòng) sang ô số dùng chung.
- **Thay đổi chính**:
  - Thay 31 ô số còn lại bằng `UnitNumber`. Giờ trong `src/admin/builder/` không còn ô `<input type="number">` viết tay nào ngoài `ui.jsx`. Các file đã sửa:
    - `HeroGlassSettings.jsx`: dải thẻ kính điện thoại; vị trí ngang/dọc của thẻ thêm.
    - `InformationTabsSettings.jsx`: ảnh, khoảng cách khối, khung chú thích.
    - `LanguageSwitcherSettings.jsx`, `NavbarPanels.jsx` (menu điện thoại), `NewsletterPanels.jsx`, `PhilosophyPanels.jsx`.
    - `ProductDetailPanels.jsx`, `ProductRelatedPanels.jsx` (dòng đếm ký tự chuyển thành gợi ý dưới ô), `PurchaseOptionsSettings.jsx`.
    - `MobileDetailSettings.jsx`, `FormBuilderPanels.jsx` (`NumberList`), `src/admin/CollectionCarouselSettings.jsx`.
  - `UnitNumber` (`src/admin/builder/ui.jsx`) nhận thêm đơn vị "giây" và "phút".
  - Giới hạn min/max, cách tính giá trị và tên đầy đủ cho trình đọc màn hình giữ nguyên.
- **Ngoài phạm vi**: Các ô số ở trang nhập liệu không thuộc Chỉnh sửa giao diện vẫn giữ nguyên: tồn kho, lọc đơn/khách hàng, cài đặt Chat AI, nhắc giỏ hàng.
- **Kiểm tra**:
  - `npm run check` đạt (362 test, lint, build, bundle).
  - Playwright (width-390, 1440), 24 file spec Admin và liên quan: 169 đạt, 13 bỏ qua, 0 lỗi.
- **Database**: Không đổi.

## 03/12/2026 — Admin: gom ô số về một kiểu, sao chép/dán kiểu chữ, bộ kiểu có sẵn và bộ kiểu tự lưu

- **Lý do**: Chủ shop yêu cầu làm cả 3 đề xuất sau lần làm lại bộ chỉnh chữ:
  - (1) Gom các ô chỉnh riêng còn kiểu cũ.
  - (2) Có nút sao chép kiểu chữ sang phần khác.
  - (3) Có bộ kiểu dựng sẵn.
- **Thay đổi chính**:
  - **(1) Ô số dùng chung `UnitNumber`** (`src/admin/builder/ui.jsx`):
    - Nhãn gọn phía trên, đơn vị (px, ms, %) nằm trong ô.
    - Tên đầy đủ, ví dụ "Bo góc nút (px)", vẫn dùng cho trình đọc màn hình và giữ nguyên cách lưu.
    - Đã thay 40 ô số viết tay trong: `ButtonIconSettings`, `CartSettings`, `CatalogFilterSettings`, `CheckoutSettings`, `DesktopCardSettings`, `FormBuilderPanels`, `HeroPanels`, `MobileCardSettings`, `MobileNavSettings`, `PetalSettings`, `ReviewCardSettings`, `SurfaceSettings`.
    - Ô số xếp 2 cột trong nhóm cài đặt (`src/admin/builder/VisualBuilder.css`).
    - Các ô có nhãn tách riêng (Hero glass, Tab thông tin, Ngôn ngữ…) chưa đổi sang `UnitNumber`, nhưng cùng cỡ nhờ quy tắc chung.
  - **(2) Sao chép / Dán kiểu** ở đầu mọi bảng chữ (`src/admin/builder/typography-tools.js`, `ui.jsx`):
    - Sao chép font, cỡ máy tính/điện thoại, độ đậm, màu, giãn chữ, giãn dòng, in nghiêng, chữ hoa. Không chép căn lề và khoảng cách.
    - Dán được sang phần khác, kể cả sau khi tải lại trang (bộ nhớ tạm của trình duyệt).
  - **(3) Kiểu có sẵn**:
    - 7 bộ kiểu dựng sẵn: Tiêu đề lớn, Tiêu đề vừa, Tiêu đề nhỏ, Đoạn văn, Chú thích, Nhãn nhỏ chữ hoa, Chữ trên nút. Mỗi bộ đã gồm cỡ chữ máy tính và điện thoại.
    - Khi đang dùng "Font chữ toàn site" thì không đổi font. Khi "Tùy chỉnh từng phần" thì tiêu đề lấy font tiêu đề, nội dung lấy font nội dung.
    - **Lưu thành bộ kiểu**: đặt tên và lưu kiểu hiện tại. Tối đa 12 bộ, xem và xóa trong mục "Bộ kiểu của tôi".
    - Lưu vào cấu hình `navStyles.surfaces.typePresets`; lưu ở phần nào cũng đánh dấu Navbar cần lưu (`src/admin/builder/VisualBuilder.jsx`).
  - Sửa lỗi CSS: 3 khai báo `font: … inherit` sai cú pháp bị trình duyệt bỏ qua (nút hộp khoảng cách và ô số trong hộp), nay tách thành từng thuộc tính.
- **Kiểm tra**:
  - `npm run check` đạt (362 test, lint, build, bundle).
  - Playwright (width-390, 1440), 25 file spec Admin và liên quan: 205 đạt, 13 bỏ qua, 0 lỗi.
  - Test mới trong `qa/builder-spacing.spec.js`:
    - Áp "Tiêu đề vừa" (40/28px), xem trước đổi độ đậm.
    - Sao chép kiểu từ Tiêu đề lớn rồi dán sang Mô tả.
    - Lưu "Tiêu đề ORORA" thành bộ kiểu, có trong danh sách chọn.
    - Bấm Lưu tất cả: gửi đúng `heroStyles` và `navStyles.surfaces.typePresets`.
  - Đã chụp ảnh kiểm tra bảng chữ và bảng giỏ hàng.
- **Database**: Không đổi cấu trúc. Thêm khóa tùy chọn `navStyles.surfaces.typePresets` (danh sách `{id, name, style}`, tối đa 12). Trang thật không cần đọc khóa này; kiểu được áp sẽ lưu vào từng phần như trước.

## 03/12/2026 — Làm lại bộ chỉnh chữ, khoảng cách và danh sách mục trong Admin (Chỉnh sửa giao diện)

- **Lý do**: Chủ shop thấy Admin còn khó chỉnh và muốn bố cục như các trang quản trị cao cấp. Khi xem lại thì thấy:
  - Font, cỡ chữ, độ đậm và căn lề bị giấu trong "Nâng cao", có chỗ phải mở tới 3 lớp.
  - Khoảng cách là 8 ô thả xuống, chữ bị cắt thành "Mặc địnł".
  - Cỡ chữ của các nhãn không đều.
  - 4 nút căn lề cùng một biểu tượng.
  - Mỗi mục bên trái đều lặp dòng "Bấm để chỉnh sửa" và chip "Đang hiện".
  - Ô màu chưa đặt vẫn hiện `#000000`.
- **Thay đổi chính** (bộ chỉnh dùng chung nên áp cho mọi phần trong "Chỉnh sửa giao diện"):
  - **Bảng chữ** (`src/admin/builder/ui.jsx` › `TypographyControls`): hiện sẵn, không phải mở thêm, theo thứ tự:
    - Font.
    - Cỡ chữ máy tính và Cỡ chữ điện thoại: ô gõ số trực tiếp có đơn vị px; để trống là mặc định hoặc tự động.
    - Độ đậm, có tên dễ hiểu (400 · Thường, 700 · Đậm…).
    - Màu chữ.
    - Căn chữ: 4 nút có biểu tượng riêng.
    - Chữ hoa / thường và In nghiêng.
    - Phần mở thêm chỉ còn: giãn chữ, giãn dòng (ô gõ số), khoảng cách và chiều rộng tối đa (thanh kéo).
  - **Khoảng cách dạng hộp** (`SpacingControls`), giống Webflow/Figma:
    - Ô ngoài là khoảng cách ngoài (margin), ô trong là đệm trong (padding); gõ số px ngay trên từng cạnh.
    - Mỗi hộp có nút "Đều" (lấy số cạnh trên cho cả 4 cạnh) và nút "Xóa".
  - **Ô số mới** `NumberStepField`: có đơn vị, giới hạn min/max, để trống là mặc định.
  - **Ô màu** (`src/admin/controls/fields.jsx`): khi chưa đặt màu thì ghi "Mặc định (theo giao diện)" và làm mờ ô mẫu, thay vì hiện `#000000`.
  - **Nhóm cài đặt**: bỏ tiền tố "Cơ bản ·"; nhóm nâng cao có nhãn nhỏ "Nâng cao".
  - **Danh sách mục bên trái** (`src/admin/builder/VisualBuilder.jsx`):
    - Bỏ dòng "Bấm để chỉnh sửa"; chỉ ghi chú khi đang chỉnh hoặc đang ẩn.
    - Nút ẩn/hiện thành công tắc gạt. Tên cho trình đọc màn hình vẫn là "Đang hiện" / "Đang ẩn".
  - **Nhịp giao diện bảng chỉnh** (`src/admin/builder/VisualBuilder.css`):
    - Nhãn 12.5px, ô nhập 14px, ô cao 38px, khoảng cách 12px thống nhất.
    - Nút căn chữ dạng nhóm phân đoạn.
- **Kiểm tra**:
  - `npm run check` đạt (362 test, lint, build, bundle).
  - Playwright (width-390, 1440), 22 file spec liên quan Admin: builder-spacing, visual-builder-focus, cart-settings, admin-appearance, admin-confirm, admin-consistency, admin-navigation, builder-stability, editor-simplification, form-builder, glass-surfaces, petals-icons, presentation-polish, editor-checkout, product-information-tabs, review-card-style, ui-efficiency, responsive-cleanup, mobile-polish, popup-motion, translation-admin, hero-stability, chat-liquid.
  - Kết quả: tất cả đạt, trừ 1 lần lỗi của `ui-efficiency` (chữ chạy, không liên quan) khi chạy chung lúc máy nặng; chạy riêng 5 lần đều đạt.
  - Cập nhật test theo nhãn mới: "Cỡ chữ máy tính" thay "Cỡ chữ desktop"; ô khoảng cách là ô số; ghi chú font hiện sẵn.
  - Test mới: gõ cỡ chữ máy tính/điện thoại, căn giữa, "Đều 4 cạnh", "Xóa", xem trước và lưu đúng giá trị.
  - Đã chụp ảnh kiểm tra bảng chỉnh ở 1440px và 390px.
- **Database**: Không đổi. Vẫn lưu đúng các khóa cũ (`fontSize`, `mobileFontSize`, `fontWeight`, `textAlign`, `letterSpacing`, `lineHeight`, `margin*`, `padding*`, `maxWidth`). Giá trị đã lưu trước đây hiển thị lại đúng trong ô mới.

## 03/12/2026 — Nút giỏ hàng trên đầu trang điện thoại; form đặt hàng cuộn mượt hơn trên iPhone

- **Lý do**: Chủ shop báo trang chủ trên điện thoại không có giỏ hàng, và form đặt hàng kéo lên xuống hơi giật.
- **Nguyên nhân giỏ hàng**: Từ 28/11 thanh điều hướng dưới tắt theo mặc định (cấu hình hiện tại không bật `showBottomBar`). Nút giỏ duy nhất trên điện thoại nằm trên thanh đó, còn nút giỏ trên đầu trang bị ẩn ở điện thoại. Đã xác minh trên web thật: không có thanh dưới, nút giỏ bị ẩn.
- **Thay đổi chính**:
  - **Nút giỏ tròn trên đầu trang điện thoại** (`src/components/CartButton.jsx`, `src/styles/shop-cart.css`): có icon và ô số lượng, nằm cạnh nút tìm kiếm, bấm mở giỏ như máy tính. Tự ẩn khi bật thanh điều hướng dưới để không bị 2 nút giỏ. Hiệu ứng bay vào giỏ bay tới nút này.
  - Màn hình hẹp (≤370px): thu nhỏ khoảng cách và các nút đầu trang để logo, tìm kiếm, ngôn ngữ, giỏ, menu nằm vừa một hàng (`src/styles/navbar.css`). Đã đo ở 320/360/390px: không tràn ngang.
  - **Admin** › Form giỏ hàng › nhóm mới **Giỏ hàng trên đầu trang — điện thoại** (`src/admin/builder/CartSettings.jsx`): bật/tắt, kích thước nút, màu nền, màu icon, màu ô số lượng, có xem trước.
  - **Form đặt hàng cuộn mượt hơn**:
    - `src/components/ModalDialog.jsx`: sau khi khung bật lên xong thì bỏ phần biến đổi (transform) còn giữ lại trên khung. Khung cuộn còn transform làm Safari iPhone cuộn nặng và thanh Đặt hàng dính đáy bị rung. Hiệu ứng thu nhỏ khi đóng vẫn giữ.
    - Ánh nhũ nút Đặt hàng chuyển sang chỉ dùng `transform` để chạy trên GPU, không vẽ lại nút khi đang cuộn (`src/styles/product-detail.css`, xem trước trong `src/styles/admin.css`).
- **Giới hạn**: Môi trường kiểm tra chỉ có Chromium, không có Safari/iPhone thật. Trên Chromium giả lập điện thoại chậm (CPU chậm 6 lần), cuộn form đạt 60 khung hình/giây cả trước và sau khi sửa. Vì vậy chưa tái hiện được chỗ giật; hai chỗ sửa trên nhắm vào nguyên nhân thường gặp trên iPhone và cần chủ shop xác nhận lại trên máy thật.
- **Kiểm tra**:
  - `npm run check` đạt (362 test).
  - Playwright (width-390, 1440): navbar-cart, premium-effects, cart, cart-toggle, cart-settings, cart-restore, editor-checkout, checkout-policy, order-receipt, unpaid-leave, shopping, product-detail-mobile, admin-consistency, petals-icons, presentation-polish, button-press, form-builder. Tổng 152 đạt, 6 bỏ qua.
  - Test mới: nút giỏ tròn hiện trên điện thoại và mở được giỏ, ẩn khi có thanh dưới (`qa/navbar-cart.spec.js`); chỉnh nút giỏ điện thoại trong Admin (`qa/cart-settings.spec.js`); khung bật lên không còn transform sau khi mở và vẫn đóng có hiệu ứng (`qa/premium-effects.spec.js`).
- **Database**: Không đổi cấu trúc. Thêm khóa tùy chọn trong `navStyles.cart.navbarButton`: `mobile`, `mobileSize`, `mobileBackground`, `mobileColor`, `badgeColor`. Chưa lưu thì nút vẫn hiện với mặc định.

## 03/12/2026 — 6 hiệu ứng cao cấp: ảnh chuyển mượt, thẻ nghiêng + vệt sáng, bay vào giỏ, thanh miễn phí giao hàng, gói quà, ánh nhũ nút Đặt hàng

- **Lý do**: Chủ shop chọn làm các gợi ý 1, 2, 3, 4, 5, 7 để trang có cảm giác cao cấp hơn. Màu nút giữ nguyên.
- **Thay đổi chính**:
  - **(1) Ảnh sản phẩm chuyển mượt sang trang chi tiết** (`src/lib/product-navigation.js`, `src/components/ProductCard.jsx`, `src/styles/product-detail.css`): dùng View Transition của trình duyệt. Trình duyệt chưa hỗ trợ thì mở trang như cũ.
  - **(2) Thẻ sản phẩm nghiêng theo chuột + vệt sáng** (`src/components/ProductCard.jsx`, `src/styles/product.css`). Trên điện thoại không dùng cảm biến nghiêng; thay vào đó vệt sáng chạy qua một lần khi thẻ hiện ra.
  - **(3) Bay vào giỏ** (`src/components/ShopCart.jsx`, `src/lib/burst.js`, `src/styles/global.css`): đường bay cong hơn, icon giỏ nảy, có lấp lánh nhỏ.
  - **(4) Thanh tiến độ miễn phí giao hàng trong giỏ** (`src/components/FreeShipProgress.jsx`, `src/lib/cart-copy.js`, `src/styles/shop-cart.css`): khi đạt mức miễn phí thì bung cánh hoa một lần.
  - **(5) Gói quà & thiệp lời nhắn khi đặt hàng** (`src/components/OrderFormFields.jsx`, `src/components/OrderForm.jsx`, `src/lib/checkout-presentation.js`, `server/orders.js`, `src/admin/OrdersAdmin.jsx`): khách tích "Gói quà giúp tôi" và ghi lời nhắn (tối đa 200 ký tự, máy chủ kiểm tra lại). Admin đơn hàng hiện "🎁 Khách muốn gói quà" và lời nhắn. Không tính phí.
  - **(7) Ánh nhũ chạy qua nút Đặt hàng / Mua trên website / nút dính trang sản phẩm** (`src/styles/product-detail.css`).
  - **Admin** (có xem trước, lưu cấu hình, trang thật đọc qua `applyGlassSurfaces` / cài đặt giỏ / `purchaseOptions`):
    - Trang chủ › Navbar › "Hiệu ứng, cánh hoa và icon nút" › nhóm **Hiệu ứng cao cấp**: bật/tắt vệt sáng, chuyển ảnh, ánh nhũ; chỉnh độ nghiêng, độ sáng, chu kỳ và độ mạnh ánh nhũ (`src/admin/builder/SurfaceSettings.jsx`, `src/lib/glass-surfaces.js`).
    - Form giỏ hàng: thời gian bay, bật lấp lánh; nhóm **Thanh miễn phí giao hàng trong giỏ** với bật/tắt, chữ, màu thanh (`src/admin/builder/CartSettings.jsx`).
    - Form đặt hàng › Phương thức thanh toán & Ghi chú › **Gói quà & thiệp lời nhắn**: bật/tắt và sửa chữ (`src/admin/builder/FormBuilderPanels.jsx`).
  - Tất cả hiệu ứng tắt khi người dùng bật giảm chuyển động.
  - **Sửa lỗi có sẵn**: thanh dính cuối form đặt hàng che ô đang được cuộn tới. Thêm `scroll-padding-bottom` (`src/styles/checkout.css`).
  - **QA**: thêm `qa/premium-effects.spec.js`; sửa locator đánh giá trong `qa/editor-checkout.spec.js` (lỗi có sẵn từ thay đổi xem trước đánh giá); thêm test gói quà trong `tests/order-flow-and-stock.test.js`.
- **Kiểm tra**:
  - `npm run check` đạt; `npm test` 362 đạt.
  - Playwright (width-390, 1440) đạt 156 test liên quan, gồm premium-effects 12/12.
  - Đã chụp ảnh và GIF xem trước gửi chủ shop duyệt.
- **Database**: Không đổi cấu trúc. Đơn hàng có thể có thêm trường tùy chọn `gift` (`wrap`, `message`). Thêm khóa cấu hình tùy chọn:
  - `navStyles.surfaces`: `sheen`, `viewTransition`, `ctaShimmer`, `tiltStrength`, `sheenStrength`, `shimmerInterval`, `shimmerStrength`.
  - `navStyles.cart`: `flyDuration`, `flySparkle`, `freeShipBar`, `freeShipCelebrate`, `freeShipBarColor`, `freeShipTrackColor`, `copy.freeShipRemaining`, `copy.freeShipReached`.
  - `purchaseOptions`: `giftEnabled` và các chữ `gift*` trong `formLabels`.

## 03/12/2026 — Hoàn tác màu nút Hồng sữa + kính trong, quay lại nút cũ

- **Lý do**: Chủ shop xem trên web thật thấy nút Hồng sữa + kính trong không đẹp và yêu cầu trả lại bản cũ.
- **Thay đổi chính**: Hoàn tác toàn bộ commit `a527ed7` bằng `git revert`. Nút chính trở lại màu `#b53c77` → `#a13269`, chữ trắng, không có lớp kính lỏng mới.
  - Bỏ nhóm "Màu nút chính (toàn site)" trong Admin.
  - Tên nhóm Admin trở lại "Hiệu ứng, cánh hoa và icon nút".
  - Các file CSS, `Hero.jsx`, `glass-surfaces.js` và test QA trở về như trước commit đó.
  - Mục CHANGELOG của lần đổi màu vẫn giữ để lưu lịch sử.
- **Kiểm tra**: `npm run check` đạt trước khi deploy.
- **Database**: Không đổi. Nếu đã lỡ lưu các khóa `buttonColor`, `buttonTextColor`, `buttonGlass`, `buttonGlassBlur` trong `navStyles.surfaces` thì trang không còn đọc các khóa này nữa.

## 03/12/2026 — Nút chính toàn site: Hồng sữa, chữ mận, kính lỏng trong; chỉnh được trong Admin

- **Lý do**: Chủ shop muốn nút hồng nhẹ hơn. Sau khi xem bảng gợi ý màu và mẫu kính lỏng, chủ shop chọn **màu số 10 (Hồng sữa `#f3bfd4`) + kính trong**.
- **Thay đổi chính**:
  - **Màu mặc định** (`src/styles/global.css`): nút chính dùng nền Hồng sữa `#f3bfd4`, độ trong 40%, chữ mận `#3a1526`. Biến mới: `--store-button-solid`, `--store-button-text`, `--store-button-glass-blur`.
  - **Hiệu ứng kính lỏng** (`src/styles/global.css`): khi bật kính (`html[data-button-glass]`), các nút chính có viền sáng, vệt bóng, bóng đổ cùng màu và làm mờ phía sau.
    - Áp dụng cho: Đặt hàng, Mua trên website, Mua ngay, nút ở đầu trang dạng nút đặc, Thanh toán/nút chính giỏ hàng, Liên hệ tư vấn, gửi đánh giá, Tiếp tục thanh toán, đóng biên nhận, nút dính trang sản phẩm, đăng ký nhận tin, tra cứu đơn, nút lọc đang chọn.
    - Nút dạng chữ ở đầu trang không bị áp.
  - **Chữ trên nền nút** (13 file trong `src/styles/`): 27 chỗ chữ trắng cố định trên nền nút hồng đổi sang `var(--store-button-text, #fff)`. Nút đầu trang dạng đặc (`src/components/Hero.jsx`) và nút xem sản phẩm trên thẻ cũng theo màu chữ này.
  - **Admin** › Trang chủ › Navbar › "Màu nút, hiệu ứng, cánh hoa và icon nút" (`src/admin/builder/SurfaceSettings.jsx`, `src/admin/builder/NavbarPanels.jsx`): nhóm mới **Màu nút chính (toàn site)** có xem trước ngay trên nền ảnh, áp vào cả khung Preview.
    - Màu nền nút, màu chữ trên nút.
    - Kiểu kính: trong / đặc vừa / đặc / không kính.
    - Độ mờ phía sau kính.
  - **Lưu cấu hình** (`src/lib/glass-surfaces.js`): khóa mới trong `navStyles.surfaces` là `buttonColor`, `buttonTextColor`, `buttonGlass`, `buttonGlassBlur`. Trang thật và Preview đọc qua `applyGlassSurfaces`.
  - Khung nhắc chưa thanh toán: mặc định nút Tiếp tục thanh toán theo màu chữ nút chung (`src/styles/checkout.css`, `FormBuilderPanels.jsx`).
- **Lưu ý**: Kính trong trên nền trắng rất nhạt. Nếu muốn nút nổi hơn, chọn "Kính đặc vừa" hoặc "Kính đặc" trong Admin. Chữ mận trên Hồng sữa có độ tương phản trên 10:1, dễ đọc.
- **Kiểm tra**:
  - `npm run check` đạt.
  - Playwright (width-390, 1440) đạt 70/70, 2 bỏ qua: admin-consistency, petals-icons, button-press, presentation-polish, shopping, product-detail-mobile, cart-settings, unpaid-leave, form-builder.
  - Cập nhật 2 kỳ vọng QA: tên nhóm Admin mới; chữ nút đầu trang dạng đặc là `rgb(58, 21, 38)`.
  - Đã chụp ảnh kiểm tra nút thật với CSS mới.
- **Database**: Không đổi cấu trúc. Chỉ thêm khóa tùy chọn trong `navStyles.surfaces`; khi chưa lưu thì dùng mặc định Hồng sữa + kính trong.

## 03/12/2026 — Khung nhắc khi thoát lúc chưa thanh toán: chỉ 2 lựa chọn, thêm chỉnh khung trong Admin

- **Lý do**: Chủ shop muốn khung nhắc chỉ còn 2 lựa chọn "Tiếp tục thanh toán" và "Hủy đơn này", và chỉnh được khung thông báo trong Admin.
- **Thay đổi chính**:
  - Bỏ nút "Tôi đã chuyển khoản" khỏi khung nhắc (`src/components/OrderSuccessView.jsx`), bỏ chữ mặc định `leavePaid` (`src/lib/checkout-presentation.js`) và ô chỉnh chữ tương ứng.
  - **Admin** › Trang chủ › Form đã đặt hàng › "Nhắc khi thoát lúc chưa thanh toán" (`src/admin/builder/FormBuilderPanels.jsx`) có thêm 2 nhóm chỉnh, xem trước ngay. Lưu trong `receiptLeaveFrame`, trang thật đọc qua biến CSS (`src/styles/checkout.css`).
    - **Khung thông báo**: màu nền, màu viền, độ dày viền, bo góc, khoảng đệm, đổ bóng bật/tắt, màu và cỡ chữ tiêu đề, màu dòng báo hạn.
    - **Nút trong khung**: nền/chữ nút Tiếp tục thanh toán; nền/chữ/viền nút Hủy đơn; bo góc nút; chiều cao nút (tối thiểu 44px).
  - Kiểu chữ khung (font, cỡ máy tính/điện thoại, màu, độ đậm, căn chữ) vẫn ở "Kiểu chữ khung nhắc".
- **Kiểm tra**:
  - `npm run check` đạt.
  - Playwright `qa/unpaid-leave.spec.js` và `qa/form-builder.spec.js` (width-390, 1440) 8/8 đạt. Test mới kiểm tra khung chỉ còn 2 nút, Tiếp tục thanh toán giữ đơn, và cấu hình nền khung/bo góc nút được áp dụng.
- **Database**: Không đổi cấu trúc. Thêm khóa tùy chọn `receiptLeaveFrame` trong cấu hình giao diện form đã đặt hàng (cùng chỗ `receiptLeaveStyle`).

## 03/12/2026 — Gọn lại Email: bỏ Thư Đăng Ký/Mẫu Thư/gửi thử, chọn theo loại thư, thêm email người đặt hàng

- **Lý do**: Chủ shop thấy Email Studio chưa hợp lý: tab Thư Đăng Ký, Mẫu Thư và gửi thử trùng với Đơn hàng › Thư tự động; nút chọn mẫu/nạp mẫu thừa; khung xem trước có tùy chọn tra cứu đơn không cần; danh sách email chỉ có người đăng ký, thiếu email người đặt đơn.
- **Thay đổi chính**:
  - **Admin › Email** (`src/admin/NewsletterAdmin.jsx`, `src/admin/AdminApp.jsx`): chỉ còn 3 mục **Danh sách email**, **Gửi thư**, **Đã gửi**.
    - Danh sách email có 2 nguồn: *Đăng ký nhận tin* (như cũ) và *Người đặt hàng*. Nguồn Người đặt hàng gộp theo email từ đơn: tên khách, số đơn (số đã hủy), đơn gần nhất và trạng thái nhận tin. Có tìm kiếm, tải lại và tải thêm đơn cũ hơn.
    - Gửi thư có ô **Loại thư**: Thư tự viết hoặc một mẫu gửi riêng đã lưu (không chứa biến đơn hàng). Chọn là mở nội dung để sửa trực tiếp.
    - Bỏ cửa sổ chọn mẫu. Nút trong xem trước lịch sử đổi thành "Dùng nội dung này".
  - **Đơn hàng › Thư tự động** (`src/admin/OrderEmails.jsx`): thêm loại **Chào mừng đăng ký**, lưu qua `saveWelcome` như trước. Bấm loại nào thì sửa luôn loại đó.
    - Gửi email riêng trong chi tiết đơn có ô **Loại thư** (đã nhận đơn, đang giao, cảm ơn, hủy, hoàn tiền…). Ô này nạp nội dung đã lưu của loại đó; có thêm "Nội dung đang soạn" khi chép từ thư cũ.
  - **Trình soạn thư** (`src/admin/MailWriter.jsx`):
    - Bỏ nút "Chọn mẫu từ Mẫu Thư", "Nạp mẫu chuẩn ORORA", "Mẫu: …" và "Hoàn tác nạp mẫu".
    - Bỏ phần "Gửi thử tới email của bạn".
    - Bỏ ô "Tra cứu đơn trong bản xem trước". Khung xem trước theo cấu hình cửa hàng.
    - Các chỉnh khung, màu, chữ và xem trước giữ nguyên.
  - **Đã xóa**: `src/admin/MailTemplateLibrary.jsx` và `src/admin/MailTemplatePicker.jsx` (không còn dùng). Đã xóa 2 kiểm tra QA tương ứng trong `qa/admin-confirm.spec.js`.
  - **API** (`server/newsletter-admin.js`): `GET /api/newsletter?buyers=1[&cursor=<id đơn>]` chỉ dành cho Admin. Mỗi trang đọc 300 đơn mới nhất và gộp theo email (chữ thường). Kèm trạng thái trong `newsletterSubscribers` nếu có.
  - **Tài liệu**: `docs/EMAIL-SETUP.md` cập nhật mô tả màn Email và Thư tự động.
- **Lưu ý**: Thư quảng cáo (Gửi thư) vẫn chỉ gửi tới email đang nhận tin. Người đặt hàng chưa đồng ý nhận tin chỉ hiển thị trong danh sách. Thư về đơn hàng gửi trong chi tiết đơn.
- **Kiểm tra**:
  - `npm run check` đạt (unit + lint + build + bundle).
  - Thêm unit test cho danh sách người đặt hàng: gộp email hoa/thường, đếm đơn hủy, bỏ đơn không email, trạng thái nhận tin.
  - Playwright `qa/admin-confirm.spec.js` (width-390, 1440) 12/12 đạt, gồm kiểm tra mới: sửa thư Chào mừng trong Thư tự động, lưu `saveWelcome`, không còn nút chọn/nạp mẫu, gửi thử, tra cứu đơn.
  - `qa/admin-appearance.spec.js` (email workflows, 390/1440) đạt với 3 mục Email.
  - Chưa chạy toàn bộ bộ Playwright theo yêu cầu chạy một phần.
- **Database**: Không đổi cấu trúc. API mới chỉ đọc `orders` và `newsletterSubscribers`. Mẫu thư cũ trong `newsletterTemplates` được giữ nguyên.

## 03/12/2026 — Nhắc khi thoát màn hình thanh toán, hủy/tự hủy đơn chưa thanh toán (hoàn kho), lịch chạy tin cậy hơn

- **Lý do**:
  - Khách đặt đơn chuyển khoản rồi thoát màn hình thanh toán thì đơn vẫn giữ hàng mãi; chủ shop muốn nhắc khách và cho hủy đơn, hoàn kho.
  - Email nhắc thanh toán "sau 5 phút" thực tế trễ nhiều giờ: lịch GitHub Actions cài 5 phút/lần nhưng GitHub chỉ chạy vài lần/ngày (đã kiểm tra lịch sử chạy). Chủ shop chọn cách 3: website tự chạy việc đến hạn khi có khách vào + dịch vụ hẹn giờ ngoài.
- **Thay đổi chính**:
  - **Màn hình thanh toán** (`src/components/OrderSuccessView.jsx`, `src/components/OrderForm.jsx`, `src/styles/checkout.css`):
    - Khi khách bấm Đóng/×/Esc lúc đơn chuyển khoản chưa thanh toán, hiện khung **"Đơn chưa thanh toán"** với 3 lựa chọn: Tiếp tục thanh toán, Tôi đã chuyển khoản (đóng, giữ đơn), Hủy đơn này (hủy và trả hàng về kho ngay).
    - Đóng tab hoặc tải lại trang thì trình duyệt hỏi xác nhận.
    - Đơn PayOS hiện dòng "Đơn sẽ tự hủy nếu chưa thanh toán sau N phút".
  - **Admin** (`src/admin/builder/FormBuilderPanels.jsx`, `element-options.js`, `src/lib/checkout-presentation.js`): Trang chủ › Form đã đặt hàng › "Nhắc khi thoát lúc chưa thanh toán" có xem trước.
    - Chỉnh chữ và kiểu chữ của khung nhắc.
    - Bật/tắt tự hủy, số phút (15–1440, mặc định 60), dòng báo hạn.
  - **Máy chủ** (`server/orders.js`, `server/payos.js`):
    - Hành động công khai `cancelUnpaidOrder` (theo mã phiên đơn, trong 24 giờ, giới hạn tần suất).
    - Đơn PayOS luôn hỏi PayOS trước khi hủy: đã có tiền thì giữ đơn; PayOS không trả lời thì không hủy. Hủy link PayOS trước rồi mới hủy đơn, nên khách không thể trả tiền cho đơn đã hủy.
    - Hủy đơn đi qua luồng chuyển trạng thái chung: trả hàng giữ chỗ, hoàn lượt mã ưu đãi, ghi nhật ký đơn ("Khách hủy…" / "Tự hủy vì quá hạn…").
    - **Tự hủy quá hạn** chỉ áp dụng đơn PayOS tạo từ bây giờ (cờ `unpaidAutoCancel`). Đơn cũ và đơn VietQR tĩnh không tự hủy. Khách nhận email "Đơn đã hủy" (mẫu ở Email › Thư tự động).
  - **Lịch chạy**:
    - `server/orders.js`: lượt chạy chung `runDueJobs` (Zalo, nhắc thanh toán, tự hủy quá hạn, nhắc giỏ hàng, mời đánh giá mỗi giờ), khóa Firestore `jobLocks/due` tối đa 1 lượt/phút.
    - Gọi qua `GET /api/orders?dispatchDue=1` (cần CRON_SECRET, cho GitHub/cron-job.org) hoặc `?tick=1` (website gọi khi có lượt truy cập, mỗi tab tối đa 2 phút/lần, `src/components/SiteAnalytics.jsx`).
    - Thêm `?dispatchUnpaidCancel=1`.
    - `.github/workflows/campaigns.yml` gọi `dispatchDue` thay cho các bước riêng lẻ.
  - **Test**:
    - `tests/unpaid-cancel.test.js` (mới): khách hủy, PayOS báo đã trả, PayOS lỗi, tự hủy đúng hạn và có email, tắt tự hủy, không đụng đơn cũ, khóa 1 phút, bảo vệ CRON_SECRET.
    - `qa/unpaid-leave.spec.js` (mới): khung nhắc, tiếp tục, hủy, đã chuyển khoản, PayOS đã nhận tiền.
- **Kiểm tra đã chạy**:
  - `npm run check` đạt (359 unit test, lint, build).
  - Playwright: unpaid-leave, form-builder, order-receipt, bank-qr, shopping, admin-appearance đều đạt.
  - Chưa chạy toàn bộ bộ test trình duyệt (CI chạy đủ).
  - Chưa thử hủy trên PayOS thật; API hỏi/hủy theo tài liệu PayOS v2 và lỗi thì không hủy.
- **Ảnh hưởng database**:
  - Đơn mới chuyển khoản PayOS có thêm `unpaidAutoCancel: true`; đơn bị hủy có `cancelReason` và `payos.linkCancelledAt`.
  - Thêm tài liệu `jobLocks/due` (chỉ máy chủ ghi).
  - `settings/home.productDetailStyles.purchaseOptions` có thể có `unpaidAutoCancel`, `unpaidCancelMinutes`, `leave*`, `receiptAutoCancelNote`, `receiptLeaveStyle`.
- **Sửa ngay sau deploy**: `?tick=1` trên web thật trả 503 vì `getDb()` ở máy chủ trả thẳng đối tượng (không phải Promise). Đã bọc `Promise.resolve()`, thêm test `tests/unpaid-cancel.test.js` cho kiểu `getDb` đồng bộ; nếu `waitUntil` lỗi thì chạy trực tiếp.
- **Việc chủ shop cần làm (dịch vụ hẹn giờ ngoài)**: tạo tác vụ trên cron-job.org gọi `https://ororavn.com/api/orders?dispatchDue=1` mỗi 5 phút, kèm header `Authorization: Bearer <CRON_SECRET>`.

## 03/12/2026 — Sửa 8 điểm sau khi rà soát giao diện, admin

- **Lý do**: Rà soát (code review) các tính năng hoàn tiền, đánh giá, nhắc giỏ hàng, báo cáo doanh thu tìm ra 8 điểm cần sửa.
- **Thay đổi chính**:
  - **Hoàn tiền**:
    - `src/admin/OrdersAdmin.jsx`: khung Hoàn tiền gắn theo từng đơn (`key`), chuyển đơn khác thì form đóng, không mang số tiền của đơn trước.
    - `src/admin/RefundPanel.jsx`: chỉ nhận số nguyên đồng (vd. 500000 hoặc 500.000); nhập "500.000,5" báo lỗi thay vì hiểu thành 5.000.005đ. Đơn đã thanh toán nhưng chưa có tổng tiền hiện dòng giải thích thay vì ẩn khung.
  - **Đánh giá**:
    - `src/admin/ReviewsAdmin.jsx`, `src/styles/admin.css`, `src/styles/review-page.css`: xóa trống một ô chữ rồi lưu thì trở về chữ mặc định (xóa hẳn giá trị đã lưu). Thêm khung **Xem trước** trang gửi đánh giá, cập nhật ngay khi gõ (2 cột trên máy tính, khung xem trước đi theo khi cuộn).
    - `src/lib/review-copy.js`, `src/components/ReviewPage.jsx`: toàn bộ chữ trên trang `/danh-gia` chỉnh được trong admin (nhãn 1–5 sao, gợi ý chọn sao, ghi chú chờ duyệt/đã duyệt, các câu báo lỗi, link, chữ nút khi đang gửi).
    - `src/components/ReviewPage.jsx`: không tải lại đơn khi nội dung admin cập nhật, nên không xóa phần khách đang viết.
    - `src/components/ProductReviews.jsx`, `src/components/ProductDetail.jsx`, `src/admin/builder/registry.js`: các nhãn "✓ Đã mua hàng", chữ cạnh số đánh giá, "Phản hồi từ ORORA", "Phân loại:" chỉnh được chữ và kiểu trong Builder (chọn trên bản xem trước). Builder luôn có 1 thẻ "đã mua" mẫu để chỉnh.
  - **Nhắc giỏ hàng**: `src/components/OrderForm.jsx`: đóng form bằng Esc ngay sau khi gõ email vẫn lưu giỏ nháp.
  - **Báo cáo**: `src/admin/SalesReport.jsx`: đổi khoảng ngày thì hiện "đang tổng hợp" thay vì số của khoảng cũ, nên CSV luôn đúng khoảng ngày.
  - **Test**:
    - `qa/refund-panel.spec.js`: từ chối số thập phân, ghi chú đơn chưa có tổng tiền.
    - `qa/review-page.spec.js`: chữ admin áp lên trang; cài đặt đến muộn không xóa nhận xét, không tải lại đơn.
- **Kiểm tra đã chạy**:
  - `npm run check` đạt (354 unit test, lint, build).
  - Playwright: refund-panel, review-page, admin-appearance, checkout-policy, cart-restore: 84/84 đạt.
  - Chụp màn hình khung xem trước ở Admin › Đánh giá và kiểm tra lưu ô trống tạo `deleteField`.
  - Chưa chạy lại toàn bộ bộ test trình duyệt (theo yêu cầu); CI sẽ chạy đủ.
- **Ảnh hưởng database**: `settings/home.reviewPageText` có thể có thêm khóa mới; ô để trống bị xóa khỏi tài liệu. `productDetailStyles` có thể có thêm `reviewVerifiedBadge`, `reviewSummary`, `reviewReply`, `reviewVariant`.

## 02/12/2026 — Sửa CI kiểm tra trình duyệt

- **Lý do**: CI job `browser` đỏ vì 4 bài test cũ chưa cập nhật theo các thay đổi giao diện có chủ đích.
- **Thay đổi chính** (chỉ trong test, không đổi code website):
  - `qa/bank-qr.spec.js`: chỉ cấm ảnh QR tải từ vietqr.io; danh sách ứng dụng ngân hàng được giả lập.
  - `qa/carousel-resilience.spec.js`: tắt thêm nút giỏ hàng cố định khi kiểm tra chế độ nút trượt theo thẻ.
  - `qa/product-detail-mobile.spec.js`: bật khối cam kết (nay mặc định tắt, bật trong admin).
  - `qa/shopping.spec.js`: cập nhật câu báo lỗi địa chỉ đã rút gọn; mở "Thay đổi" trước khi chọn dung tích (bộ chọn nay gọn mặc định); không tính yêu cầu lưu giỏ nháp khi đếm số lần gửi đơn.
  - `qa/cart-settings.spec.js`, `qa/form-builder.spec.js`: bấm vào nhãn/nút thật thay vì ô radio ẩn 1px hoặc khung bọc, tránh lỗi "không ổn định" ở khổ 390/768.
  - **Sửa lỗi thật** `src/components/OrderFormFields.jsx`, `src/styles/checkout.css`: dòng "ORORA có thể gửi 1 email nhắc giỏ hàng" nằm trong nhãn ô Email làm tên ô bị kéo dài (trình đọc màn hình đọc cả câu). Đưa ra ngoài nhãn, nối bằng `aria-describedby`.
- **Kiểm tra đã chạy**: `npm run check` đạt; toàn bộ `npm run test:ui` (Chromium, 4 khổ màn hình): 697 đạt, 0 lỗi, 35 bỏ qua theo thiết kế. Bước WebKit iOS chỉ kiểm được trên CI (máy làm việc không có WebKit).
- **Ảnh hưởng database**: Không.

## 02/12/2026 — Báo cáo doanh thu theo sản phẩm, mã ưu đãi, nguồn khách và tỷ lệ chuyển đổi

- **Lý do**: Admin › Thống kê mới có doanh thu, lượt xem theo ngày và phễu theo thiết bị. Chưa biết sản phẩm, mã ưu đãi hay kênh nào mang doanh thu, cũng chưa có tỷ lệ chuyển đổi từ lượt xem sang đơn.
- **Thay đổi chính**:
  - `src/lib/traffic-source.js` (mới), `src/components/SiteAnalytics.jsx`, `src/components/OrderForm.jsx`, `server/orders.js`:
    - Ghi nguồn khách của phiên theo thứ tự: tham số UTM, rồi mã click quảng cáo `fbclid`/`gclid`/`ttclid`, rồi trang giới thiệu (Facebook, Instagram, TikTok, Zalo, YouTube, Google, Bing, Cốc Cốc, Shopee, trang khác), không có thì `direct`.
    - Gửi kèm khi đặt đơn. Máy chủ làm sạch và lưu `order.source {name, medium, campaign}`; không ảnh hưởng tính tiền hay chống gửi trùng.
  - `server/analytics.js`:
    - `GET /api/analytics?days=N&sales=1` (admin) quét đơn trong khoảng ngày và trả `sales`:
      - **Tổng**: số đơn (không tính hủy), đơn đã thanh toán, doanh thu thực nhận (đã thanh toán, chưa hủy, trừ hoàn tiền), giá trị TB/đơn, tỷ lệ chuyển đổi = đơn / khách truy cập.
      - **Theo sản phẩm**: lượt xem, số đơn, số lượng, tỷ lệ chuyển đổi = đơn / lượt xem, doanh thu thực nhận chia theo tỷ lệ giá trị dòng.
      - **Theo nguồn khách**: số đơn, đơn đã thanh toán, doanh thu, tỷ trọng, chiến dịch.
      - **Theo mã ưu đãi**: số đơn, đơn đã thanh toán, tổng giảm, doanh thu.
    - Hàm `salesReport` dùng được độc lập để test.
  - `src/admin/SalesReport.jsx` (mới), `src/admin/AnalyticsDashboard.jsx`, `src/styles/admin.css`: Khối **Báo cáo bán hàng** trong Thống kê theo khoảng ngày đang chọn: 5 chỉ số, 3 bảng, nút **Xuất CSV báo cáo** (chống chèn công thức). Đơn trước khi có tính năng hiện "Chưa ghi nhận".
  - Test:
    - `tests/sales-report.test.js` (mới): doanh thu thực nhận khi có hoàn tiền và đơn hủy, chia theo sản phẩm, mã ưu đãi, nguồn, chuyển đổi, nhận diện nguồn.
    - `qa/admin-appearance.spec.js`: dữ liệu mẫu báo cáo.
- **Kiểm tra đã chạy**: `npm run check` đạt; Playwright `admin-appearance` 4/4; chụp khối báo cáo ở 1440px và 390px.
- **Ảnh hưởng database**: Đơn mới có thêm trường `source`. Báo cáo đọc thêm các đơn trong khoảng ngày khi mở Thống kê (tối đa 10.000 đơn; quá thì báo chọn khoảng ngắn hơn). Không cần index mới (dùng `createdAt` như báo cáo cũ).

## 02/12/2026 — Email nhắc giỏ hàng bỏ dở

- **Lý do**: Chủ website yêu cầu nhắc khách đã bắt đầu đặt hàng nhưng chưa hoàn tất.
- **Thay đổi chính**:
  - `server/cart-reminders.js` (mới), `server/orders.js`:
    - Thao tác công khai `saveCheckoutDraft` lưu nháp (email, tên, sản phẩm) vào `checkoutDrafts/{requestId của form}`: có giới hạn tần suất, bỏ qua khi đơn đã tạo hoặc đã nhắc, có `expiresAt` 14 ngày.
    - Khi tạo đơn cùng phiên, nháp được đánh dấu `convertedAt`.
    - Lịch `?dispatchCartReminders=1` gửi 1 email cho nháp chưa đặt sau N giờ (mặc định 2), chỉ xét nháp trong 48 giờ.
    - Bỏ qua (và đánh dấu) khi khách đã đặt bằng phiên khác cùng email, hoặc email đã hủy nhận tin.
    - API Admin `?cartReminderStats=1` (30 ngày: số đã gửi, số khách quay lại đặt).
  - `server/order-mail.js`, `src/lib/mail-presets.js`, `src/lib/template-kinds.js`, `src/lib/mail-html.js`, `src/lib/mail-design.js`, `src/admin/MailDesignFields.jsx`, `src/admin/mail-order-preview.js`:
    - Mẫu thư **Nhắc hoàn tất đơn hàng** (`builtin-cart-reminder`) trong tab Thư tự động, có bảng "Sản phẩm trong giỏ" và nút "Hoàn tất đơn hàng".
    - Token `{{cartUrl}}` là link khôi phục giỏ.
    - Công tắc mới *Hiển thị các dòng tạm tính, phí giao, tổng tiền* (`showOrderTotals`); thư nhắc tắt mặc định vì chưa biết phí giao.
    - Chân thư không còn "kèm mã đơn ." khi chưa có mã đơn.
  - `src/components/OrderForm.jsx`, `src/components/OrderFormFields.jsx`, `src/lib/checkout-presentation.js`, `src/admin/builder/FormBuilderPanels.jsx`, `src/lib/i18n.js`, `src/styles/checkout.css`:
    - Form đặt hàng lưu nháp khi khách rời ô Email hoặc đóng form. Gửi lại chỉ khi email, tên hoặc sản phẩm đổi.
    - Dòng thông báo nhỏ dưới ô Email (chỉnh trong Trang chủ › Form đặt hàng, có EN/JP), chỉ hiện khi đang bật nhắc giỏ hàng.
  - `src/lib/cart-copy.js`, `src/components/ShopCart.jsx`: Mở link `?cart=id~dung tích~số lượng,...` từ email thì gộp vào giỏ hiện có, mở giỏ và xóa tham số khỏi địa chỉ để tải lại không cộng lặp.
  - `src/admin/CartReminderSettings.jsx` (mới), `src/admin/OrderEmails.jsx`, `src/styles/admin.css`: Trong Email › Thư tự động › Nhắc giỏ hàng có bật/tắt, số giờ chờ (`settings/home.cartReminders`) và số liệu 30 ngày.
  - `.github/workflows/campaigns.yml`: Bước gửi nhắc giỏ hàng mỗi 15 phút.
  - Test:
    - `tests/cart-reminders.test.js` (mới): gửi đúng 1 lần, link khôi phục, không tổng tiền sai, bỏ qua khi đã đặt hoặc đã hủy nhận tin, công tắc tắt, gộp giỏ.
    - `qa/cart-restore.spec.js` (mới): mở link refill giỏ, dòng thông báo, lưu nháp khi rời ô email.
    - `qa/checkout-policy.spec.js`: test mã ưu đãi bỏ qua yêu cầu lưu nháp.
    - Số mẫu mặc định 10 thành 11.
- **Kiểm tra đã chạy**:
  - `npm run check` đạt.
  - Playwright `cart-restore`, `cart`, `checkout-policy` ở 4 khổ màn hình: 44/44 đạt.
  - Dựng email nhắc bằng sản phẩm thật, xem ở 760px và 375px.
- **Ảnh hưởng database**: Collection mới `checkoutDrafts` (chỉ máy chủ). Nên bật TTL Firestore theo trường `expiresAt` để tự dọn. `settings/home.cartReminders` khi admin lưu.

## 02/12/2026 — Đánh giá từ khách đã mua: email mời, trang gửi đánh giá, duyệt trong Admin, hiển thị có điểm trung bình

- **Lý do**: Trang sản phẩm chỉ có đánh giá minh họa và đang tắt. Dòng sao dưới giá còn tính điểm từ đánh giá minh họa. Chủ website yêu cầu luồng đánh giá thật: mời sau khi đơn hoàn tất, admin duyệt rồi mới hiện.
- **Thay đổi chính**:
  - `server/reviews.js` (mới):
    - Link đánh giá ký HMAC theo đơn (`/danh-gia?o=&t=`; khóa `REVIEW_LINK_SECRET`, mặc định dùng muối giới hạn tần suất sẵn có).
    - API công khai `/api/storefront/reviews`: GET trả các sản phẩm trong đơn; POST nhận sao 1–5 và nhận xét ≥10 ký tự cho từng sản phẩm.
    - Chỉ nhận đơn đã hoàn tất; có giới hạn tần suất; đánh giá đã duyệt hoặc từ chối không sửa được.
    - Tên hiển thị rút gọn (vd "Anh N.").
    - Lưu `productReviews/{orderId}__{productId}` trạng thái `pending`.
  - `server/storefront-catalog.js`: Danh mục công khai kèm `verifiedReviews` (20 bài mới nhất đã duyệt, kèm phản hồi của shop) và `reviewSummary` (số lượng, điểm trung bình).
  - `server/orders.js`:
    - Ghi `completedAt` khi đơn chuyển Hoàn tất.
    - Lịch `?dispatchReviewInvites=1` (CRON_SECRET) gửi 1 email mời cho mỗi đơn hoàn tất đủ N ngày (mặc định 5). Chỉ đơn có `completedAt` trong 45 ngày gần đây, nên đơn cũ không bị gửi hàng loạt.
    - API Admin: `?reviews=pending|approved|rejected`, `?reviewPendingCount=1`, `moderateReview` (duyệt, từ chối, ẩn, đưa về chờ, phản hồi).
  - `server/order-mail.js`, `src/lib/mail-presets.js`, `src/lib/template-kinds.js`, `src/lib/mail-html.js`, `src/admin/mail-order-preview.js`:
    - Mẫu thư **Mời đánh giá sản phẩm** (`builtin-review-invite`), có trong tab Thư tự động; token `{{reviewUrl}}`.
    - Nút "Viết đánh giá" dẫn tới link riêng của đơn; bản HTML bỏ dòng link dài, bản chữ thường giữ link.
  - `.github/workflows/campaigns.yml`: Bước gửi thư mời đánh giá chạy mỗi giờ một lần (lịch chung chạy 5 phút/lần) để tiết kiệm lượt đọc Firestore.
  - `src/components/ReviewPage.jsx`, `src/styles/review-page.css`, `src/lib/review-copy.js` (mới), `src/App.jsx`, `src/lib/seo.js`, `vercel.json`: Trang `/danh-gia` (noindex):
    - Chọn sao (có nhãn "Rất hài lòng"…), ô nhận xét, tên hiển thị, kiểm tra lỗi, lời cảm ơn.
    - Chữ chỉnh được trong Admin (`settings/home.reviewPageText`).
  - `src/components/ProductReviews.jsx`, `src/components/ProductDetail.jsx`, `src/styles/product-detail.css`:
    - Đánh giá thật hiện trước, có nhãn "✓ Đã mua hàng", điểm trung bình, số đánh giá, phân loại, "Phản hồi từ ORORA".
    - Dòng sao dưới giá **chỉ dùng đánh giá thật**; trước đây tính cả đánh giá minh họa.
    - Khối đánh giá tự hiện khi có đánh giá thật, kể cả khi đang tắt đánh giá minh họa (lúc đó chỉ hiện đánh giá thật).
  - `src/admin/ReviewsAdmin.jsx` (mới), `src/admin/AdminApp.jsx`, `src/styles/admin.css`:
    - Mục **Khách hàng › Đánh giá**: tab Chờ duyệt / Đang hiển thị / Đã từ chối; Duyệt & hiển thị, Từ chối, Ẩn, Viết phản hồi; badge số chờ duyệt trên menu.
    - Cài đặt bật/tắt email mời và số ngày chờ (`settings/home.reviewInvites`), chữ trên trang đánh giá.
  - Test:
    - `tests/reviews.test.js` (mới): chữ ký link; mời đúng hạn và chỉ 1 lần; bỏ qua đơn cũ; gửi, kiểm tra, duyệt, từ chối; danh mục có điểm; công tắc tắt mời.
    - `qa/review-page.spec.js` (mới).
    - `qa/admin-appearance.spec.js` thêm trang Đánh giá; `qa/admin-navigation.spec.js` 14 mục menu.
    - Số mẫu mặc định 9 thành 10.
- **Kiểm tra đã chạy**:
  - `npm run check` đạt.
  - Playwright `admin-appearance`, `admin-navigation`, `review-page`, `refund-panel`, `checkout-policy` ở 4 khổ màn hình: 72/72 đạt.
  - Dựng trang sản phẩm bằng dữ liệu thật kèm 2 đánh giá mẫu đã duyệt để xem bố cục.
- **Ảnh hưởng database**:
  - Collection mới `productReviews` (chỉ máy chủ đọc/ghi; rules mặc định đã chặn client).
  - Đơn có thêm `completedAt` và `reviewInvite`.
  - `settings/home` có thêm `reviewInvites`, `reviewPageText` khi admin lưu.
  - Các truy vấn dùng index đơn trường, không cần composite index.

## 02/12/2026 — Quy trình hoàn tiền trong Admin

- **Lý do**: Hệ thống đã có trạng thái "Đã hoàn tiền" nhưng chưa có thao tác hoàn tiền, ghi chú, lịch sử và email cho khách. Chủ website yêu cầu bổ sung.
- **Thay đổi chính**:
  - `server/orders.js`: Thêm thao tác admin `refundOrder`:
    - Áp dụng cho đơn đã thanh toán, kể cả đã hủy hoặc đã hoàn tất. Hoàn **một phần hoặc toàn bộ**; không vượt số còn lại; đơn chưa chốt tổng tiền thì từ chối.
    - Lưu `refunds[]` (số tiền, cách hoàn, mã giao dịch, ghi chú, thời điểm, người thao tác) và `refundedAmount`. Hoàn đủ thì `paymentStatus` chuyển `refunded`.
    - Bấm lặp với cùng `requestId` không hoàn hai lần.
    - Doanh thu thống kê theo ngày tự trừ số đã hoàn (`paidContribution` tính tổng trừ `refundedAmount`).
    - Mỗi lần hoàn ghi một dòng nhật ký đơn `refunded`.
    - Tùy chọn gửi email cho khách. Thêm mã thư `refund-<id>` vào danh sách được kiểm tra trạng thái Outlook.
  - `server/order-activity.js`: Nhật ký hỗ trợ thêm chi tiết (`details`).
  - `server/order-mail.js`, `src/lib/mail-presets.js`, `src/lib/template-kinds.js`, `src/admin/mail-order-preview.js`:
    - Mẫu thư mới **Thông báo hoàn tiền** (`builtin-order-refunded`), có trong tab Thư tự động.
    - Token mới `{{refundAmount}}`, `{{refundMethod}}`, `{{refundedTotal}}`; `deliverStatusMail` nhận mã thư riêng.
  - `src/lib/mail-html.js`, `src/lib/mail-design.js`, `src/admin/MailDesignFields.jsx`: Thư đơn hàng hiện nhãn "Đã hoàn tiền" và dòng "−số tiền đã hoàn"; 2 nhãn chỉnh được trong trình soạn mẫu.
  - `src/admin/RefundPanel.jsx` (mới), `src/admin/OrdersAdmin.jsx`, `src/admin/OrderActivity.jsx`, `src/lib/order-summary.js`, `src/lib/mail-templates.js`, `src/styles/admin.css`:
    - Trong chi tiết đơn có nút **Hoàn tiền…**. Form gồm số tiền (mặc định số còn lại, hiện "= x đ · hoàn đủ/một phần"), cách hoàn, mã giao dịch, ghi chú, gửi email; có hộp xác nhận.
    - Có lịch sử các lần hoàn; nhật ký hiện "Hoàn tiền x đ".
    - Nhãn thanh toán thêm "Đã hoàn tiền" và "Đã thanh toán · hoàn một phần".
  - Test:
    - `tests/payment-safety.test.js`: hoàn một phần rồi phần còn lại, doanh thu, bấm lặp, vượt số tiền, email, đơn chưa thanh toán.
    - `qa/refund-panel.spec.js`: thao tác form ở 4 khổ màn hình.
    - `tests/mail-html.test.js`, `tests/newsletter.test.js`: số mẫu mặc định 8 thành 9.
- **Kiểm tra đã chạy**: `npm run check`; `node --test tests/payment-safety.test.js` 9/9; Playwright `qa/refund-panel.spec.js` 4/4.
- **Ảnh hưởng database**: Đơn có thêm `refunds[]`, `refundedAmount` khi hoàn tiền. Mẫu thư mới được tạo khi bấm *Tạo mẫu mặc định* trong Email. Không cần migration. Thao tác chỉ ghi nhận việc hoàn, không tự chuyển tiền.

## 02/12/2026 — Sửa 3 lỗi từ đợt nhận xét: link PayOS bị che bởi chuyển khoản thủ công, trang sản phẩm báo "tạm ẩn" khi đang tải, mã ưu đãi không kiểm tra lại khi đổi email

- **Lý do**: Xác minh trong code thấy cả 3 nhận xét đều đúng:
  1. Lỗi do bản sửa "link thanh toán bị treo" trước đó. Khi tạo link PayOS mất hơn 30 giây, API `checkPaymentStatus` đọc thấy `pending`; nếu ngay lúc đó tác vụ nền ghi link `ready`, transaction không ghi gì nhưng API vẫn trả `manual` cùng dữ liệu cũ chưa có mã QR. Màn hình thành công dừng hỏi lại nên khách không thấy link. Tác vụ nền cũng có thể ghi đè `manual` thành `ready` sau khi khách đã được gửi email chuyển khoản tĩnh.
  2. `src/App.jsx`: khi khung trang đã tải nhưng cấu hình chưa về, `visible("productdetail")` trả `false`, nên khách thấy "Trang chi tiết sản phẩm đang tạm ẩn" trước khi sản phẩm hiện.
  3. Form đặt hàng coi mã ưu đãi là "đã áp dụng" chỉ theo mã và tạm tính. Đổi sang email đã hết lượt vẫn hiện giảm giá, tới lúc đặt mới bị máy chủ từ chối.
- **Thay đổi chính**:
  - `server/orders.js`: Chỉ một bên được chuyển đơn khỏi `pending`, ai ghi trước thì thắng, đều bằng transaction có điều kiện:
    - Kiểm tra từ trình duyệt chỉ đổi `pending` thành `manual`, và luôn trả trạng thái mới nhất đọc trong transaction (kể cả link PayOS vừa tạo).
    - Tác vụ nền chỉ đổi `pending` thành `ready`. Nếu đơn đã sang `manual` thì giữ nguyên để màn hình và email không mâu thuẫn.
    - Nhánh lỗi tạo link cũng chỉ ghi `manual` khi đơn còn `pending`.
  - `src/App.jsx`: Trang sản phẩm giữ khung chờ cho tới khi cấu hình tải xong; chỉ báo "tạm ẩn" khi mục này thực sự bị tắt.
  - `src/components/OrderForm.jsx`, `src/components/OrderFormFields.jsx`, `src/lib/i18n.js`: Kết quả kiểm tra mã gắn với email đã dùng để kiểm tra. Đổi email thì bỏ giảm giá và báo "Email đã thay đổi. Hãy bấm Áp dụng lại mã ưu đãi." (có bản EN/JP).
  - `tests/payment-safety.test.js`: 2 test race (thất bại trên code cũ, đạt sau khi sửa).
  - `qa/checkout-policy.spec.js`: test đổi email sau khi áp mã.
- **Kiểm tra đã chạy**:
  - `npm run check` đạt.
  - `node --test tests/payment-safety.test.js` đạt 7/7. Đã xác nhận 2 test mới thất bại khi chạy với `server/orders.js` của commit trước.
  - Playwright `qa/checkout-policy.spec.js` đạt 32/32 ở 4 khổ màn hình.
  - Chưa tái hiện bằng giao dịch PayOS thật.
- **Ảnh hưởng database**: Không đổi cấu trúc. Chỉ thay điều kiện ghi `paymentLinkState`.

## 02/12/2026 — Chuẩn hóa email đơn hàng tự động và nhãn chuyển khoản

- **Lý do**: Rà soát 6 mẫu email đơn hàng (đã nhận đơn, nhắc thanh toán, đã thanh toán, đang giao, cảm ơn, hủy đơn), dựng bằng đơn mẫu và thông tin chuyển khoản thật, xem ở 760px và 375px. Phát hiện:
  - Lời chào kết nằm giữa thư, trên bảng sản phẩm.
  - Link tra cứu và câu "Nhập 4 số cuối…" lặp 2 lần.
  - Phí giao hiện "0 đ".
  - Thư hủy đơn vẫn ghi "Chưa thanh toán" / "Tổng thanh toán", nút "Quay lại cửa hàng" lại dẫn tới trang tra cứu kèm hướng dẫn tra cứu.
  - Dòng xem trước trong hộp thư của mọi thư đều ghi "đã được ORORA tiếp nhận".
  - Đơn COD gắn nhãn "Chưa thanh toán".
  - Phương thức chuyển khoản ghi "Chuyển khoản sau khi xác nhận" dù mã QR hiện ngay khi đặt.
- **Thay đổi chính**:
  - `src/lib/mail-html.js` (`renderOrderEmailHtml`):
    - Lời chào kết ("Trân trọng/Thân mến…") chuyển xuống sau chi tiết đơn và nút.
    - Bản HTML bỏ đoạn link + hướng dẫn tra cứu trong thân thư khi đã có nút; bản chữ thường giữ nguyên.
    - Phí giao 0 hiển thị "Miễn phí".
    - Nhãn trạng thái: "Đã hủy" cho đơn hủy, "Thanh toán khi nhận hàng" cho đơn COD chưa thu tiền.
    - Đơn hủy ghi "Giá trị đơn"; nút về trang chủ, không kèm hướng dẫn tra cứu. Các thư khác vẫn luôn dẫn tới trang tra cứu như quy tắc cũ.
    - Dòng xem trước trong hộp thư theo từng giai đoạn: nhãn đầu thư · mã đơn · tổng tiền (đơn hủy bỏ tổng tiền); admin vẫn đặt riêng được.
  - `src/lib/mail-design.js`, `src/admin/MailDesignFields.jsx`: 4 nhãn mới chỉnh được trong trình soạn mẫu email: *Nhãn đơn COD chưa thu tiền*, *Nhãn đơn đã hủy*, *Chữ khi miễn phí giao hàng*, *Nhãn tổng tiền của đơn đã hủy*.
  - `src/lib/mail-presets.js`: Nút mặc định của thư *Nhắc thanh toán* đổi thành "Mở mã QR & thanh toán" (trang tra cứu hiện QR cho đơn chưa thanh toán).
  - `src/lib/commerce.js`, `src/lib/checkout-presentation.js`, `src/lib/i18n.js`:
    - Đổi tên phương thức "Chuyển khoản sau khi xác nhận" thành "Chuyển khoản ngân hàng". Áp dụng ở form đặt hàng, biên nhận, tra cứu đơn, email, Admin.
    - Chú thích mặc định khi chọn chuyển khoản nói rõ QR hiện ngay và ORORA tự xác nhận khi nhận tiền; có bản dịch EN/JP.
  - `tests/mail-html.test.js`: Thêm test cho thứ tự lời chào kết, link không lặp, nhãn COD/Miễn phí/Đã hủy/Giá trị đơn, nút đơn hủy, dòng xem trước.
- **Kiểm tra đã chạy**:
  - `npm run check` đạt.
  - Dựng lại 7 trường hợp email: không còn token `{{…}}` sót, 14–19KB mỗi thư (dưới ngưỡng Gmail cắt 102KB), không tràn ngang ở 375px, không ảnh lỗi.
  - Không đặt đơn thật trên ororavn.com.
  - Test trình duyệt (job `browser` của CI) vốn đã đỏ từ các commit trước; theo yêu cầu chủ website, lần này không sửa.
- **Ảnh hưởng database**: Không. Mẫu email đã lưu trong `newsletterTemplates` vẫn được dùng; các nhãn mới có giá trị mặc định khi mẫu cũ chưa có. Nếu admin đã lưu nút riêng cho thư *Nhắc thanh toán* thì giữ nguyên nút đó.

## 02/12/2026 — Font chữ toàn site là mặc định (thay nút "Chuẩn hóa giao diện"), giữ nguyên nhãn tiếng Anh/Việt

- **Lý do**: Chủ website muốn font chuẩn được áp mặc định cho cả trang, không phải bấm công cụ. Chủ website cũng không muốn tự động đổi nhãn tiếng Anh ↔ tiếng Việt. Mục này thay thế phần "Chuẩn hóa giao diện một chạm" của mục liền dưới.
- **Thay đổi chính**:
  - `src/lib/brand-typography.js` (mới; thay `src/lib/storefront-polish.js` đã xóa):
    - Chế độ **Font chữ toàn site** là mặc định (`fontMode` khác `"custom"`). Lúc hiển thị, mọi `fontFamily` theo vai trò:
      - **Font tiêu đề** (mặc định Cormorant Garamond): tiêu đề, tên sản phẩm, logo, chữ nhấn, dải chữ chạy, câu triết lý.
      - **Font nội dung** (mặc định Jost): đoạn văn, giá, nhãn nhỏ, nút, giỏ hàng, form đặt hàng, khung chat.
    - Đoạn văn giãn dòng < 1,4 hiển thị 1,6; giãn chữ > 0,5px về 0; căn đều thành căn trái.
    - Dữ liệu đã lưu không bị sửa; ô font để trống vẫn kế thừa. Không đụng nhãn, nội dung, bảng dịch.
  - `src/hooks/useHomeContent.js`: Trang thật áp quy tắc trên cho nội dung trang chủ (sau bản dịch) và tải font đã chọn.
  - `src/lib/glass-surfaces.js`: Đặt `--font-display` / `--font-body` theo 2 font đã chọn, cho trang thật và khung xem trước, để chữ dùng font mặc định của CSS cũng đồng bộ.
  - `src/admin/builder/NavbarPanels.jsx`: Thêm nhóm **Font chữ toàn site** (Trang chủ › Navbar › Thiết lập mục). Chọn *Cách áp font* (2 font chung / Tùy chỉnh từng phần), *Font tiêu đề*, *Font nội dung, nút và form*. Lưu ở `navStyles.surfaces.fontMode/fontDisplay/fontBody`.
  - `src/admin/builder/VisualBuilder.jsx`, `src/admin/builder/brand-typography-context.js` (mới), `src/admin/builder/ui.jsx`, `src/admin/ProductSloganDesign.jsx`, `src/admin/ChatSettings.jsx`:
    - Mọi bản xem trước trong trình chỉnh áp cùng quy tắc font.
    - Ô chọn font từng phần được thay bằng ghi chú "đang dùng Font chữ toàn site"; trở lại khi chọn *Tùy chỉnh từng phần*. Font đã chọn lẻ trước đây được giữ.
    - Trang Chat AI ghi chú tương tự.
    - Gỡ nút *✨ Chuẩn hóa giao diện* và phần đổi nhãn tiếng Anh → Việt.
  - `src/admin/builder/home-model.js`, `src/lib/i18n.js`: Trả nội dung mặc định Hero và bản dịch về như trước ("WELCOME TO", "Create something beautiful.").
  - Test:
    - `tests/brand-typography.test.js` (mới), thay `tests/storefront-polish.test.js` và `qa/storefront-polish.spec.js`.
    - `qa/editor-simplification.spec.js`: thêm test đổi chế độ font và lưu.
    - `qa/admin-consistency.spec.js`: nút Hero chính tô màu chữ trắng; 2 nút cùng kiểu chữ, khác màu.
- **Kiểm tra đã chạy**:
  - `npm run check` đạt: 341 unit test, ESLint, build, giới hạn bundle.
  - Playwright 4 khổ 320/390/768/1440: 14 bộ liên quan đạt, gồm `editor-simplification` 32/32 và `admin-consistency` 21/21.
    - Riêng `form-builder` ở 768px lỗi (timeout ô "Chữ nút gửi đơn"); đã xác minh lỗi này có sẵn ở commit gốc `454a4a4`.
  - Dựng local bằng dữ liệu công khai thật của `settings/home` và catalog, không chỉnh sửa gì:
    - Trang chủ và trang sản phẩm chỉ còn Cormorant Garamond + Jost, kể cả khung chat.
    - Đặt `fontMode: "custom"` thì hiển thị lại đúng 6 họ chữ cũ.
- **Ảnh hưởng database**: Không cần migration, không ghi gì tự động. Trang thật đổi sang 2 font ngay khi deploy. Chỉ lưu thêm `settings/home.navStyles.surfaces.fontMode/fontDisplay/fontBody` khi quản trị viên đổi trong Admin.

## 02/12/2026 — Chuẩn hóa giao diện một chạm, nút Hero thành nút thật, tổng tiền cạnh nút đặt hàng, gọn Admin

- **Lý do**: Làm tiếp các đề xuất sau đợt rà soát UI/UX trên trang thật `ororavn.com`:
  - Trang chủ dùng 6 họ chữ (Cormorant, Jost, Mulish, Noto Sans, Noto Serif, Georgia).
  - Nhãn tiếng Anh trên trang tiếng Việt: Discover, Product, SCROLL, Cart, Home, Story, Track Order.
  - Đoạn văn giãn dòng 1.0, giãn chữ, căn đều hai bên.
  - Nút Hero ở bố cục pink chỉ là chữ trong suốt.
  - Form đặt hàng trên máy tính không hiện tổng tiền cạnh nút.
  - Hộp nhắc chat che ảnh thu nhỏ trang sản phẩm.
  - Nút cài đặt Webhook PayOS nằm trên thanh công cụ Đơn hàng hằng ngày.
  - Trình chỉnh giao diện chật vì cạnh menu Admin.
  - Nội dung mặc định Hero bằng tiếng Anh.
- **Thay đổi chính**:
  - `src/lib/storefront-polish.js` (mới), `src/admin/builder/VisualBuilder.jsx`, `src/admin/builder/save-sections.js`, `src/styles/admin.css`: Nút **✨ Chuẩn hóa giao diện** trong trình chỉnh trang chủ. Admin xem danh sách thay đổi trong hộp xác nhận, áp vào bản xem trước (có Hoàn tác), bấm *Lưu tất cả* mới ghi; chỉ gửi phần thay đổi. Công cụ làm 3 việc:
    1. Đưa mọi font về Cormorant Garamond (tiêu đề) và Jost (nội dung, form, giỏ hàng).
    2. Làm thoáng đoạn văn: giãn dòng < 1,4 thành 1,6, bỏ giãn chữ, căn đều thành căn trái. Tiêu đề và nhãn giữ nguyên.
    3. Đổi nhãn tiếng Anh ở các vị trí nhãn giao diện đã biết sang tiếng Việt; "Xem" thành "Xem chi tiết"; bỏ mô tả mẫu "Create something beautiful.".
    - Không đụng tên sản phẩm, nội dung tự viết, bảng dịch, Chat AI.
    - Hộp xác nhận cuộn được khi danh sách dài. Trình chỉnh tách hàm `hydrate()` để tải cấu hình.
  - `src/components/Hero.jsx`, `src/styles/hero.css`, `src/admin/builder/HeroPanels.jsx`: Ở bố cục không-classic:
    - Nút Hero chính mặc định tô màu thương hiệu, chữ trắng, bo tròn.
    - Nút phụ nền kính có viền.
    - Admin vẫn chọn *Nền trong suốt* hoặc màu riêng; ô màu hiển thị mặc định `#a13269`.
  - `src/styles/checkout.css`: Tổng tạm tính/tổng tiền nằm cạnh nút *Đặt hàng ngay* ở mọi kích thước (trước chỉ điện thoại), kể cả bản xem trước trong Admin.
  - `src/components/ChatHint.jsx`: Hộp nhắc chat tự ẩn khi đè ảnh thu nhỏ trang sản phẩm (mọi màn hình); trên điện thoại vẫn né giá, nút mua, chân trang như trước.
  - `src/admin/OrdersAdmin.jsx`, `src/styles/admin.css`:
    - Gom *Kết nối Webhook PayOS* vào menu **Cài đặt thanh toán**, kèm ghi chú chỉ cần làm một lần.
    - Đổi nhãn thành *Kiểm tra mail 20 đơn gần nhất*.
  - `src/admin/AdminApp.jsx`, `src/styles/admin.css`: Ở trang chỉnh giao diện trên máy tính có nút **« Thu gọn** menu quản trị thành dải 64px (nhớ trên thiết bị), mở lại bằng ☰.
  - `src/admin/builder/home-model.js`, `src/lib/i18n.js`: Nội dung mặc định Hero tiếng Việt ("CHÀO MỪNG ĐẾN VỚI", "Chăm sóc làn da dịu nhẹ mỗi ngày."), thêm bản dịch EN/JP cho các nhãn mới.
  - `tests/storefront-polish.test.js`, `qa/storefront-polish.spec.js` (mới), `qa/editor-checkout.spec.js`: Test cho công cụ chuẩn hóa. Sửa 11 test `editor-checkout` vốn đã lỗi từ trước do form đặt hàng nay thu gọn phần chọn sau nút *Thay đổi*.
- **Kiểm tra đã chạy**:
  - `npm run check` đạt: 342 unit test, ESLint, build, giới hạn bundle.
  - Playwright 4 khổ 320/390/768/1440 đều đạt:
    - `admin-appearance`, `admin-navigation`, `checkout-policy`, `storefront-polish`
    - `hero-stability`, `editor-checkout` (46/46), `card-actions`, `chat-popup-side`, `presentation-polish`, `mobile-polish`
  - Dựng bản local bằng dữ liệu công khai thật của `settings/home` và catalog: trước chuẩn hóa ra đúng 6 họ chữ như trang thật; sau chuẩn hóa còn Cormorant Garamond + Jost (riêng hộp nhắc chat theo cài đặt Chat AI).
  - Chưa chạy toàn bộ thư mục `qa/`.
- **Ảnh hưởng database**: Không tự ghi dữ liệu. Khi quản trị viên bấm *Chuẩn hóa giao diện* rồi *Lưu tất cả*, `settings/home` được cập nhật các trường `fontFamily`, `lineHeight`, `letterSpacing`, `textAlign` và các nhãn liệt kê trong hộp xác nhận. Nút Hero chính trên trang thật đổi sang nút tô màu ngay khi deploy, vì cấu hình hiện tại chưa chọn nền riêng.

## 02/12/2026 — Rà soát giao diện/UX storefront & Admin: sửa lệch hiển thị, form đặt hàng, menu Admin điện thoại, H1 trang chủ

- **Lý do**: Rà soát UI/UX bằng ảnh chụp thực tế ở 1440px và 390px (bản local với cấu hình mặc định của Admin và trang thật `ororavn.com`). Phát hiện các lỗi hiển thị và trải nghiệm sau:
  - Dòng nhấn tiêu đề *Câu chuyện* ("giản dị") chỉ 16px trong khi tiêu đề 64px.
  - Khoảng cách 0 mặc định ghi đè thiết kế, làm nhãn viên thuốc bị viền cắt chữ và các dòng dính sát nhau.
  - Khoảng cách ảnh–chữ (%) thành 0 khi xếp dọc trên điện thoại.
  - Ô SĐT bị kéo giãn khi ô Họ tên báo lỗi.
  - Ô *Nhận tin & mã quà* được tích sẵn (Nghị định 13/2023: im lặng/không phản hồi không được coi là đồng ý).
  - Nút *Xem sản phẩm* trên thẻ sản phẩm rớt 2 dòng.
  - Nút "i" trong Admin bị kéo thành hình bầu dục.
  - Menu Admin trên điện thoại luôn mở (~700px) và không tự đóng.
  - Bảng *Chuyển khoản cần đối soát* lỗi cả bảng nếu một bản ghi thiếu dữ liệu.
  - Thẻ H1 trang chủ thật đang rỗng vì logo nằm trong ảnh.
- **Thay đổi chính**:
  - `src/components/About.jsx`, `src/styles/about.css`, `src/admin/builder/AboutPanels.jsx`:
    - Dòng nhấn mặc định cùng cỡ/font với tiêu đề; cỡ chữ admin nhập vẫn ghi đè.
    - Margin/padding = 0 nghĩa là "dùng khoảng cách chuẩn"; số khác 0 vẫn ghi đè. Admin có thêm dòng hướng dẫn.
    - Khoảng cách % chỉ áp dụng theo chiều ngang.
  - `src/components/OrderFormFields.jsx`, `src/styles/checkout.css`: Ô nhận tin mặc định không tích (chỉ nhớ lựa chọn khách đã bấm trong phiên). Hàng ô nhập căn đầu dòng nên báo lỗi một ô không làm giãn ô bên cạnh.
  - `src/styles/product-card-actions.css`: Nút thẻ sản phẩm không xuống dòng; cụm nút co theo nội dung, tối thiểu 180px.
  - `src/admin/translation-help.css`: Nút "i" cố định 26×26px.
  - `src/admin/AdminApp.jsx`: Màn hình ≤ 800px thu gọn menu mặc định và tự đóng sau khi chọn mục.
  - `src/admin/TodayTasks.jsx`: Bỏ qua bản ghi đối soát thiếu `payos.exception` thay vì lỗi cả bảng.
  - `src/components/Hero.jsx`, `src/admin/builder/HeroGlassSettings.jsx`, `home-model.js`, `save-sections.js`, `src/lib/home-shell.js`, `src/lib/translation-rows.js`: Thêm trường Admin **Tiêu đề H1 ẩn (SEO)** `heroSeoHeading`. Khi *Tiêu đề lớn* để trống, H1 trang chủ có chữ ẩn cho Google và trình đọc màn hình (mặc định "ORORA – Chăm sóc cơ thể chuẩn Y khoa Nhật Bản"); có trong bảng dịch.
  - `qa/fixtures.js`, `qa/admin-appearance.spec.js`, `qa/admin-navigation.spec.js`, `qa/checkout-policy.spec.js`:
    - Thêm `adminNav()` mở menu khi thu gọn.
    - Cập nhật kỳ vọng nhận tin opt-in.
    - Sửa 12 test vốn đã lỗi trước đó (rewrite `/chinh-sach` mới, số mục menu 13, selector trùng).
    - Test "all admin pages" trước đây chụp màn hình lúc còn "Đang tải" nên chưa kiểm tra nội dung thật; nay đã kiểm tra.
- **Kiểm tra đã chạy**:
  - `npm run check`: unit test, ESLint, build, bundle đều đạt.
  - Playwright `qa/admin-appearance.spec.js`, `qa/admin-navigation.spec.js`, `qa/checkout-policy.spec.js` ở 320/390/768/1440px: 60/60 đạt (trước khi sửa: 12 lỗi có sẵn).
  - Ảnh chụp trước/sau ở 1440px và 390px.
  - Đo trang thật: LCP khoảng 0,6–1,3 giây (không giới hạn mạng).
  - Chưa chạy toàn bộ thư mục `qa/`.
- **Ảnh hưởng database**: Chỉ lưu thêm trường tùy chọn `settings/home.heroSeoHeading` khi quản trị viên nhập và bấm Lưu. Dữ liệu đã lưu margin/padding = 0 của khối *Câu chuyện* giờ hiển thị theo khoảng cách chuẩn.

## 02/12/2026 — Rà soát code: không mất ghi nhận thanh toán PayOS khi thiếu kho, giới hạn thử mã ưu đãi, xử lý link thanh toán bị treo

- **Lý do**: Rà soát toàn bộ phía server phát hiện webhook PayOS trả lỗi 409 và đơn vẫn `unpaid` nếu sản phẩm chưa nhập tồn kho hoặc tồn kho không đủ (đã tái hiện bằng test). Khách đã chuyển tiền nhưng không có mail xác nhận, không có cảnh báo đối soát, PayOS gửi lại cũng lỗi y như vậy. Rà soát còn ghi nhận: thao tác báo giá mã ưu đãi chưa giới hạn số lần thử; đơn kẹt `paymentLinkState: "pending"` khi tác vụ nền tạo link bị dừng; xóa mã ưu đãi xóa tuần tự từng lượt dùng; IP khách có thể bị giả qua `X-Forwarded-For`; giới hạn tra cứu bằng mã đơn + 4 số cuối còn rộng.
- **Thay đổi chính**:
  - `server/orders.js`, `server/inventory.js`: Webhook PayOS luôn ghi nhận `paid` khi tiền đã về. Nếu chưa trừ được kho, đơn chuyển sang trạng thái kho mới `pending_stock` (vẫn giữ chỗ hàng), đồng thời ghi ngoại lệ `inventory_shortage` vào `paymentExceptions` và `payos.exception`, vẫn gửi mail xác nhận thanh toán và thông báo chủ shop. Admin chuyển đơn sang *Đang giao*/*Hoàn tất* sau khi nhập kho thì hệ thống trừ kho và nhả phần giữ chỗ. Hủy đơn thì nhả giữ chỗ (trạng thái kho `released`). Thao tác admin tự đánh dấu đã thanh toán vẫn bị chặn khi thiếu kho như trước.
  - `server/orders.js`: `quotePromotion` giới hạn 10 lần / 10 phút cho mỗi client (trả 429 kèm `Retry-After`). `checkPaymentStatus` lưu hẳn `paymentLinkState: "manual"` khi link PayOS treo quá 30 giây và gửi mail xác nhận kèm thông tin chuyển khoản một lần (không gửi trùng). `deletePromotion` xóa lượt dùng song song theo lô 400.
  - `server/request-limits.js`: Trên Vercel chỉ tin `x-vercel-forwarded-for`/`x-real-ip` khi xác định IP để giới hạn số lần gọi.
  - `server/order-tracking.js`: Giảm số lần tra cứu mỗi ngày bằng mã đơn + 4 số cuối từ 100 xuống 30 cho mỗi mã.
  - `src/admin/OrderActivity.jsx`, `src/admin/TodayTasks.jsx`, `src/admin/OrdersAdmin.jsx`: Thêm nhãn cho trạng thái kho `pending_stock`/`released` và ngoại lệ "Đã nhận tiền nhưng thiếu tồn kho" kèm hướng dẫn xử lý (nhãn nội bộ của admin, không phải nội dung storefront).
  - `tests/payment-safety.test.js`: Thêm 5 test cho các tình huống trên.
- **Kiểm tra đã chạy**: `npm run check`: 339/339 unit test, ESLint, Vite build, kiểm tra giới hạn bundle đều đạt. Chưa thử với PayOS/Vercel thật.
- **Ảnh hưởng database**: Không cần migration. Đơn có thể có thêm `inventory.state` = `pending_stock` hoặc `released`, `payos.exception.type` = `inventory_shortage`, và tài liệu `chatRateLimits/promo-quote-*` cho giới hạn báo giá mã.

## 02/12/2026 — Hoàn thiện toàn diện luồng Đặt hàng, Thanh toán PayOS/VietQR, Tra cứu đơn và Gửi Email tự động

- **Lý do**: Khắc phục 14 điểm bất cập phát hiện khi rà soát thực tế luồng đặt hàng và email (thiếu email khi PayOS fallback sang VietQR tĩnh, truy vấn nhắc thanh toán có nguy cơ bỏ sót đơn mới khi >200 đơn cũ, mã vận đơn có thể trống trong mail Đang giao, `checkOrderOutlook` từ chối `payment-reminder`, gửi lại mail đơn đã thanh toán dùng nhầm mẫu chưa thanh toán, hủy đơn chưa hoàn lượt mã ưu đãi, trang Tra cứu đơn thiếu mã vận đơn/giảm giá/khung chuyển khoản lại, Admin mới cho sửa 1/6 mẫu thư đơn hàng tự động).
- **Thay đổi chính**:
  - `server/orders.js`, `server/order-mail.js`, `server/store-notification.js`:
    - Tự động gửi email xác nhận (kèm khối thông tin tài khoản VietQR tĩnh) ngay nếu tạo link PayOS lỗi (`paymentLinkState: "manual"`).
    - Đổi truy vấn nhắc thanh toán sang lọc theo `createdAt >= cutoff` + `.orderBy("createdAt", "desc")` để không bao giờ bị đơn bỏ dở cũ lấn chỗ và không cần thêm composite index.
    - Cho phép `checkOrderOutlook` kiểm tra cả `payment-reminder` và `status-cancelled`.
    - Khi Admin bấm *Gửi lại mail* trên đơn đã thanh toán, tự dùng mẫu *Đã thanh toán* thay vì mẫu mặc định *chưa xác nhận thanh toán*; tự loại dòng `Mã vận đơn:` trống trong mẫu *Đang giao hàng* nếu chưa có mã vận đơn; đổi nhãn bản text thành `Tổng số lượng` cho đơn nhiều sản phẩm.
    - Bổ sung chi tiết khách hàng, sản phẩm, tổng tiền, phương thức vào email báo chủ shop (`notifyStore`) và gửi thêm thông báo chủ shop khi PayOS xác nhận thanh toán thành công (`storePaidNotification`).
    - Tự động hoàn lại lượt dùng mã ưu đãi (`promotions.used` & `redemptions/{hash}.used`, chống hoàn trùng bằng cờ `promotionReleased`) khi hủy đơn; kiểm tra giới hạn `perEmail` ngay tại `quotePromotion`; hỗ trợ lưu `trackingCode` / `internalNote` đồng thời trong transaction đổi trạng thái và gửi mẫu *Thông báo hủy đơn* (`builtin-order-cancelled`) khi Admin chọn gửi.
  - `server/order-tracking.js`, `src/components/OrderTracking.jsx`, `src/components/OrderTrackingDetails.jsx`, `src/lib/order-tracking-copy.js`, `src/styles/order-tracking.css`:
    - Hiển thị **Mã vận đơn** (có nút sao chép), dòng **Ưu đãi giảm giá** và khối **Hoàn tất thanh toán chuyển khoản** (mã QR, thông tin tài khoản, nút sao chép, nút mở cổng PayOS) cho đơn chuyển khoản chưa thanh toán trên trang `/tra-cuu-don-hang`; bổ sung nhãn tùy chỉnh tương ứng trong Admin (`trackingCodeLabel`, `discountLabel`, `payNowHeading`).
  - `src/components/OrderForm.jsx`, `src/components/OrderFormFields.jsx`, `src/components/OrderSuccessView.jsx`, `src/lib/mail-html.js`:
    - Truyền email hiện tại khi kiểm tra mã ưu đãi; gọi kiểm tra trạng thái mã QR sớm ở `700ms` & `1800ms` để rút ngắn thời gian chờ hiện QR PayOS; đồng bộ kiểu chữ và nhãn `Ưu đãi (CODE)` trong HTML email và biên nhận đặt hàng.
  - `src/lib/mail-presets.js`, `server/newsletter-admin.js`, `src/admin/OrderEmails.jsx`, `src/admin/OrdersAdmin.jsx`:
    - Mở quản trị trọn bộ **6 mẫu thư đơn hàng tự động** (*Đã nhận đơn COD*, *Đã thanh toán PayOS*, *Nhắc thanh toán*, *Đang giao hàng*, *Cảm ơn sau nhận hàng*, *Thông báo hủy đơn*) ngay trong tab **Đơn hàng → Thư tự động**.
    - Trong chi tiết đơn Admin, tự động gửi kèm mã vận đơn đang nhập khi bấm *Bắt đầu giao*, cảnh báo nếu mã vận đơn còn trống và bổ sung tùy chọn *Gửi email thông báo cho khách khi hủy đơn*.
  - `tests/orders.test.js`, `tests/order-mail.test.js`, `tests/order-tracking.test.js`, `tests/mail-html.test.js`, `tests/newsletter.test.js`: Cập nhật và bổ sung kiểm thử cho toàn bộ các trường hợp trên.
- **Kiểm tra đã chạy**: `npm run check` (334/334 unit tests, ESLint, Vite build, kiểm tra giới hạn bundle).
- **Ảnh hưởng database**: Tương thích ngược 100% với dữ liệu hiện có; lưu thêm cờ tùy chọn `promotionReleased` (khi hủy đơn có mã giảm giá), `storePaidNotification` (khi PayOS báo chủ shop), và tài liệu mẫu `newsletterTemplates/builtin-order-cancelled` khi khởi tạo/lưu mẫu.

## 01/12/2026 — Tách độc lập hoàn toàn Lookbook Trang chủ và Lookbook riêng của từng Sản phẩm

- **Lý do**: Làm đúng mô hình vận hành rõ ràng: **Lookbook của Trang chủ chỉ hiển thị ở Trang chủ**, còn **mỗi Sản phẩm quản lý bộ Lookbook riêng của sản phẩm đó** (sản phẩm nào chưa tải video riêng thì trang chi tiết tự ẩn khối Lookbook, không tự mượn video của Trang chủ sang).
- **Thay đổi chính**:
  - `src/lib/lookbook.js`, `src/components/Lookbook.jsx`: Gỡ bỏ cơ chế kế thừa/mượn video Trang chủ (`inherit` / `lookbookItemsForProduct`); `resolveProductLookbook` trên trang thật chỉ hiển thị khi chính sản phẩm đó có `product.lookbook` đang bật và có ít nhất 1 video hợp lệ (trong Visual Builder vẫn hiện thẻ mẫu khi xem trước để chỉnh khung & kiểu chữ).
  - `src/admin/ProductLookbookEditor.jsx`, `src/admin/ProductsAdmin.jsx`, `src/admin/builder/LookbookBuilderPanel.jsx`: Gỡ bỏ 3 lựa chọn kế thừa rối mắt trong trang sửa Sản phẩm, thay bằng công tắc **Hiển thị Lookbook Video trên sản phẩm này**, tỷ lệ khung mặc định của sản phẩm, tùy chọn đặt tiêu đề khối riêng (`customHeader`) và danh sách tải/xem thử video riêng trọn gói; hiển thị số lượng `· N video Lookbook` ngay trên bảng danh sách Sản phẩm.
  - `tests/lookbook.test.js`, `qa/builder-spacing.spec.js`: Cập nhật kiểm thử xác nhận sản phẩm chưa có video riêng trả về `null` trên trang thật và Visual Builder chỉnh theo đúng sản phẩm có Lookbook riêng.
- **Kiểm tra đã chạy**: `npm run check` (330/330 unit tests, ESLint, Vite build, kiểm tra giới hạn bundle) và Playwright `qa/builder-spacing.spec.js` tại `390px` & `1440px`.
- **Ảnh hưởng database**: Giữ nguyên dữ liệu hiện có (sản phẩm đã có video riêng như `white-gel-bodyplex` tiếp tục hiển thị bình thường; khi lưu mới từ trang Sản phẩm lưu thêm cờ tùy chọn `customHeader` và xóa trường `mode` cũ).

## 01/12/2026 — Thiết kế lại bố cục, vị trí đặt và luồng quản trị Lookbook Video (Trang chủ & Chi tiết sản phẩm)

- **Lý do**: Rà soát thực tế cho thấy khối Lookbook trên Trang chủ đang bị đóng hộp kem vàng tách biệt với nền trang và dính sát mục Đánh giá; trên Trang chi tiết sản phẩm cột bên chưa đồng bộ nền thẻ, nếu có nhiều video sẽ xếp chồng dài và thiếu tùy chọn vị trí trên điện thoại; trong Admin phần sửa Lookbook sản phẩm (`ProductLookbookEditor`) bị ẩn mất ô Tỷ lệ khung & Tiêu đề video, còn cài đặt chung ở `Chi tiết SP` vô tình đè mất tỷ lệ riêng của sản phẩm.
- **Thay đổi chính**:
  - `src/lib/lookbook.js`, `src/App.jsx`, `src/styles/product-detail.css`: Bổ sung tùy chọn vị trí trên Trang chủ (`homePlacement`: *Sau Sản phẩm* / *Trước Sản phẩm* / *Trước Đánh giá*), vị trí trên Điện thoại ở trang Chi tiết SP (`mobilePlacement`: *Ngay dưới khung Mua hàng* / *Sau Thông tin chi tiết* / *Cuối trang* / *Tạm ẩn trên điện thoại*), độ rộng `compact` (`920px` gọn nét cho 1 video ngang), và giữ nguyên `aspectRatio` riêng của sản phẩm `custom` khi hợp nhất với thiết kế trang Chi tiết SP.
  - `src/components/Lookbook.jsx`, `src/styles/lookbook.css`: Chuyển mặc định Trang chủ sang phong cách **Trải thoáng đồng bộ nền trang** (`seamless`, vẫn chọn lại được *Đóng khung thẻ nổi* `boxed`), thêm chấm chỉ báo vuốt ngang trên điện thoại; ở Chi tiết SP đồng bộ bề mặt thẻ với cột phụ (`--detail-card-surface`), thêm công tắc bật/tắt tiêu đề khối (`showHeaderOnDetail`) và chế độ **Chuyển từng video gọn gàng (`1/N`)** khi có từ 2 clip trở lên.
  - `src/admin/ProductLookbookEditor.jsx`, `src/admin/builder/LookbookBuilderPanel.jsx`, `src/admin/builder/VisualBuilder.jsx`: Đổi bộ chọn trong trang Sản phẩm thành 3 thẻ chế độ rõ ràng kèm giải thích và mở đầy đủ chỉnh **Tỷ lệ khung + Nhãn góc + Tiêu đề + Mô tả + Xem thử** ngay tại chỗ; bổ sung nhãn báo nguồn video đang dùng và toàn bộ tùy chọn vị trí/bố cục trong Visual Builder.
- **Kiểm tra đã chạy**: `npm run check` (331/331 unit tests, ESLint, Vite build, kiểm tra giới hạn bundle) và Playwright `qa/builder-spacing.spec.js` tại `390px` & `1440px`.
- **Ảnh hưởng database**: Lưu thêm các trường cấu hình tùy chọn (`homePlacement`, `sectionStyle`, `mobilePlacement`, `detailLayout`, `showHeaderOnDetail`) trong `settings/home.lookbook` và `settings/home.productDetailStyles.lookbook` khi quản trị viên lưu; tương thích ngược 100% với dữ liệu hiện có.

## 01/12/2026 — Hoàn thiện Hero điện thoại (dải thẻ kính & chống rớt chữ), chống nút Chat đè Footer, tăng tốc trang Chi tiết sản phẩm và tối ưu tiêu đề SEO

- **Lý do**: Khắc phục 4 điểm cấn ghi nhận khi rà soát thực tế trên `ororavn.com`: dòng chữ Hero trên điện thoại bị rớt lẻ chữ `"ngày"` và ẩn 3 thẻ thành phần (`BODYPLEX`, `SAKURA`, `NMN`); nút Chat & hộp nhắc đè lên chân trang trên điện thoại; trang chi tiết sản phẩm mở trực tiếp bị chờ khung xám khi tải SDK Firebase; và thẻ `<title>` trang chủ còn quá ngắn.
- **Thay đổi chính**:
  - `src/components/Hero.jsx`, `src/styles/hero.css`, `src/admin/builder/HeroGlassSettings.jsx`, `src/admin/builder/HeroPanels.jsx`, `src/admin/builder/VisualBuilder.css`: Chống tách lẻ chữ cuối ở `.hero-rotator` trên màn hình nhỏ (`≤ 600px`) bằng `white-space: nowrap` cho cụm tiền tố/hậu tố và `clamp(17px, 4.7vw, 20px)`; hiển thị bộ thẻ kính (`heroChip1..3` và tùy chọn thẻ thêm) thành **dải thẻ kính gọn sang** (`.hero-mobile-chips`) ở màn hình điện thoại (`≤ 900px`) kèm đầy đủ tùy chỉnh trong Visual Builder (bật/tắt, căn lề, khoảng cách, đệm, bo góc, màu nền/độ đậm, màu viền, màu biểu tượng, kiểu chữ và chọn trực tiếp trên bản xem trước).
  - `src/styles/footer.css`, `src/styles/storefront-polish.css`, `src/components/ChatHint.jsx`: Tăng khoảng đệm đáy Footer trên điện thoại (`calc(92px + env(safe-area-inset-bottom))`) để tránh nút Chat nổi che chữ bản quyền/link, và bổ sung `.footer` vào danh sách tránh va chạm của hộp nhắc Chat trên mobile.
  - `index.html`, `src/lib/api.js`, `src/App.jsx`: Tải trước song song `/api/storefront-shell` và `/api/storefront/catalog` ngay từ `<head>` khi mở trực tiếp đường dẫn `/product/:slug`, tái sử dụng promise đã tải trong `getPublicProducts()` và cho phép trang Chi tiết sản phẩm hiển thị ngay khi `home.shellReady` sẵn sàng thay vì chờ kết nối Firestore.
  - `src/lib/seo.js`, `index.html`: Mở rộng `<title>` trang chủ chuẩn SEO cho 3 ngôn ngữ (`ORORA | Chăm sóc cơ thể chuẩn Y khoa Nhật Bản`, bản EN & JP). *(Kiểm tra `vercel.json` trên nhánh chính đã gộp gọn rule `/chinh-sach`, không còn trùng lặp).*
- **Kiểm tra đã chạy**: `npm run check` (unit tests, ESLint, Vite build, kiểm tra giới hạn bundle) và kiểm tra ảnh dựng thực tế Hero Mobile `390×844`.
- **Ảnh hưởng database**: Chỉ lưu thêm `settings/home.heroStyles.mobileChips` khi quản trị viên chỉnh dải thẻ kính điện thoại và bấm Lưu; tương thích hoàn toàn dữ liệu cũ.

## 01/12/2026 — Yêu cầu chuyển khoản qua ZBS lúc đặt hàng

- Checkout ghi sự kiện transfer vào zaloOrderNotifications cùng transaction tạo đơn chuyển khoản đủ điều kiện. Sau khi chuẩn bị QR, server kiểm tra trạng thái đơn, đối chiếu tài khoản và BIN với mẫu 675665, gửi năm tham số đến Zalo qua SĐT. Có thể xử lý lại sự kiện chưa gửi bằng lịch hiện có. Đơn mới áp dụng tính năng lưu thêm transferNote. Không chuyển đổi đơn cũ.
- Chuẩn hóa nội dung chuyển khoản cho mẫu Zalo, biên nhận, email và QR. Thiết lập tài khoản thụ hưởng của mẫu và token trong môi trường production để bật.
- 330 kiểm thử đạt, gồm kiểm thử checkout gửi thử với API giả lập, đặt lặp và COD. Lint, build và giới hạn bundle đạt. Chưa xác minh bằng giao dịch hoặc OA thật.

## 01/12/2026 — Thông báo đơn hàng qua Zalo OA

- Khi đã cấu hình mẫu, PayOS và admin ghi sự kiện xác nhận thanh toán, đang giao hoặc hoàn tất trong transaction của đơn. Workflow định kỳ gọi API gửi mẫu ZBS tới số đặt hàng. Xem tên biến cấu hình máy chủ trong .env.example.
- Firestore thêm cờ zaloQueued trên đơn và collection zaloOrderNotifications chỉ đọc/ghi từ máy chủ. Kết quả accepted là Zalo đã tiếp nhận. Với unknown hoặc sending tồn lâu, cần đối soát trackingId trước khi gửi lại. Với failed, kiểm tra reason/providerCode rồi sửa cấu hình trước khi đưa sự kiện về queued. Không cập nhật hàng loạt đơn cũ.
- 329 kiểm thử đạt, bao gồm gửi đồng thời, trùng mốc và mất phản hồi. Lint, build và kiểm tra bundle đạt. Chưa gửi thử bằng OA thật.

## 01/12/2026 — Facebook App ID cho link chia sẻ

- Thêm ô Facebook App ID trong Visual Builder → Kênh mua & thanh toán. Khi quản trị viên lưu ID dạng số, storefront xuất fb:app_id trong HTML đầu tiên của trang chủ và sản phẩm. Giá trị được lưu tại settings/home.shopLinks.facebookAppId. Không tự điền ID cho dữ liệu hiện có.
- 327 kiểm thử, lint, build và giới hạn bundle đạt. Kiểm thử HTML có cả trường hợp đã cấu hình và chưa có ID.

## 01/12/2026 — Ảnh xem trước Messenger và Facebook

- Ở trang chủ và Deodorant Mist, ảnh JPEG cũ có URL kết thúc bằng .png. Đưa metadata chia sẻ lên ngay sau charset. Ảnh ORORA trên Cloudinary dùng URL .jpg theo phiên bản trên tên miền cửa hàng, kích thước 1200 × 630 và có khai báo định dạng, chiều rộng, chiều cao trong HTML.
- Kiểm tra production cho thấy URL lưu trong CMS có sẵn tham số định dạng và thu nhỏ trước mã phiên bản. Bộ tạo link ảnh nhận cả hai dạng URL.
- Kiểm tra hai ảnh nguồn trả JPEG 1200 × 630; 327 kiểm thử, lint, build và kiểm tra bundle đạt. Không sửa dữ liệu hoặc tệp ảnh gốc.

## 30/11/2026 — Bỏ dòng mô tả chớp trước khi trang tải xong

- Chuyển tiêu đề, mô tả và ảnh dự phòng vào cùng một thẻ noscript trong HTML storefront. Metadata chia sẻ vẫn có sẵn trong phần head.
- Năm kiểm thử định tuyến đạt. Kiểm tra Chromium khi chặn bundle xác nhận mô tả chỉ hiển thị khi tắt JavaScript. Không thay đổi database.

## 30/11/2026 — HTML và ảnh xem trước khi chia sẻ đường dẫn

- Trước khi sửa, trình đọc link nhận cùng tiêu đề, ảnh và nội dung HTML ở trang chủ, sản phẩm và bản JP. Function storefront nay trả HTML có nội dung, tiêu đề, mô tả, canonical, Open Graph và Twitter Card theo đường dẫn. Trang dùng ảnh hero hoặc ảnh sản phẩm trực tiếp và giữ nguyên bundle React cho trình duyệt.
- Kiểm tra sau triển khai xác nhận trang sản phẩm trả HTML riêng nhưng Vercel vẫn chọn index.html tĩnh tại /. Đổi tên entry HTML khi build trên Vercel để đường dẫn gốc đi qua cùng handler.
- Kiểm tra với dữ liệu công khai thật cho trang chủ và sản phẩm Deodorant Mist bản EN/JP: HTML có tiêu đề, mô tả và bundle, cả ba URL ảnh trả HTTP 200 image/jpeg. 326 kiểm thử, lint, build và giới hạn bundle đạt. Có kiểm thử sản phẩm ẩn, thoát ký tự HTML và metadata theo ngôn ngữ. Không thay đổi database.

## 30/11/2026 — Đường dẫn tiếng Anh và tiếng Nhật

- Thanh chọn ngôn ngữ cập nhật đường dẫn của trang hiện tại. Dùng /en cho tiếng Anh, /jp cho tiếng Nhật và đường dẫn gốc cho tiếng Việt. Liên kết mở trực tiếp, điều hướng nội bộ và lịch sử trình duyệt đọc ngôn ngữ từ URL. Trang chủ có thể khôi phục ngôn ngữ đã lưu. Cập nhật định tuyến Vercel, URL chia sẻ và canonical. Không thay đổi database.
- 325 kiểm thử đạt, lint, build và kiểm tra bundle đạt. Bốn lượt Playwright ở 390 và 1440 px kiểm tra bộ chọn ngôn ngữ và URL, bao gồm mở link có ngôn ngữ khác với lựa chọn đã lưu, tải lại, quay lại, tiến tới và giữ query/hash.

## 30/11/2026 — Làm đều nền phần Sản phẩm

- Bỏ hai mảng màu loang ở các góc của mục Sản phẩm và lớp phủ sáng phía trên bên trái ảnh. Nền chuyển màu theo chiều dọc bằng bảng màu hiện có, dùng chung cho Visual Builder và trang khách.
- Build thành công. Bốn lượt Playwright ở 390 và 1440 px đạt, gồm so sánh lớp nền và lớp phủ của bản xem trước với trang khách, cùng luồng lọc và đổi kiểu hiển thị. Không thay đổi ảnh hoặc dữ liệu sản phẩm.

## 30/11/2026 — Khôi phục khung trắng riêng cho cụm ảnh trên trang chi tiết

- Ảnh chính và hàng ảnh phụ cùng nằm trong thẻ nền trắng, có viền, góc bo và bóng nhẹ ở cả hai bố cục. Thông tin mua hàng nằm trong thẻ riêng. Trong Visual Builder → Chi tiết SP → Ảnh chính có thể chỉnh màu nền và độ bo cụm ảnh.
- Build và hai lượt Playwright ở 390 và 1440 px đạt. Kiểm tra nền và viền của cụm ảnh cùng viền riêng của thẻ thông tin. Chỉ lưu thêm tùy chọn trong imageLayout khi admin chỉnh, không cần chuyển đổi dữ liệu.

## 30/11/2026 — Tách ảnh khỏi thẻ thông tin sản phẩm

- Khôi phục bố cục trang chi tiết trước khi ghép thẻ ảnh và thông tin mua hàng. Gỡ mục chỉnh khung chung trong Visual Builder. Không thay đổi dữ liệu sản phẩm.
- Build thành công. Hai lượt Playwright ở 390 và 1440 px đạt, gồm kiểm tra viền riêng của thẻ thông tin và lưu thiết kế lookbook.

## 30/11/2026 — Lookbook tự phát, khung mua hàng chung và tên sản phẩm trong giỏ

- Lookbook trang chủ và chi tiết sản phẩm tự phát lặp, tắt tiếng khi vào màn hình, dừng khi ra ngoài. Gỡ thao tác chạm và điều khiển phát khỏi video hiển thị cho khách.
- Trong Visual Builder → Chi tiết SP, chọn Video lookbook để chỉnh chữ, tỷ lệ, khung và nội dung từng clip, hoặc chọn Khung ảnh và thông tin sản phẩm để chỉnh nền, viền và độ bo. Trình quản lý sản phẩm giữ phần chọn nguồn và tải video, ảnh bìa. Giỏ hàng hiển thị tên dạng liên kết chữ, cho phép xuống dòng và mở chi tiết với dung tích, số lượng đã chọn.
- Cấu hình mới lưu trong productDetailStyles.lookbook và productDetailStyles.purchaseCard khi admin lưu. Đọc được video, nội dung và kiểu cũ. Không chuyển đổi dữ liệu hiện có.
- 325 kiểm thử đạt, lint, build và kiểm tra bundle đạt. Bốn lượt Playwright ở 390 và 1440 px đã kiểm tra lưu và xem trước lookbook, trạng thái điều khiển video, khung chung, cùng luồng giỏ hàng và chọn lại sản phẩm.

## 30/11/2026 — Gỡ nút hiệu ứng khỏi Hero

- Theo yêu cầu, gỡ nút bật/tắt hiệu ứng trên điện thoại và máy tính, cùng hai trường nhãn trong Visual Builder. Hero tự theo cài đặt giảm chuyển động của thiết bị. Build và hai lượt Playwright ở 390 và 1440 px đạt. Không thay đổi database.

## 30/11/2026 — Đối soát PayOS, nhắc thanh toán và giới hạn khuyến mãi

- API đặt hàng lưu mã PayOS cùng đơn rồi tạo liên kết ở tác vụ nền trên Vercel. Biên nhận chờ QR động và báo khi cần đối soát VietQR tĩnh. Webhook và thao tác admin dùng chung đường ghi trạng thái, kho, hoạt động và doanh thu. Admin thấy giao dịch đến sau hủy, thiếu tiền hoặc thanh toán thêm trong mục việc cần xử lý.
- Lịch nhắc lọc đơn chuyển khoản trước khi giới hạn số bản ghi. Mã ưu đãi tính các biến thể Gmail theo cùng hộp thư. Firestore ghi bộ đếm và đơn trong một transaction. Dữ liệu mới gồm trạng thái tạo QR, mã PayOS, ngoại lệ trên đơn và lịch sử trong paymentExceptions. Không chạy chuyển đổi hàng loạt trên dữ liệu cũ.
- Cập nhật thư viện, thêm Dependabot, CSP Report-Only và Permissions-Policy. Việt hóa mặc định đầu và chân thư. Hero chỉnh sắc ảnh mặc định, màu chữ, số lần nhấp nháy và bổ sung nút bật/tắt lưu theo trình duyệt.
- 325 kiểm thử đạt, gồm 120 đơn COD trước đơn chuyển khoản, ba ngoại lệ, API PayOS chậm và bí danh Gmail. Kiểm tra được số tài khoản trong HTML thư nhắc bằng dịch vụ gửi mô phỏng. Lint, build, giới hạn bundle và hai lượt Playwright Hero ở 390 và 1440 px đạt. Kiểm tra HTTP production trước khi đẩy đạt ở tám đường dẫn. Audit thư viện production không còn mục cảnh báo. Hai lần chạy sao lưu GitHub gần nhất bị bỏ qua. Chưa xác minh sao lưu thực tế hoặc thư đến hộp thư khách.

## 30/11/2026 — Sửa tên ứng dụng bị cắt dưới logo ngân hàng

- Áp dụng kiểu thẻ ngân hàng trong hộp thoại biên nhận, cho từng hàng cao theo nội dung và tên dài xuống dòng. Build và ba lượt Playwright ở 320, 390, 1440 px đạt, bao gồm kiểm tra chữ nằm trong thẻ. Không thay đổi dữ liệu.

## 30/11/2026 — Chọn ngân hàng bằng logo trên biên nhận

- OrderSuccessView đọc danh sách ứng dụng từ API VietQR theo hệ điều hành, hiển thị lưới logo màu và cho tìm theo tên. 35 logo đã tối ưu được lưu cùng website để dùng với danh sách dự phòng khi API chậm hoặc lỗi.
- Build và hai lượt Playwright chọn MB, BIDV ở 390 và 1440 px đạt. Không thay đổi database.

## 30/11/2026 — Cân lại Hero và đưa dải chữ về đáy màn hình đầu

- Hero và dải chữ chạy cùng chiếm màn hình đầu. Điều chỉnh vị trí cụm tiêu đề trong khoảng giữa navbar và hai nút, với vị trí riêng cho điện thoại và máy tính trong Visual Builder.
- Build và bảy lượt kiểm thử trình duyệt đạt, gồm kiểm tra mép dưới của dải chữ tại 320, 390 và 1440 px. Không cần chuyển đổi dữ liệu.

## 30/11/2026 — Thu gọn Hero của bố cục mới

- Hero dùng chiều cao tối thiểu 72% màn hình điện thoại và 88% trên máy tính để giảm khoảng trống và cho thấy nội dung tiếp theo sớm hơn. Rút ngắn vạch cuộn trên điện thoại. Visual Builder có thanh chỉnh riêng cho từng kích thước trong phần ảnh nền Hero.
- Build và ba lượt kiểm thử bố cục Hero trên trình duyệt đạt. Không cần chuyển đổi dữ liệu.

## 30/11/2026 — Dọn code thừa và gộp hàm lặp an toàn (không thay đổi giao diện & tính năng)

- **Lý do**: Tinh gọn các đoạn code chết không còn nơi nào sử dụng và gộp các đoạn tính khung ảnh / danh sách tùy chọn bị lặp lại giữa nhiều file, giữ nguyên 100% tính năng, giao diện và bài kiểm thử hiện có.
- **Thay đổi chính**:
  - Xóa 4 hàm/hằng số chết không còn dùng ở cả nội bộ lẫn bên ngoài: `getProductBySlug` (`src/lib/api.js`), `FONT_STYLE_OPTIONS` (`src/lib/typography.js`), `reserveOrderInventory` (`server/inventory.js`), `reserveBudgetOrAllow` (`server/request-limits.js`).
  - Gộp 4 dòng `:root` của `src/index.css` vào `src/styles/global.css`, gỡ import lẻ ở `src/main.jsx` và xóa `src/index.css`.
  - `src/lib/image-layout.js`, `src/components/ProductCard.jsx`, `src/components/ProductDetail.jsx`: Tách chung `imageFrameMetrics` và `imageFrameBorderStyle` thay cho 2 khối tính chiều ngang/lề/viền khung ảnh trùng lặp.
  - `src/admin/builder/options.js`, `src/admin/builder/CollectionPanels.jsx`, `src/admin/builder/ProductImagePanels.jsx`: Dùng chung `IMAGE_ASPECT_OPTIONS` và `IMAGE_FIT_OPTIONS`.
- **Kiểm tra đã chạy**: `npm run check` (321/321 unit tests, ESLint, Vite build, giới hạn bundle).
- **Ảnh hưởng database**: Không ảnh hưởng.

## 30/11/2026 — Tinh chỉnh tỷ lệ giao diện theo chuẩn D2C cao cấp (Checkout thoáng & chống zoom iPhone, ảnh chi tiết SP 520px, đồng bộ nhịp khoảng cách & nền dịu)

- **Lý do**: Nâng độ thoáng và tính đồng bộ thị giác của toàn trang theo chuẩn các thương hiệu mỹ phẩm D2C lớn (Shopify Plus / Tamburins / Aesop) mà vẫn giữ nguyên toàn bộ tùy biến đã lưu trong Visual Builder.
- **Thay đổi chính**:
  - `src/styles/checkout.css`: Làm phẳng các bước trong Form đặt hàng thành phân đoạn kẻ mảnh (bỏ tình trạng hộp lồng hộp), giữ hộp sản phẩm và hộp tổng tiền làm điểm neo; trên điện thoại (`≤ 768px`) nâng toàn bộ ô nhập liệu lên `font-size: 16px`, `min-height: 48px` để chống tự động zoom giật trên iPhone/Safari và nút Đặt hàng cao `52px`.
  - `src/styles/product-detail.css`: Mở rộng chiều rộng khung ảnh chính sản phẩm trên máy tính từ `420px` → `520px`, tinh gọn viền ảnh từ `6px` xuống `1px` thanh thoát (`border-radius: var(--radius-panel)`) và làm dịu nền cùng 2 đốm sáng hồng phía sau để tôn ảnh sản phẩm & Lookbook Video.
  - `src/styles/global.css`, `src/styles/extras.css`, `src/styles/about.css`, `src/styles/product.css`: Bổ sung bộ token đồng bộ (`--space-section: clamp(64px, 7vw, 96px)`, `--radius-panel: 20px`, `--radius-card: 16px`, `--radius-control: 10px`), cân lại nhịp đệm dọc giữa các phần (`130px` → `--space-section`), dịu nhẹ ánh hồng ở phần Giới thiệu và tăng độ rõ chữ nút mua sản phẩm (`13px`).
- **Kiểm tra đã chạy**: `npm run check` (321/321 unit tests, ESLint, Vite build, giới hạn bundle) và Playwright (`qa/checkout-policy.spec.js`, `qa/mobile-polish.spec.js` tại `390px` & `1440px`).
- **Ảnh hưởng database**: Không ảnh hưởng; toàn bộ cài đặt Visual Builder hiện có vẫn ghi đè bình thường qua CSS custom properties.

## 30/11/2026 — Nâng cấp toàn diện giao diện quản trị Lookbook Video (xem thử video, 3 chế độ sản phẩm, tỷ lệ riêng từng clip, thu gọn & khóa nút Lưu khi tải)

- **Lý do**: Khắc phục 5 điểm bất tiện khi quản trị Lookbook Video trên cả Visual Builder và trang sửa Sản phẩm (không thấy khung xem thử video tại chỗ, ảnh bìa cũ không tự cập nhật khi đổi video, khó phân biệt 3 chế độ Lookbook của từng sản phẩm, không chỉnh được tỷ lệ riêng cho từng video và danh sách nhiều clip bị dài/dễ bấm Lưu khi đang tải).
- **Thay đổi chính**:
  - `src/admin/LookbookItemsEditor.jsx`: Tạo bộ quản lý danh sách video dùng chung cho cả Visual Builder và trang Sản phẩm với khung **phát thử video thu nhỏ** ngay tại chỗ kèm nút *Xóa video*, tự cập nhật ảnh bìa theo video mới (giữ nguyên nếu chủ shop tải ảnh bìa riêng), tùy chọn **Tỷ lệ khung riêng cho từng video**, thẻ **Thu gọn / Mở rộng** hiện ảnh nhỏ & trạng thái, và hộp thoại xác nhận trước khi Xóa video.
  - `src/admin/ProductLookbookEditor.jsx`, `src/lib/lookbook.js`, `src/components/Lookbook.jsx`: Tách rõ **3 chế độ** (*Dùng chung Lookbook trang chủ* / *Dùng bộ video riêng cho sản phẩm này* / *Ẩn khung Lookbook trên sản phẩm này*) qua `productLookbookMode`; hỗ trợ trường `item.aspectRatio` riêng cho từng video.
  - `src/admin/builder/LookbookBuilderPanel.jsx`, `src/admin/builder/VisualBuilder.jsx`: Dùng chung `LookbookItemsEditor` và tự động khóa nút **Lưu tất cả** kèm trạng thái *Đang tải video lên…* trong lúc video đang upload lên Cloudinary.
  - `tests/lookbook.test.js`: Bổ sung kiểm thử `productLookbookMode` (3 chế độ) và `aspectRatio` riêng cho từng video.
- **Kiểm tra đã chạy**: `npm run check` (321/321 unit tests, ESLint, Vite build, giới hạn bundle).
- **Ảnh hưởng database**: Lưu thêm trường tùy chọn `mode` (`inherit` | `custom` | `hidden`) trên `products/{id}.lookbook` và `aspectRatio` tùy chọn trên từng phần tử `items[]`; tương thích hoàn toàn với dữ liệu đã lưu trước đó.

## 29/11/2026 — Lookbook Video riêng cho từng sản phẩm & tạm ẩn Slogan trên điện thoại ở trang chi tiết sản phẩm

- **Lý do**: Mỗi sản phẩm cần quản lý bộ Lookbook Video riêng ngay trong trình sửa sản phẩm, đồng thời tạm ẩn khung Slogan trên điện thoại ở trang chi tiết sản phẩm để bố cục mobile gọn hơn.
- **Thay đổi chính**:
  - `src/admin/ProductLookbookEditor.jsx`, `src/admin/ProductsAdmin.jsx`, `server/storefront-catalog.js`: Thêm tab **Lookbook Video** riêng trong trình sửa từng sản phẩm (tải video MP4/MOV/WebM trực tiếp lên Cloudinary, ảnh bìa tự động hoặc tùy chọn, chọn 9 tỷ lệ khung, tiêu đề/mô tả riêng, tự chạy êm không tiếng và bật/tắt riêng cho từng sản phẩm); bổ sung trường `lookbook` vào danh mục công khai `storefront-catalog.js`.
  - `src/lib/lookbook.js`, `src/components/ProductDetail.jsx`: Bổ sung `resolveProductLookbook` ưu tiên dùng `product.lookbook` riêng của sản phẩm (kế thừa kiểu chữ & khung từ Visual Builder → Lookbook Video), chỉ lùi về Lookbook trang chủ khi sản phẩm chưa có video riêng.
  - `src/components/ProductSloganCard.jsx`, `src/styles/product-detail.css`, `src/admin/builder/SharedBuilderPanels.jsx`: Thêm tùy chọn `hideOnMobile` (mặc định bật) để tạm ẩn khung Slogan trên màn hình điện thoại (`≤ 768px`) ở trang chi tiết sản phẩm, có công tắc bật/tắt lại bất cứ lúc nào trong **Visual Builder → Slogan sản phẩm**.
  - `tests/lookbook.test.js`: Thêm kiểm thử `resolveProductLookbook` cho video riêng từng sản phẩm, cờ tắt riêng và kế thừa giao diện chung.
- **Kiểm tra đã chạy**: `npm run check` (321/321 unit tests, ESLint, Vite build, giới hạn bundle).
- **Ảnh hưởng database**: Lưu thêm trường tùy chọn `lookbook` trên tài liệu `products/{id}` và `hideOnMobile` trong `settings/home.productSlogan`; không ảnh hưởng dữ liệu cũ.

## 29/11/2026 — Chọn ứng dụng thanh toán và truyền mã đơn cho MB

- Biên nhận tách lựa chọn ngân hàng và MoMo. Danh sách VietQR gồm 35 ứng dụng Android, 33 ứng dụng iOS, có phân nhóm theo khả năng điền sẵn dữ liệu. MB nhận nội dung QR của đơn qua liên kết ứng dụng. MoMo dùng ảnh QR trong thư viện.
- Build và hai lượt Playwright đạt (390 và 1440 px). Chưa thử giao dịch trong ứng dụng thật. Không thay đổi cơ sở dữ liệu.

## 29/11/2026 — Ẩn khung Cam kết ở trang chi tiết sản phẩm và thay bằng khung Lookbook Video

- **Lý do**: Làm gọn cột bên trang chi tiết sản phẩm bằng cách ẩn khung *Cam kết* mặc định (`ProductAssurances`) và đặt trực tiếp khung **Lookbook Video** dùng chung cấu hình từ Admin Visual Builder ngay vị trí đó.
- **Thay đổi chính**:
  - `src/components/ProductDetail.jsx`: Ẩn `<ProductAssurances />` mặc định ở cột bên (chỉ hiện nếu bật cờ `showAssurances === true`, trang `/chinh-sach` vẫn hoạt động bình thường); hiển thị `<LookbookView compact currentProduct={product} />` ngay tại vị trí cột bên.
  - `src/lib/lookbook.js`, `src/components/Lookbook.jsx`, `src/styles/lookbook.css`: Bổ sung cờ `showOnProductDetail` (mặc định `true`), hàm `lookbookItemsForProduct` ưu tiên video gắn đúng sản phẩm đang xem (nếu chưa gắn riêng sẽ hiển thị video chung từ Lookbook), chế độ `.lookbook-section.is-sidebar` gọn đẹp 1 cột vừa khít cột bên trên cả máy tính và điện thoại.
  - `src/admin/builder/LookbookBuilderPanel.jsx`: Thêm công tắc bật/tắt *Hiển thị khung video này ở trang chi tiết sản phẩm (thay khung cam kết)* ngay trong mục Lookbook Video của Visual Builder.
  - `tests/lookbook.test.js`: Thêm kiểm thử `lookbookItemsForProduct` cho video theo sản phẩm và video dự phòng chung.
- **Kiểm tra đã chạy**: `npm run check` (320/320 unit tests, ESLint, Vite build, giới hạn bundle).
- **Ảnh hưởng database**: Lưu thêm trường tùy chọn `showOnProductDetail` trong `settings/home.lookbook`; không thay đổi dữ liệu cũ.

## 29/11/2026 — Mở ứng dụng thanh toán từ biên nhận

- OrderSuccessView thêm nút mở MoMo và chọn ứng dụng ngân hàng để điền thông tin chuyển tiền qua VietQR. Với MoMo, khách chọn ảnh QR đã tải trong ứng dụng. Visual Builder cho chỉnh nhãn hai nút.
- Build và hai lượt Playwright kiểm tra liên kết, số tiền, tài khoản và nội dung đơn hàng đạt. Chưa thử chuyển ứng dụng trên điện thoại thật. Không thay đổi database.

## 29/11/2026 — Thêm khu vực Lookbook Video trên trang chủ & trình tải video trong Admin Visual Builder

- **Lý do**: Cho phép chủ website tải video thực tế (Reels/TikTok dọc hoặc video ngang) trực tiếp từ Admin để trưng bày theo phong cách Luxury Editorial trên trang chủ, gắn link sản phẩm và tùy chỉnh đầy đủ chữ, màu, khung.
- **Thay đổi chính**:
  - `src/lib/cloudinary.js`: Bổ sung `uploadVideo` (tải trực tiếp lên Cloudinary `/video/upload` kèm tiến trình `%`, hủy tải, giới hạn 60MB, tự chuyển sang MP4 tối ưu `q_auto,f_mp4`) và `videoPosterFromUrl` tự trích ảnh bìa khung đầu (`so_0,f_jpg`).
  - `src/lib/lookbook.js`, `src/components/Lookbook.jsx`, `src/styles/lookbook.css`: Tạo khu vực **Lookbook Video** hiển thị sau *Sản phẩm* trên trang chủ (ẩn hoàn toàn khi chưa có video để không tạo khoảng trống; hiển thị 3 thẻ mẫu trong khung xem trước Visual Builder). Hỗ trợ chọn đầy đủ tỷ lệ `9:16` / `2:3` / `3:4` / `4:5` / `1:1` / `4:3` / `3:2` / `16:9` / `21:9`, 1–4 cột trên máy tính, độ rộng khung ngang (*Tràn gần hết màn hình 96%* mặc định, *Rộng 1360px*, *Tiêu chuẩn 1180px*); trên điện thoại tự tràn gần kín bề ngang (`margin: 18px 8px`, không tràn ngang), vuốt ngang kiểu Story khi có nhiều video và tràn 100% khung khi có 1 video; hỗ trợ chế độ bấm phát có tiếng hoặc tự chạy êm không tiếng (`autoplayMuted`), nhãn góc và nút *Xem sản phẩm →*.
  - `src/admin/builder/LookbookBuilderPanel.jsx`, `src/admin/builder/VisualBuilder.jsx`, `src/admin/builder/useBuilderDraft.js`, `src/admin/builder/save-sections.js`, `src/lib/page-sections.js`, `src/App.jsx`: Đăng ký mục **Lookbook Video** trong Visual Builder với 3 tab (*Nội dung & Video*, *Kiểu chữ* chỉnh font/cỡ chữ PC & Mobile/màu/độ đậm/căn chữ, *Khung & nền* chỉnh nền/viền/bo góc/đệm/bóng), xem trước trực tiếp và lưu vào `settings/home.lookbook`.
  - `tests/lookbook.test.js`: Thêm 3 bài kiểm thử chuẩn hóa cấu hình Lookbook, kiểm tra URL video HTTPS và tích hợp lưu theo section.
- **Kiểm tra đã chạy**: `npm run check` (unit tests, ESLint, Vite build, giới hạn bundle). Chưa thử tải video thật lên Cloudinary trên môi trường kiểm thử.
- **Ảnh hưởng database**: Lưu thêm trường tùy chọn `lookbook` trên tài liệu `settings/home`; không ảnh hưởng dữ liệu hiện có.

## 29/11/2026 — Gỡ hiệu ứng ảnh sản phẩm dịch ngang và đổi thông báo biểu mẫu

- Trong extras.css, bỏ chuyển động ngang theo cuộn của ảnh Product. Story vẫn dịch lên và dải sản phẩm vẫn chuyển thẻ.
- Form nhận ưu đãi và đặt hàng hiển thị hướng dẫn tại trường đầu tiên cần sửa, liên kết thông báo với trường cho trình đọc màn hình và tự gỡ khi hợp lệ. Thông báo kiểm tra trường hỗ trợ tiếng Việt, Anh và Nhật. Có thể chỉnh màu chữ báo lỗi trong phần kiểu nút và hiệu ứng của Visual Builder.
- Lint, build và tám lượt Playwright ở 390 và 1440 px đạt, gồm chuyển ảnh Story, ảnh Product, điều khiển dải sản phẩm, đồng ý nhận tin bằng tiếng Anh và kiểm tra thông tin người nhận. Không cần chuyển đổi database.

## 29/11/2026 — Căn hàng nút Hero, chỉnh menu và thêm chuyển động ảnh theo cuộn

- Bố cục mới đặt hai nút Hero cạnh nhau trên điện thoại và sát phía dưới ảnh trên máy tính. Visual Builder có khoảng cách dưới riêng cho hai kích thước.
- Navbar dùng mũi tên liền cạnh nhãn, nền menu hồng nhạt và trạng thái chọn bằng bàn phím. Phần cảm nhận dùng hồng phấn; khung ưu đãi lấy lại nền chuyển sắc cánh hồng, trắng và hồng dịu trước đây.
- Ảnh Story dịch lên, ảnh Product dịch ngang trong khung khi cuộn. Biểu tượng tính năng và hàng tên khách hàng dịch nhẹ. Hiệu ứng dùng CSS theo tiến độ cuộn, tôn trọng chế độ giảm chuyển động. Trong admin có thể chỉnh biên độ hoặc đặt bằng 0.
- Lint, build và 10 lượt Playwright đạt ở viewport 320, 390 và 1440 px, gồm đo chuyển động ảnh, chế độ giảm chuyển động, bố cục Hero và thao tác bàn phím trong menu. Các tùy chỉnh dùng cấu hình trang chủ hiện có, không cần chuyển đổi database.

## 29/11/2026 — Căn hai nút gần đáy ảnh trên mobile và khôi phục nền hồng phần sản phẩm

- Trong bố cục mới, Hero bỏ mũi tên cạnh nút sản phẩm. Trên điện thoại hai nút cùng trục giữa và nằm ngay trên SCROLL. Visual Builder cho chỉnh khoảng cách dưới cụm nút.
- Collection trên trang chủ dùng lại nền và hai vùng sáng hồng của bố cục cũ. Admin có thể đổi hai màu chuyển sắc trong thiết lập phần sản phẩm.
- Lint, build và 12 lượt Playwright ở viewport 320, 390 và 1440 px đạt. Đã kiểm tra khoảng cách, căn giữa và đối chiếu nền giữa hai mẫu trong preview. Cấu hình dùng dữ liệu trang chủ hiện có, không cần chuyển đổi database.

## 29/11/2026 — Chuyển các chỉnh sửa trang chủ sang bố cục mới

- Theo đính chính của chủ cửa hàng, Hero và Collection chỉ áp dụng sắc hồng nhẹ, kiểu chữ chung, vị trí hai nút và giỏ hàng cố định cho bố cục mới. Khôi phục kiểu nút và dải sản phẩm trước đó cho bố cục cũ.
- Cập nhật điều khiển tương ứng trong Visual Builder. Bố cục mới đọc được kiểu chữ chung đã lưu trước đó, không cần chuyển đổi database.
- Lint, build và tám lượt Playwright ở 390 và 1440 px đạt, gồm kiểm tra đổi bố cục và thêm đúng sản phẩm sau khi trượt.

## 29/11/2026 — Giữ nút giỏ hàng khi trượt sản phẩm ở bố cục cũ

- Dải sản phẩm trong Collection giữ các nút cố định theo cột. Nút giỏ hàng dùng mã và trạng thái tồn của sản phẩm đang hiển thị. Có thể đổi hành vi trong phần chỉnh dải sản phẩm.
- Hero phủ hồng phấn nhẹ lên ảnh nền và hạ hai nút xuống 12 px. Discover và Xem sản phẩm dùng chung màu chữ và font. Visual Builder cho chỉnh sắc hồng, kiểu chữ chung và khoảng hạ nút. Các tùy chọn dùng cấu hình trang chủ hiện có, không cần chuyển đổi database.
- Lint và build đạt. Tám lượt Playwright ở viewport 390 và 1440 px đạt, gồm kiểm tra chữ hai nút, giữ nguyên nút giỏ hàng và thêm đúng mã sản phẩm sau khi chuyển.

## 29/11/2026 — Khôi phục bố cục cũ mặc định và cho chọn mẫu chữ hồng

- Lấy giao diện ở commit 02d8853 làm mốc cho bố cục cũ. Khôi phục kiểu nút, thứ tự hành động, khung ảnh và dải hai thẻ trên điện thoại. Mẫu mới dùng nút hero chữ hồng không khung, ưu tiên Xem sản phẩm và dải ảnh lớn.
- Visual Builder → Navbar → Thiết lập mục → Bố cục cửa hàng cho xem trước và lưu mẫu. Cửa hàng chưa chọn mẫu sẽ dùng bố cục cũ. Lựa chọn lưu trong navStyles.surfaces.layout, không cần chuyển đổi database.
- Lint, build và kiểm tra dung lượng đạt. Bảy lượt Playwright đạt, gồm kiểm tra mặc định, đổi mẫu trong preview, lưu lựa chọn và đổi đồng thời nút chính cùng số thẻ sản phẩm.

## 29/11/2026 — Phối lại hai nút trang chủ theo tông hồng ORORA

- Đổi màu chữ và viền mặc định ở Hero và bộ chỉnh admin. Nút Xem sản phẩm dùng sắc mận đậm, Discover dùng màu mận dịu và viền hồng phấn.
- Đã kiểm tra màu trên nền ảnh trang chủ ở 390 và 1440 px. Bốn lượt kiểm thử preview admin và build đạt. Không thay đổi database.

## 29/11/2026 — Nút hero trong suốt và nút xem đứng yên trong dải sản phẩm

- Hai nút hero mặc định nền trong, chữ đen và bo 5 px. Bộ chỉnh Hero cho phép chọn nền trong hoặc màu riêng cho từng nút.
- Dải sản phẩm tách nút xem khỏi phần trượt. Mỗi vị trí giữ đúng liên kết khi vuốt, tự chạy và quay về đầu. Admin chỉnh được tốc độ trượt và có thể chuyển lại cách trượt cả nút.
- Ảnh sản phẩm trên mobile rộng mặc định 96% và căn giữa. Mục khung ảnh mobile của thẻ và trang chi tiết cho chỉnh chiều rộng riêng. Trong Visual Builder, phần Navbar cho chỉnh bo góc, bóng và hiệu ứng nổi của nút, bóng ảnh, mức phóng, độ nổi của thẻ và khoảng dịch chuyển lúc xuất hiện.
- Kiểm tra đạt 316 kiểm thử Node, lint, build và giới hạn bundle. Nhóm kiểm thử giao diện sản phẩm/admin đạt 92 lượt, bỏ qua 4 theo thiết bị; sau chỉnh hero, nhóm giao diện liên quan đạt 39 lượt, bỏ qua 1. Bản xem thử với nội dung trang chủ xác nhận cả hai nút nền trong, chữ #171717 ở 390 và 1440 px. Không cần chuyển đổi dữ liệu.

## 29/11/2026 — Làm mềm góc ảnh, bóng và chuyển động của sản phẩm

- Đặt mặc định bo góc 8 px cho ảnh danh mục, ảnh chính trang chi tiết và nút hero. Thêm bóng mỏng dưới ảnh và tăng nhẹ độ nổi khi rê chuột trên máy tính. Bộ chỉnh ảnh và nút hiển thị cùng giá trị mặc định.
- Kiểm tra đạt 316 kiểm thử Node, lint, build và giới hạn bundle. Playwright đạt 11 lượt ở chiều rộng 390 và 1440 px, bỏ qua một lượt dành riêng cho desktop. Không thay đổi database.

## 29/11/2026 — Tinh gọn giao diện mua sắm và phóng lớn sản phẩm trên điện thoại

- Đưa nút xem sản phẩm lên đầu hero, nối các trường nhãn, liên kết và kiểu chữ với đúng vị trí trong Visual Builder. Thanh điều hướng trên tự ẩn theo chiều cuộn và hiện lại khi dùng bàn phím. Có công tắc trong thiết lập navbar.
- Dải sản phẩm mặc định hiển thị một thẻ ở màn hình ≤600 px. Admin có thể chọn lại hai thẻ. Ảnh tải theo kích thước thẻ; bỏ khung ảnh ngoài ở trang chi tiết, giảm bo góc, khoảng cách và biên độ chuyển động. Có thể chỉnh viền và bo ảnh mobile trong bộ chỉnh ảnh.
- Trong bản xem thử dùng ảnh sản phẩm ORORA, khung ảnh danh mục rộng 366 px trên màn hình 390 px. Kiểm tra trên bản sửa cuối gồm 316 kiểm thử Node đạt, lint, build và giới hạn bundle đạt. Playwright trên 320, 390, 768 và 1440 px có 85 lượt đạt và 3 lượt bỏ qua theo kích thước màn hình.
- Không sửa dữ liệu đang lưu. Các tùy chọn mới dùng cấu hình giao diện hiện có khi quản trị viên lưu.

## 29/11/2026 — Tắt mặc định cánh hoa và thêm mũi tên chuyển ảnh phụ

- Trang chủ mặc định tắt cánh hoa. Khi quản trị viên cho phép hiệu ứng, khách có thể bật hoặc tắt ở cuối trang. Trình duyệt ghi nhớ lựa chọn. Bộ chỉnh giao diện cho phép đổi nhãn, màu nút và xem trước.
- Trang chi tiết sản phẩm có mũi tên trái và phải khi có ít nhất hai ảnh phụ. Dải ảnh giữ thao tác vuốt khi còn ảnh ngoài khung. Admin chỉnh được màu mũi tên trong mục Ảnh phụ.
- Kiểm tra đạt 316 kiểm thử Node, ESLint, build và giới hạn bundle. 24 lượt Playwright đạt trên bốn chiều rộng từ 320 đến 1440 px.
- Không cần chuyển đổi dữ liệu. Tùy chỉnh giao diện dùng cấu hình hiện có, lựa chọn của khách lưu trên thiết bị.

## 28/11/2026 — Thu gọn checkout và bổ sung số liệu vận hành admin

- Checkout tóm tắt lựa chọn, mở chỉnh khi cần, giảm nhắc phí giao hàng và nhớ lựa chọn nhận tin trong tab. Nếu gửi lại đơn đã lưu với lựa chọn khác, hiển thị mã đơn và lựa chọn ban đầu.
- Admin thống kê ghi rõ giá trị đơn theo ngày đặt; đếm bốn bước mua theo nhóm màn hình trong dữ liệu tổng hợp từ thời điểm triển khai. Lịch sử chiến dịch hiện thời điểm worker và lý do tạm dừng cho các đợt mới. Tổng quan cho kiểm tra lịch sử xuất Firestore từ GitHub; hai lần chạy gần nhất bị bỏ qua, chưa có lần thành công trong lịch sử workflow. Chưa phục hồi thử dữ liệu thật.
- 310 kiểm thử Node, 10 lượt Playwright checkout và 2 lượt giỏ hàng/tổng quan đạt. Build và lint đạt. Không chuyển đổi dữ liệu cũ.

## 28/11/2026 — Tinh gọn màn thanh toán PayOS, bỏ QR trong email và gửi thư theo trạng thái thanh toán (nhắc sau 5 phút)

- **Lý do**: Giảm nguy cơ khách bấm nhầm hoặc quét chuyển 2 lần, bỏ nút *Mở trang thanh toán PayOS* và bỏ ảnh QR trong mẫu email; chỉ gửi email **Xác nhận thanh toán thành công & chuẩn bị giao hàng** khi tiền đã vào, đồng thời tự gửi email nhắc hoàn tất thanh toán nếu đơn chuyển khoản quá 5 phút chưa thanh toán (kể cả khi khách lỡ thoát màn hình).
- **Thay đổi chính**:
  - `src/components/OrderSuccessView.jsx`: Bỏ nút *Mở trang thanh toán PayOS*; bổ sung kiểm tra trạng thái thanh toán tức thì khi khách quay lại tab web từ app ngân hàng (`visibilitychange` / `focus`), thêm dòng nhắc chuyển khoản 1 lần và cập nhật thông báo trạng thái email chờ thanh toán.
  - `src/lib/mail-html.js`: Bỏ ảnh QR khỏi khối chuyển khoản trong mẫu email HTML (chỉ giữ bảng thông tin tài khoản dạng chữ cho thư nhắc thanh toán chưa trả, ưu tiên thông tin tài khoản PayOS nếu có).
  - `src/lib/mail-presets.js`, `server/order-mail.js`, `src/admin/order-api.js`: Thêm 2 mẫu có thể chỉnh sửa trong Email Studio (`builtin-payment-confirmed`: *Xác nhận thanh toán thành công & chuẩn bị giao*, `builtin-payment-reminder`: *Nhắc hoàn tất thanh toán sau 5 phút*), bổ sung `sendPaymentConfirmedMail` & `sendPaymentReminderMail` dùng transaction chống gửi trùng và nhãn trạng thái `awaiting_payment` (*Chờ thanh toán*) trong Admin.
  - `server/orders.js`, `.github/workflows/campaigns.yml`: Đơn `bank_transfer` qua PayOS vẫn lưu đơn ngay khi bấm đặt hàng nhưng giữ trạng thái `confirmationMail.state = "awaiting_payment"` và đặt mốc `paymentReminderDueAt = +5 phút`; khi PayOS webhook (hoặc Admin) chốt `paid` mới gửi email xác nhận thanh toán thành công & chuẩn bị giao; bổ sung endpoint `GET /api/orders?dispatchPaymentReminders=1` (xác thực `CRON_SECRET`) chạy tự động mỗi 5 phút từ workflow `campaigns.yml` để gửi thư nhắc cho đơn chưa thanh toán quá 5 phút.
  - `tests/mail-html.test.js`, `tests/payos.test.js`: Cập nhật kiểm thử xác nhận không chèn ảnh QR vào email và thêm kiểm thử toàn bộ luồng trì hoãn email đến khi thanh toán + gửi thư nhắc sau 5 phút không gửi lặp.
- **Kiểm tra đã chạy**: `npm run check` (314/314 unit tests, ESLint, Vite build, giới hạn bundle).
- **Ảnh hưởng database**: Lưu thêm 2 trường tùy chọn `paymentReminderDueAt` và `paymentReminderSentAt` cùng subcollection event `mailEvents/payment-reminder` trên tài liệu `orders/{requestId}`; không thay đổi schema đơn cũ và không cần composite index mới.

## 28/11/2026 — Tích hợp thanh toán tự động PayOS (VietQR động + Webhook xác nhận tiền tự động)

- **Lý do**: Cho phép khách đặt đơn chuyển khoản ngân hàng nhận mã VietQR động của PayOS (tự điền đúng số tiền & nội dung) và hệ thống tự động đối soát khi tiền về tài khoản mà quản trị viên không phải kiểm tra thủ công từng đơn.
- **Thay đổi chính**:
  - `server/payos.js`: Thêm bộ tiện ích PayOS v2 (`payosConfigured`, `payosSignData`, `verifyPayosSignature` với `timingSafeEqual`, `allocatePayosOrderCode`, `formatPayosDescription` chuẩn ASCII tối đa 25 ký tự, `createPayosPaymentLink` có timeout 8 giây và `confirmPayosWebhook` đăng ký Webhook URL qua API `/confirm-webhook`).
  - `vercel.json`: Thêm rewrite `/api/payos-webhook` → `/api/orders?payosWebhook=1` để giữ nguyên số lượng serverless function trên Vercel Hobby (11/12).
  - `server/orders.js`:
    - Tự động tạo link thanh toán & mã VietQR PayOS cho đơn `bank_transfer` có tổng tiền xác định khi cấu hình đủ `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`; nếu thiếu biến môi trường hoặc PayOS gặp sự cố mạng sẽ tự lùi về VietQR tĩnh hiện có mà không làm lỗi đặt đơn.
    - Bổ sung `POST /api/payos-webhook` (xác thực chữ ký HMAC-SHA256 trước bước kiểm tra `Origin` trình duyệt, chấp nhận gói kiểm tra `orderCode === 123` của PayOS, từ chối chuyển thiếu tiền, tự động cập nhật `paymentStatus: "paid"`, trừ tồn kho một lần qua `settleOrderInventory`, ghi nhật ký hoạt động đơn và cập nhật doanh thu `siteAnalyticsDaily` trong cùng giao dịch Firestore, chống cộng trùng khi webhook gửi lại).
    - Bổ sung `POST /api/orders { action: "checkPaymentStatus", requestId }` trả về trạng thái thanh toán trực tiếp cho màn hình cảm ơn và `POST /api/admin-orders { action: "confirmPayosWebhook" }` để quản trị viên đăng ký Webhook URL chỉ bằng 1 bấm.
  - `src/admin/OrdersAdmin.jsx`: Bổ sung nút **Kết nối Webhook PayOS** ngay trên thanh công cụ *Đơn hàng*.
  - `src/components/OrderForm.jsx`, `src/components/OrderSuccessView.jsx`, `src/styles/checkout.css`: Hiển thị mã VietQR động từ PayOS (hoặc VietQR tĩnh dự phòng), bổ sung dòng *Số tiền* kèm nút *Sao chép*, nút **Tải mã QR về máy**, nút **Mở trang thanh toán PayOS**, trạng thái tự động kiểm tra mỗi 4 giây và tự chuyển sang thông báo **✓ Đã nhận thanh toán thành công!** ngay khi PayOS báo tiền về. Giữ nguyên toàn bộ điểm chọn tùy chỉnh giao diện trong Visual Builder.
  - `tests/payos.test.js`: Thêm 5 bài kiểm thử cho chữ ký PayOS, tạo mã VietQR động, webhook (sai chữ ký, gói test `123`, chuyển thiếu tiền, thanh toán đủ, gửi lặp chống trừ kho 2 lần), lùi về VietQR tĩnh khi lỗi mạng, kiểm tra trạng thái thanh toán và `confirmPayosWebhook`.
- **Kiểm tra đã chạy**: `npm run check` (313/313 unit tests gồm `tests/payos.test.js` & `tests/vercel-routing.test.js`, ESLint, Vite build, giới hạn bundle) và Playwright (`qa/bank-qr.spec.js`, `qa/checkout-policy.spec.js` tại `320px`, `390px`, `768px`, `1440px` — 20/20 bài đạt). Chưa kết nối tài khoản PayOS thật trên môi trường kiểm thử; cần cấu hình 3 biến môi trường trên Vercel rồi bấm **Kết nối Webhook PayOS** trong Admin để kích hoạt.
- **Ảnh hưởng database**: Lưu thêm trường tùy chọn `payos` (`orderCode`, `paymentLinkId`, `checkoutUrl`, `qrCode`, `bin`, `accountNumber`, `accountName`, `description`, `amount`, `status`, thông tin đối soát khi đã thanh toán) và `paidAt` trên tài liệu `orders/{requestId}`; không thay đổi cấu trúc đơn hàng cũ và không cần tạo composite index mới (truy vấn trường đơn `payos.orderCode`).

## 28/11/2026 — Thiết kế lại Tổng quan (Việc cần xử lý) và Mã quà (bổ sung Xóa mã & Kiểm tra ai đã nhập mã)

- **Lý do**: Bố cục cũ của *Việc cần xử lý* và *Mã quà* còn dàn trải, thiếu phân cấp trực quan; đồng thời quản trị viên cần thêm tính năng **Xóa mã quà** và **Xem danh sách khách hàng / đơn hàng đã nhập từng mã**.
- **Thay đổi chính**:
  - `src/admin/TodayTasks.jsx`, `src/styles/admin.css`: Chuyển *Việc cần xử lý* thành bảng vận hành 2 cột rõ ràng (*Đơn chờ xác nhận* bên trái, *Thư cần kiểm tra* bên phải) có bộ đếm nổi bật, vùng cuộn gọn, thẻ đơn hiển thị mã đơn, tên khách, tổng tiền, thời gian và nút *Gọi khách*; tách khu vực cảnh báo *Thư xác nhận bị kẹt* và *Sản phẩm sắp hết hàng* thành 2 thẻ riêng phía dưới kèm nút hướng dẫn `i`.
  - `server/orders.js`: Bổ sung `GET ?promotionUsage=<CODE>` truy vấn danh sách đơn hàng đã áp dụng mã (kèm tên khách, email, SĐT, số tiền giảm, tổng đơn, trạng thái, thời gian và tổng tiền giảm của mã) và `POST { action: "deletePromotion" }` xóa mã cùng bộ đếm lượt theo email mà vẫn giữ nguyên dữ liệu giảm giá trên các đơn cũ.
  - `src/admin/PromotionsAdmin.jsx`, `src/admin/gift-codes.css`, `src/admin/AdminApp.jsx`: Thiết kế lại giao diện 2 cột đồng bộ hệ thống Admin ORORA; bổ sung nút *Gợi ý mã ngẫu nhiên*, thanh *Tóm tắt điều kiện áp dụng* trực tiếp, tìm kiếm & lọc trạng thái (*Đang bật / Đã tắt / Hết hạn / Hết lượt*), sao chép mã 1 chạm, nút **Xóa** (có hộp thoại xác nhận) và hộp thoại **Ai đã dùng** bấm trực tiếp mã đơn để nhảy sang chi tiết đơn hàng.
- **Kiểm tra đã chạy**: `npm run check` (308/308 unit tests gồm kiểm thử `promotionUsage` & `deletePromotion`, ESLint, Vite build, giới hạn bundle) và Playwright (`qa/dashboard-tasks.spec.js`, `qa/checkout-policy.spec.js` tại `390px` & `1440px` — 10/10 bài đạt).
- **Ảnh hưởng database**: `deletePromotion` xóa tài liệu `promotions/{CODE}` và subcollection `redemptions` liên quan; không thay đổi schema hay ảnh hưởng đến lịch sử đơn hàng đã tạo.

## 28/11/2026 — Thiết kế lại giao diện khung Nhận ưu đãi ngay (Newsletter)

- **Lý do**: Sửa bố cục khung đăng ký nhận tin trước đây bị xếp chồng dọc rời rạc (ô email, checkbox đồng ý và nút đăng ký nằm thành 3 tầng ngay cả trên máy tính) và khung bao quá rộng thiếu cân đối.
- **Thay đổi chính**:
  - `src/components/Extras.jsx`, `src/styles/extras.css`, `src/styles/storefront-polish.css`: Đưa ô nhập email và nút đăng ký lên chung một hàng ngang gọn gàng trên máy tính (tự xếp dọc đầy chiều rộng trên điện thoại `≤ 720px`), tách dòng đồng ý nhận tin xuống ngay bên dưới thanh nhập; giới hạn chiều rộng khung tối đa `1040px` căn giữa với tỷ lệ đệm thoáng, viền mảnh, nền hồng kem dịu và hộp thông báo kết quả dạng thẻ rõ ràng. Giữ nguyên toàn bộ điểm chọn và tùy chỉnh chữ/màu/khung trong Visual Builder.
- **Kiểm tra đã chạy**: `npm run lint`, `npm run build` và Playwright `qa/mobile-polish.spec.js` (8/8 bài kiểm thử ở `390px` & `1440px`) đều đạt.
- **Ảnh hưởng database**: Không ảnh hưởng.

## 28/11/2026 — Tinh chỉnh nhẹ hiệu ứng & độ bóng giao diện theo phong cách Luxury Editorial

- **Lý do**: Giảm cảm giác bóng loáng và chuyển động rườm rà ở màn đầu, thẻ sản phẩm, nút bấm và lớp kính điện thoại, đồng thời giữ lại nét mềm mại đặc trưng của thương hiệu ORORA và giữ nguyên toàn bộ công tắc tùy chỉnh trong Admin Visual Builder.
- **Thay đổi chính**:
  - `src/styles/global.css`, `src/styles/mobile-glass.css`, `src/styles/mobile-shop-nav.css`: Hạ độ đậm bóng đổ toàn trang về tông mận trầm tự nhiên (`--shadow-soft` / `--shadow-lift`); làm dịu vệt sáng trên nút và khung kính mờ điện thoại; thay viền ánh cầu vồng 7 màu sang viền ánh hồng champagne tinh tế.
  - `src/styles/hero.css`: Làm chậm nhịp chảy màu cực quang trên chữ tiêu đề (`6s` → `14s`), bỏ vòng nhấp nháy bóng sáng lặp lại, giảm biên độ nhấp nhô của thẻ nổi (`-14px` → `-5px`), làm chậm vòng chữ xoay (`18s` → `32s`) và giảm nhẹ bóng nút Hero.
  - `src/components/ProductCard.jsx`, `src/styles/product.css`, `src/lib/home-animations.js`: Hạ góc nghiêng 3D thẻ sản phẩm từ `±12°` xuống `±2.5°` tinh tế, giảm zoom hover ảnh (`1.07` → `1.03`), làm dịu bóng nút mua và thu gọn biên độ trượt/phóng của hiệu ứng cuộn GSAP trên desktop.
  - `src/styles/about.css`, `src/styles/extras.css`, `src/styles/chat-button.css`, `src/styles/petals.css`: Bỏ lớp phủ bóng trắng chéo trên ảnh Giới thiệu, làm dịu nhịp nổi huy hiệu, sao lấp lánh, hiệu ứng hover thẻ (nâng nhẹ `-4px`, không xoay nghiêng thẻ/icon), dịu nền Newsletter, vòng sóng nút Chat và bóng cánh hoa.
- **Kiểm tra đã chạy**: `npm run check` (unit tests, ESLint, Vite build, giới hạn bundle) và Playwright (`qa/glass-surfaces.spec.js`, `qa/petals-icons.spec.js`, `qa/hero-stability.spec.js`, `qa/mobile-polish.spec.js` tại `390px` & `1440px`) đều đạt.
- **Ảnh hưởng database**: Không ảnh hưởng. Toàn bộ tùy chọn hiệu ứng & cánh hoa trong Visual Builder giữ nguyên cấu trúc lưu trữ.

## 28/11/2026 — Chọn sẵn ô nhận tin ở checkout

- Form đặt hàng chọn sẵn ô nhận tin sản phẩm và mã quà. Khách có thể bỏ chọn trước khi gửi. Không chuyển đổi dữ liệu hiện có.
- Kiểm thử Playwright đạt ở 390 và 1440 px cho trạng thái ban đầu và dữ liệu form sau khi bỏ chọn.

## 28/11/2026 — Nhóm người nhận theo lịch sử mua và thẻ sản phẩm trong chiến dịch

- Checkout có lựa chọn nhận tin riêng, mặc định bỏ chọn; khi khách chọn, tạo liên hệ mới cùng giao dịch đặt đơn và giữ trạng thái các liên hệ hiện có. Email admin lọc người nhận đang hoạt động theo đơn chưa hủy, kể cả đơn cũ và đơn nhiều sản phẩm; đếm trước khi xác nhận và kiểm tra lại khi gửi.
- Trình soạn chiến dịch cho tìm, chèn, sửa và sắp xếp tối đa 8 sản phẩm. Ảnh và nút dùng cùng liên kết HTTPS, có bản xem trước và nội dung cho thư văn bản. Thẻ được lưu trong thiết kế chiến dịch; không sửa dữ liệu danh mục hay chuyển đổi đơn cũ.
- 308 kiểm thử Node đạt, Playwright thao tác thẻ sản phẩm đạt ở 390 và 1440 px, build đạt. Chưa gửi thư thật.

## 28/11/2026 — Tạo mã quà và hiển thị tiền tiết kiệm

- Đổi tên mục bán hàng, xếp lại form quản trị theo chiều rộng. Checkout đặt nút áp dụng cạnh ô mã quà và hiển thị số tiền được trừ trên nền riêng. Có thể chỉnh nhãn trong Visual Builder.
- Build đạt; 8 lượt kiểm thử thao tác admin và khách hàng đạt ở 320, 390, 768 và 1440 px. Không thay đổi database.

## 28/11/2026 — Mã ưu đãi và lịch gửi chiến dịch

- Bán hàng → Mã ưu đãi quản lý giảm theo phần trăm hoặc số tiền, ngày hết hạn, đơn tối thiểu, tổng lượt và lượt mỗi email. Checkout báo mức giảm trước khi đặt. Máy chủ kiểm tra giá và ghi lượt cùng giao dịch tạo đơn. Thể hiện mã trong biên nhận, chi tiết đơn và email. Studio gợi ý mã đang dùng khi nhập mã vào thư.
- Gửi thư hỗ trợ gửi nền, hẹn giờ và hủy phần chiến dịch còn trong hàng chờ. Workflow campaigns.yml kiểm tra khoảng 5 phút một lần, cần GitHub Actions secret CRON_SECRET cùng giá trị với Vercel. API yêu cầu tác vụ đã chạy trong giờ qua trước khi nhận lịch mới.
- Thêm collection promotions và bộ đếm theo email cho đơn có mã; lịch mới lưu trong newsletterCampaigns. Không chuyển đổi dữ liệu cũ. 306 kiểm thử Node, 3 ca Playwright ở 390px, build và ESLint các file thay đổi đạt. Chưa gửi email thật.

## 28/11/2026 — Mẫu email chiến dịch giới thiệu bộ sưu tập

- Thêm mẫu cho danh sách đăng ký trong kho email. Mẫu cảm ơn mặc định ẩn mã ưu đãi chưa cấu hình. Không tự điền mã khi quản trị viên để trống.
- Khi khởi tạo kho, hệ thống bổ sung mẫu chiến dịch còn thiếu và giữ mẫu đã lưu. Không gửi thư trong quá trình cập nhật. 55 kiểm thử newsletter và HTML email đạt.

## 28/11/2026 — Tải đơn chờ xác nhận trong tổng quan

- API đơn hàng đọc dự phòng theo ngày, tối đa 50 đơn mỗi trang khi Firestore báo thiếu chỉ mục trạng thái. Tổng quan vẫn cho tải tiếp khi chưa tìm thấy đơn trong trang hiện tại và phân biệt lỗi quyền truy cập. Chỉ đọc dữ liệu.
- Đạt 30 kiểm thử API đơn hàng, kiểm thử tổng quan Playwright ở 390px và ESLint trên hai file triển khai. Chưa kiểm tra với tài khoản admin production.

## 28/11/2026 — Ẩn mặc định thanh điều hướng dưới trên điện thoại

- Có thể bật lại trong Visual Builder. Cấu hình cũ tự ẩn thanh, không cần cập nhật cơ sở dữ liệu.
- Bổ sung kiểm thử cấu hình cũ và thao tác bật/tắt trong bản xem trước.

## 28/11/2026 — Chỉnh giao nhận và chi tiết đơn từ bản xem trước

- Thêm bảng chỉnh nhãn từng dòng, tiêu đề, phông và cỡ chữ desktop/mobile cho thông tin giao nhận. Studio nhận đúng mẫu đang giao/cảm ơn kể cả khi nội dung không còn biến đơn.
- Tránh làm mới khung xem trước với cùng HTML và cuộn chuyển động khi chọn vùng chỉnh. Playwright bấm hai khối, đổi nhãn, lưu và mở lại mẫu với API giả lập đạt bốn lượt trên desktop/mobile. 12 bài kiểm tra HTML, build và lint các file sửa đạt. Không chuyển đổi database.

## 28/11/2026 — Chỉnh chữ khối mã đơn và bảng chi tiết trong Email Studio

- Bấm khối trên bản xem trước để mở mục Mã đơn hoặc Chi tiết đơn. Cho đổi nhãn, phông và cỡ chữ desktop/mobile của mã đơn và bảng sản phẩm. Dữ liệu đơn hàng vẫn lấy từ đơn thực tế.
- Build, ESLint các file sửa và 12 bài kiểm tra HTML email đạt. Tùy chọn lưu cùng thiết kế mẫu khi admin lưu, không chuyển đổi database.

## 28/11/2026 — Giữ vị trí xem trước và gộp ô soạn email

- Studio và Gửi thư dùng một ô soạn nội dung. Bảng thiết kế có nút quay về ô này. Bỏ trình sửa mã HTML; mẫu đã lưu HTML có thể chuyển sang nội dung chuẩn.
- Cập nhật bản minh họa trong cùng khung xem trước để giữ vị trí cuộn khi chỉnh kiểu nút, màu và chữ.
- Lint, build, 11 bài kiểm tra HTML và 4 lượt Playwright ở 390/1440 px đạt. Không thay đổi database.

## 28/11/2026 — Đồng bộ phông và cỡ chữ nội dung email

- Thân thư và tiêu đề phụ dùng cùng phông, tiêu đề phụ lớn hơn 4 px. Thêm nút Tiêu đề phụ / Đoạn văn để chuyển kiểu ngay tại dòng đang sửa. Chế độ xem máy tính dùng cỡ desktop ngay cả khi khung xem trước hẹp.
- Dùng chung 12 phông cho thân thư, thương hiệu và tiêu đề, mặc định Noto Serif với phông dự phòng. Giữ lựa chọn phông đã lưu. Không đổi database.
- 11 bài kiểm tra HTML thư và hai lượt Playwright desktop/mobile đạt; build đạt. Chưa xác minh trên hộp thư thật.

## 28/11/2026 — Phân biệt đơn mới và sự cố thư theo ngày trong Tổng quan

- Tách danh sách đơn chờ xác nhận theo ngày đặt và thư cần kiểm tra theo ngày ghi nhận sự cố (giờ Việt Nam). Mỗi dòng mở đúng mã đơn, hiện thời điểm và lý do. Tải thêm riêng theo từng danh sách; giữ cảnh báo thư xác nhận bị kẹt trong 50 đơn gần nhất.
- Dùng dữ liệu orderMailReview hiện có, không ghi hoặc chuyển đổi database. Không suy diễn lỗi lịch sử chưa có bản ghi kiểm tra.
- Kiểm tra tình huống 10 đơn hôm nay, 20 thư lỗi hôm qua trên desktop/mobile đạt. Kiểm tra mail-review, ESLint các file sửa và build đạt.

## 28/11/2026 — Sửa nội dung gợi ý và gửi thư theo trạng thái đơn

- Bảng Nội dung trong Studio và trình soạn cho sửa trực tiếp tiêu đề, danh sách gợi ý và lời nhắn trong thân thư. Mở mẫu giao hàng/cảm ơn sẽ đọc phiên bản đã lưu.
- Khi đơn chuyển sang shipping/completed, ghi sự kiện mailEvents cùng giao dịch đổi trạng thái và dùng mẫu hệ thống tương ứng để gửi. Lưu kết quả, cập nhật danh sách kiểm tra thư và báo admin nếu thiếu địa chỉ hoặc gửi lỗi. Không gửi hồi tố cho các đơn cũ.
- 68 bài kiểm tra đơn hàng/email và bài Playwright chỉnh nội dung đạt. Lint và build đạt. Kiểm thử dùng dịch vụ gửi giả lập, chưa gửi email cho khách thật.

## 28/11/2026 — Tối ưu tốc độ đăng ký/đặt hàng, đổi chữ nút đang xử lý, bỏ kính lỏng ở Tra cứu đơn và bổ sung nút hướng dẫn `i` trong Admin

- **Lý do**: Cải thiện trải nghiệm người dùng khi bấm đăng ký nhận tin & đặt hàng (đổi chữ nút thành *Đang đăng ký…* / *Đang đặt hàng…* và rút ngắn thời gian phản hồi BE); bỏ hiệu ứng kính lỏng trên form & hộp thoại chi tiết Tra cứu đơn hàng để đồng bộ màu nền; đồng thời bổ sung nút hướng dẫn `i` (`TranslationHelp`) ở nhiều thao tác quan trọng trong trang quản trị.
- **Thay đổi chính**:
  - `src/components/Extras.jsx`, `src/components/OrderFormFields.jsx`, `src/admin/builder/FormBuilderPanels.jsx`, `src/admin/builder/PurchaseOptionsSettings.jsx`, `src/lib/i18n.js`: Đổi nhãn đang xử lý nút nhận tin từ *Đang lưu email…* → *Đang đăng ký…* và nút đặt hàng mặc định từ *Đang gửi đơn hàng…* → *Đang đặt hàng…* (có dịch EN/JP và vẫn giữ khả năng chỉnh nhãn nút trong Visual Builder).
  - `server/request-limits.js`, `server/newsletter.js`, `server/orders.js`: Gộp kiểm tra trùng đơn (`order.get`), 2 giới hạn tần suất (IP & email) và ghi đơn/đăng ký vào **1 transaction Firestore duy nhất** (`tx.getAll`), giảm từ 6–7 lượt gọi mạng tuần tự xuống 2 lượt (giữ nguyên tiến trình gửi email & thông báo shop chạy nền qua `waitUntil` của Vercel sau khi trả phản hồi).
  - `src/styles/mobile-glass.css`, `src/styles/order-tracking.css`: Gỡ bỏ lớp kính lỏng (`backdrop-filter` / nền bán trong suốt) khỏi toàn bộ khu vực Tra cứu đơn hàng (khung tìm kiếm, thẻ danh sách, ô nhập và modal chi tiết đơn `.order-tracking-modal`), đồng bộ màu nền đục chuẩn theo biến giao diện `--tracking-card`, `--tracking-surface`, `--tracking-border` (chỉnh được trong Admin Visual Builder).
  - `src/admin/OrdersAdmin.jsx`, `src/admin/ProductsAdmin.jsx`, `src/admin/InventoryAdmin.jsx`, `src/admin/ShippingAdmin.jsx`, `src/admin/NewsletterAdmin.jsx`, `src/admin/MailTemplateLibrary.jsx`, `src/admin/ChatSettings.jsx`, `src/admin/EmailExport.jsx`: Bổ sung nút hướng dẫn `i` tại các thao tác trọng yếu (xử lý trạng thái & trừ kho đơn hàng, mã vận đơn/ghi chú nội bộ, email xác nhận & Check Outlook, ẩn/hiện & dung tích sản phẩm, cột tồn kho, phí theo khu vực, quản lý người đăng ký & lịch sử gửi, bộ 4 mẫu thư & Studio, thiết lập/kiến thức Chat AI, xuất Excel).
- **Kiểm tra đã chạy**: `npm run check` (298 unit tests gồm cả kiểm thử rate-limit 429 & replay `requestId`, ESLint, Vite build, kiểm tra giới hạn bundle) và Playwright (`qa/tracking-layout.spec.js`, `qa/glass-surfaces.spec.js`, `qa/admin-confirm.spec.js` ở `390px` & `1440px`) đều đạt. Chưa đo độ trễ thực tế sau deploy trên Vercel production.
- **Ảnh hưởng database**: Không thay đổi cấu trúc dữ liệu hay cần migrate. Các tài liệu `chatRateLimits`, `newsletterSubscribers`, `orders` giữ nguyên schema.

## 27/11/2026 — Thiết kế lại UI/UX Kho Mẫu Thư (Split Studio) và bổ sung bộ 4 mẫu chuẩn theo hành trình khách hàng

- **Lý do**: Khắc phục tình trạng khung xem trước ở tab *Mẫu Thư* vẫn bị xếp chồng xuống dưới cột nhập liệu hẹp; chuẩn hóa lại logic phân nhóm điều khiển UI/UX của trình thiết kế email theo mô hình Email Studio chuyên nghiệp (Shopify Email / Klaviyo) và tạo sẵn đủ 4 mẫu chuẩn: *Đăng ký nhận tin*, *Đã nhận đơn hàng*, *Đang giao hàng*, *Cảm ơn sau khi nhận hàng*.
- **Thay đổi chính**:
  - `src/admin/MailTemplateLibrary.jsx`, `src/styles/admin.css`: Tách *Bộ 4 mẫu chuẩn* và *Kho mẫu đã lưu* thành 2 kệ thẻ (card shelves) thoáng ở phía trên; đưa vùng soạn & thiết kế mẫu thư xuống khung **Split Studio 2 cột toàn chiều rộng** với thanh tác vụ cố định trên đầu, cột điều khiển bên trái và khung **Xem trước HTML/Text cố định song song bên phải** (không còn nằm dưới đáy form). Hỗ trợ chèn biến đơn hàng trực tiếp tại con trỏ và nhận diện mẫu gửi riêng có biến đơn hàng để xem trước với đơn minh họa.
  - `src/lib/mail-presets.js`, `server/default-mail-templates.js`, `src/lib/mail-html.js`: Tạo sẵn và tự động khởi tạo 4 mẫu chuẩn ORORA (`builtin-welcome`, `builtin-order-confirmation`, `builtin-order-shipping`, `builtin-order-thankyou`), bổ sung điều khiển bước kích hoạt trên thanh hành trình đơn hàng (`orderActiveStep: 1 | 2 | 3`) và hỗ trợ hiển thị hộp mã ưu đãi tri ân (`showCoupon`) trong thư đơn hàng. Cơ chế seed ghi nhận `seededIds` để tự động bổ sung 2 mẫu mới cho cửa hàng đã seed bản cũ mà không tạo lại mẫu quản trị viên từng xóa.
  - `src/admin/MailDesignFields.jsx`, `src/lib/mail-design.js`: Tổ chức lại bảng chỉnh giao diện thành 4 bảng phối màu sang trọng bấm-1-chạm (*ORORA Signature*, *Rose Editorial*, *Minimal Ivory*, *Midnight Luxe*) và 3 nhóm rõ ràng theo từng khu vực (*Hiển thị & Nội dung*, *Kiểu chữ & Kích thước*, *Màu sắc* kèm mã `#HEX`), mở khóa đầy đủ các khối đơn hàng cho cả mẫu gửi riêng có biến đơn hàng.
  - `src/admin/MailWriter.jsx`, `src/admin/MailOrderTokenBar.jsx`, `src/admin/MailPreviewDialog.jsx`: Gom các biến cá nhân hóa đơn hàng thành ngăn kéo phân nhóm gọn (*Khách hàng*, *Đơn hàng & Thanh toán*, *Vận chuyển & Tra cứu*), đưa mục *Khung và màu email* lên trước *Sửa mã HTML*, thêm nút nạp nhanh 3 mẫu theo giai đoạn đơn (*Đã nhận đơn*, *Đang giao hàng*, *Sau khi nhận hàng*) trong trình gửi email đơn hàng, và đồng bộ xem trước biến đơn hàng trong hộp thoại chọn mẫu.
- **Kiểm tra đã chạy**: `npm run check` (298 unit tests trong đó có kiểm thử 4 mẫu chuẩn & nâng cấp seed v1, ESLint, Vite build, kiểm tra giới hạn bundle) và Playwright `qa/admin-confirm.spec.js` trên 4 khung nhìn (`320px`, `390px`, `768px`, `1440px` — xác minh khung xem trước nằm song song bên phải cột soạn thảo ở desktop) đều đạt. Chưa gửi thư thật đến hộp thư ngoài.
- **Ảnh hưởng database**: Khi quản trị viên mở mục Email, `ensureDefaultMailTemplates` ghi thêm tối đa 2 mẫu mặc định mới (`builtin-order-shipping`, `builtin-order-thankyou`) vào `newsletterTemplates` và cập nhật mảng `seededIds` trên `newsletterSettings/libraryDefaultsSeed`. Không ghi đè cấu hình thư tự động đang dùng và không phục hồi mẫu đã xóa.

## 27/11/2026 — Nâng cấp bộ chỉnh mẫu email (Email Studio) theo từng phần và Click-to-Select

- **Lý do**: Cho phép quản trị viên chỉnh chi tiết từng phần trong email (Đầu thư, Tiêu đề, Nội dung, Các khối chuyên biệt, Nút hành động, Chân thư) gồm kiểu chữ máy tính/điện thoại, màu sắc, bật/tắt khối, định dạng văn bản giàu và bấm trực tiếp trên bản xem trước để chỉnh nhanh.
- **Thay đổi chính**:
  - `src/lib/mail-design.js`, `src/lib/mail-html.js`: Mở rộng schema `mailDesign` (tương thích ngược hoàn toàn) với 6 phông chữ nội dung, phông/cỡ chữ riêng cho Thương hiệu & Tiêu đề (máy tính/điện thoại), màu sắc riêng từng khu vực, logo ảnh/banner HTTPS, hộp mã ưu đãi, 3 ô giá trị thương hiệu, nhãn & thứ tự các khối đơn hàng, chân thư tùy chỉnh và công tắc bật/tắt từng khối; hỗ trợ định dạng nhanh an toàn (`**đậm**`, `*nghiêng*`, `==nhấn màu==`, `## tiêu đề phụ`, `> hộp nổi bật`, danh sách, kẻ ngang).
  - `src/admin/MailFormatToolbar.jsx`: Thêm thanh công cụ định dạng nhanh ngay trên ô soạn nội dung ở `MailWriter` và `MailTemplateLibrary`.
  - `src/admin/MailDesignFields.jsx`, `src/admin/MailPreviewPane.jsx`: Mở rộng thành 7 nhóm chỉnh sửa (`Khung thư`, `Đầu thư`, `Tiêu đề`, `Nội dung`, `Các khối`, `Nút hành động`, `Chân thư`) đồng bộ trực tiếp khi bấm vào từng phần trên khung Xem trước (`Click-to-Select`).
  - `src/admin/MailPreviewDialog.jsx`: Nâng cấp hộp thoại xem mẫu & lịch sử thư hiển thị giao diện HTML thật kèm nút chuyển Văn bản thuần.
  - `src/admin/MailWriter.jsx`, `src/admin/NewsletterAdmin.jsx`: Giữ nguyên thiết kế khung/màu khi bấm *Nạp mẫu chuẩn ORORA*, sửa cảnh báo thay đổi chưa lưu (`dirtyGuard`) nhận diện cả thay đổi `design` của Thư Đăng Ký.
- **Kiểm tra đã chạy**: `npm run check` (unit tests, ESLint, Vite build, bundle budget) và Playwright `qa/admin-confirm.spec.js`. Chưa gửi thử trên hộp thư sản xuất.
- **Ảnh hưởng database**: Không cần migrate. Các thuộc tính thiết kế mới lưu trong trường `design` hiện có với giá trị mặc định tương thích ngược cho mọi mẫu cũ.

## 27/11/2026 — Bố trí lại màn hình soạn thư và kho mẫu

- Đặt bản xem trước cạnh vùng soạn trên desktop. Kho mẫu hiển thị toàn bộ mẫu khi mở, cho tìm, xem trước HTML hoặc văn bản và nhân bản mẫu. Thư đơn hàng dùng dữ liệu minh họa để hiện biến trong bản xem trước.
- Thêm hoàn tác khi nạp nội dung chuẩn trong trình soạn. Không thay đổi cấu trúc database.
- Lint, build và 12 lượt Playwright tại 390/1440 px đạt. Chưa kiểm tra trên admin production.

## 27/11/2026 — Chỉnh HTML phần nội dung email

- Thêm chế độ mã nguồn ở trình soạn và kho mẫu. Xem trước và tạo thư gửi dùng chung bộ lọc HTML và biến {{content}}. Tắt chế độ vẫn giữ mã để chỉnh tiếp.
- Lưu mã cùng thiết kế của mẫu, không cần chuyển đổi database. Kiểm tra 80 bài mail/newsletter, lint, build và Playwright 390/1440 px đạt. Chưa gửi thư thật.

## 27/11/2026 — Mở rộng trình soạn email cho admin

- Chia thiết kế thành bốn phần. Cho chỉnh tên thương hiệu, dòng phụ, dòng xem trước hộp thư, font, độ đậm, căn đoạn và nút hành động. Thư đơn hàng dùng đường dẫn tra cứu hoặc hỗ trợ của đơn.
- Cho di chuyển các đoạn nội dung trong cả trình soạn và kho mẫu. Lưu các tùy chọn mới vào trường design sẵn có, không chuyển đổi dữ liệu cũ.
- 79 bài kiểm tra mail/newsletter, lint, build và kiểm tra giao diện ở 390/1440 px đạt. Chưa gửi thư vào hộp thư thật.

## 27/11/2026 — Chỉnh khung và màu thư trong admin

- Thêm bộ chỉnh nền, viền, góc, chiều rộng khung, màu nút và chữ nội dung trong Gửi thư, thư tự động và kho Mẫu Thư. Bản xem trước và thư HTML gửi đi dùng cùng cấu hình.
- Kiểm tra lint, build, 78 bài kiểm tra email/newsletter và hai lượt Playwright trên khung nhìn 390/1440 px đều đạt. Chưa gửi thư ra hộp thư thật.
- Lưu thêm trường design vào tài liệu mẫu hoặc chiến dịch khi admin lưu. Mẫu cũ dùng giao diện mặc định, không cần chuyển đổi dữ liệu.

## 27/11/2026 — Sửa chớp trang chi tiết sản phẩm ở EN và JP

- ProductDetail giữ lại sản phẩm đã dịch giữa các lần rê chuột và cuộn để tránh khởi động lại đo kích thước và hiệu ứng xuất hiện.
- Playwright desktop tái hiện lỗi ở EN/JP trước khi sửa, VI đạt. Sau sửa cả ba ngôn ngữ và bài kiểm tra zoom đều đạt. Lint và build đạt. Không thay đổi database.

## 27/11/2026 — Ưu tiên dòng thiếu bản dịch và thêm gợi ý admin

- Đưa dòng thiếu EN/JP lên trước trong Bản dịch. Thêm gợi ý cạnh thao tác khó của Bản dịch, Đơn hàng, Kiểm kho, Phí vận chuyển, Email và Thư cần xử lý.
- Build, lint và 16 lượt Playwright đạt. Không thay đổi dữ liệu.

## 27/11/2026 — Dịch phần đầu trang và danh mục

- Dịch cụm mỗi ngày mặc định trong Hero và các nhãn lọc Tất cả, Trắng Da, Dưỡng Da sang EN/JP.
- Lint, build và kiểm tra tám giá trị dịch đạt. Không thay đổi database.

## 27/11/2026 — Gọn hiệu ứng hover và chọn dung tích

- Bỏ vệt sáng rê chuột trên ảnh thẻ và nhãn nổi bị cắt ở thanh mua. Chỉ hiện dung tích ở trang chi tiết, giá vẫn cập nhật theo lựa chọn.
- Tải ảnh nội dung đầu tiên sớm hơn và bỏ hiệu ứng xuất hiện trên ảnh đó ở trang khách. Lint, build và chín lượt Playwright đạt. Không thay đổi database.

## 27/11/2026 — Làm rõ ảnh phụ trên thẻ sản phẩm

- Thẻ trang chủ chọn ảnh theo thứ tự bộ ảnh sản phẩm và dùng ảnh CDN chất lượng cao theo kích thước hiển thị. Khi rê chuột, giữ ảnh chính đến khi ảnh phụ tải xong, bỏ phóng lớn và lớp phủ sáng trên ảnh phụ.
- Lint, build và 9 lượt Playwright đạt. Không thay đổi database.

## 27/11/2026 — Chỉnh toàn bộ khối đánh giá sản phẩm

- Visual Builder cho chọn khung đánh giá, bật/tắt toàn mục và chỉnh riêng khung ngoài, khung thẻ, chữ và sao. Giữ nhãn nhận diện đánh giá minh họa.
- Lint, build và bốn lượt kiểm tra preview đạt. Không ghi dữ liệu sản xuất.

## 27/11/2026 — Thanh mua nhanh và đánh giá trong Builder

- Dùng nền đục cho thanh mua nổi để nội dung bên dưới không xuyên qua. Visual Builder hỗ trợ chọn đánh giá và chỉnh tiêu đề, kiểu chữ, khung thẻ.
- Lint, build và bảy lượt Playwright đạt, một lượt cấu hình desktop bỏ qua bài dành cho mobile. Không thay đổi dữ liệu sản xuất.

## 27/11/2026 — Gỡ file hướng dẫn nhân viên khỏi repo

- **Lý do**: Tài liệu hướng dẫn quản trị nội bộ chỉ cần xuất file Excel gửi nhân viên, không lưu trong repo mã nguồn.
- **Thay đổi chính**:
  - Xóa `docs/HUONG-DAN-QUAN-TRI-ADMIN.md` và `docs/HUONG-DAN-QUAN-TRI-ADMIN.xlsx` khỏi repo (giữ bản xuất Excel ngoài repo để người dùng tải trực tiếp).
- **Kiểm tra đã chạy**: Kiểm tra `git status` sạch, không ảnh hưởng mã nguồn hay build.
- **Ảnh hưởng database**: Không ảnh hưởng.

## 27/11/2026 — Sửa lỗi chức năng, đồng bộ UI/UX và mở rộng danh mục cho Bản dịch

- **Lý do**: Khắc phục lỗi không xóa được bản dịch đã lưu, tránh nháy tiếng Việt khi tải trang EN/JP, loại bỏ nơi chỉnh bản dịch trùng lặp ở Visual Builder, bổ sung dịch Danh mục sản phẩm, tránh giới hạn 500 document/transaction và đồng bộ giao diện/nội dung theo thiết kế Admin ORORA.
- **Thay đổi chính**:
  - `src/admin/TranslationAdmin.jsx`: Cho phép xóa trắng ô EN/JP (và thêm nút "Xóa về mặc định") để gỡ bản dịch đã lưu và kích hoạt nút Lưu; đọc và lưu bản dịch cho `settings/productCategories` kèm bộ lọc khu vực "Danh mục sản phẩm"; chia transaction lưu theo từng document theo lô 5 mục thay vì gộp 1 transaction lớn; thêm thanh tiến độ dịch EN/JP, huy hiệu trạng thái từng dòng (`EN ✓ / Tự động / —`, `JP ✓ / Tự động / —`), placeholder gợi ý bản dịch tự động từ từ điển, đổi nhãn lọc thành "Chưa có bản dịch EN/JP" và phân biệt thông báo lỗi (`.admin-error`) với thành công (`.admin-success`).
  - `src/admin/PhraseTranslationForm.jsx`: Cho phép xóa trắng một ngôn ngữ khi sửa cụm từ, bổ sung nút **Xóa** cụm từ đã lưu khỏi `phraseOverrides`, đồng bộ nhãn `EN`/`JP` và kiểu thông báo lỗi/thành công.
  - `src/admin/translations.css`: Bọc panel trong `.admin-card`, thay toàn bộ mã màu cứng sang token `admin-theme.css` và bổ sung kiểu hiển thị thanh tiến độ, huy hiệu trạng thái, nút xóa.
  - `src/lib/home-shell.js`: Đưa `translations`, `phraseOverrides` và các mục `translationSheet` thuộc phần khung đầu trang (Navbar/Hero/Marquee) vào `/api/storefront-shell` để loại bỏ hiện tượng nháy tiếng Việt khi khách tải lại trang ở EN/JP.
  - `src/lib/translation-rows.js`: Chuyển đường dẫn vị trí (`row.where`) sang tiếng Việt thân thiện (loại bỏ `@uuid` và tên biến kỹ thuật) nhưng giữ nguyên hoàn toàn `row.key` để tương thích dữ liệu và file Excel cũ.
  - `src/lib/live-home-client.js`, `src/hooks/useCategories.js`: Truyền kèm `translationSheet` của `settings/productCategories` để áp dụng bản dịch danh mục tùy chỉnh trước khi fallback sang từ điển.
  - `src/admin/builder/LanguageSwitcherSettings.jsx`, `src/admin/AdminApp.jsx`: Gỡ form nhập câu dịch cũ trùng lặp trong Visual Builder, thống nhất nhãn `Tiếng Nhật (JP)` và thêm nút chuyển thẳng sang mục **Bản dịch** (qua sự kiện `orora-admin-navigate`, vẫn giữ cảnh báo thay đổi chưa lưu).
- **Kiểm tra đã chạy**: `npm run check` (293/293 unit test đạt, ESLint 0 lỗi/0 cảnh báo, Vite build và giới hạn bundle đạt), Playwright `qa/translation-admin.spec.js` (12/12 lượt trên 4 kích thước màn hình `320px/390px/768px/1440px` đạt). Chưa ghi trực tiếp trên Firestore sản xuất.
- **Ảnh hưởng database**: Không cần migrate. Chỉ có thể lưu thêm trường `translationSheet` (tùy chọn) trên document `settings/productCategories` khi quản trị viên dịch danh mục.
## 27/11/2026 — Thiết kế lại khu vực Bản dịch

- Chia nội dung website và cụm từ thành hai tab. Thêm thống kê thiếu bản dịch, lọc khu vực, danh sách cụm đã lưu có tìm kiếm và sửa trực tiếp.
- Lint, build và tám lượt Playwright đạt. Không cần chuyển đổi dữ liệu.

## 27/11/2026 — Dịch theo cụm từ

- Admin có thể lưu câu tiếng Việt và bản EN/JP vào cấu hình trang chủ. Website đối chiếu nguyên cụm văn bản khi khách đổi ngôn ngữ và khi nội dung xuất hiện sau.
- Build, lint và tám lượt Playwright đạt. Chưa ghi thử trên dữ liệu sản xuất.

## 27/11/2026 — Tải lại bản dịch trong admin

- Thêm nút đọc bản dịch mới nhất từ máy chủ. Hỏi trước khi bỏ sửa đổi chưa lưu và chỉ xóa bản nháp sau khi tải thành công.
- Lint và bốn lượt Playwright đạt với dữ liệu máy chủ giả lập. Không thay đổi database.

## 27/11/2026 — Bổ sung nội dung đa ngôn ngữ

- Thêm nhãn tab kỹ thuật và hướng dẫn, địa chỉ, tiêu đề và CTA vào bảng dịch nếu đã nhập. Bổ sung EN và JP cho trình xem ảnh và các nhãn trang chính sách.
- Lint và build đạt. Không ghi dữ liệu sản xuất.

## 27/11/2026 — Thu gọn form bản dịch

- Admin hiển thị tám câu mỗi trang, tìm kiếm không dấu, lọc theo ngôn ngữ thiếu hoặc bản nháp. Chỉ mở trình sửa của câu được chọn.
- Lint, build và bốn lượt Playwright kiểm tra phân trang, lọc, giữ bản nháp và chiều rộng đều đạt. Không thay đổi database.

## 27/11/2026 — Chọn VI / EN / JP

- Bật chuyển ngôn ngữ trên thanh điều hướng và menu điện thoại, dùng mã ja cho tiếng Nhật và hiển thị JP. Khôi phục lựa chọn đã lưu.
- Build và 8 lượt Playwright trên bốn chiều rộng đạt. Không thay đổi database.

## 27/11/2026 — Tải bảng dịch hiện tại

- Admin đọc lại trang chủ và sản phẩm từ máy chủ khi xuất Excel. Hỗ trợ sửa, nhập và lưu cả tiếng Anh lẫn tiếng Nhật, đọc được file cũ bốn cột.
- Build, lint và kiểm tra đọc 219 dòng song ngữ đạt. Chưa thử ghi trên database thật.

## 27/11/2026 — Biên tập bản dịch bằng Excel

- Admin Bản dịch đọc nội dung trang chủ và sản phẩm, nhập hoặc xuất Excel, cho sửa tiếng Anh và lưu sau khi kiểm tra nội dung gốc. Ghi bản dịch riêng khi quản trị viên bấm lưu.
- Build và lint đạt. Đã đọc lại 219 dòng từ file Excel xuất cho nội dung công khai và kiểm tra khóa khối khi đổi thứ tự. Chưa thử ghi lên database thật.

## 27/11/2026 — Chạm để phóng to và chọn ảnh phụ

- Ảnh trong nội dung chi tiết mở với mức phóng to 2× quanh điểm chạm và đóng khi chạm lại. Ảnh phụ mờ đổi ảnh chính ngay khi chọn.
- Lint, build và tám lượt Playwright trên bốn chiều rộng đều đạt. Thao tác chạm được giả lập. Không thay đổi database.

## 27/11/2026 — Thao tác với ảnh nội dung sản phẩm

- Trình xem ảnh trong nội dung bỏ nút ×, thêm Lưu ảnh và Chia sẻ liên kết ảnh. Chạm nền hoặc dùng Escape để đóng.
- Lint, build và bốn lượt Playwright kiểm tra tải ảnh, gọi API chia sẻ giả lập và thu phóng đều đạt. Không thay đổi database.

## 27/11/2026 — Hiển thị mục chi tiết và vuốt ảnh phụ

- Visual Builder thêm công tắc cho ảnh phụ, mã, mô tả ngắn, thông tin chi tiết, đánh giá và thẻ slogan. Cấu hình cũ mặc định vẫn hiển thị.
- Vuốt ngang dải ảnh phụ để chuyển nhóm ảnh, chạm ảnh để chọn. Kiểm tra Playwright trên bốn chiều rộng và build thành công. Không cần chuyển đổi dữ liệu.

## 27/11/2026 — Tối giản trình xem ảnh sản phẩm

- Bỏ tiêu đề hiển thị, số thứ tự, thanh zoom và hướng dẫn trong ProductImageLightbox. Chạm trực tiếp để đổi mức thu phóng.
- Playwright kiểm tra ảnh tăng gấp đôi và đóng bằng Escape ở bốn chiều rộng, cả bốn lượt đạt. Không thay đổi database.

## 27/11/2026 — Sửa thao tác phóng to ảnh sản phẩm

- Ảnh vừa khung theo cả chiều rộng và chiều cao. Khi phóng to, trình xem giữ điểm đang chạm và cho kéo để xem chi tiết.
- Playwright kiểm tra kích thước ảnh thực tế ở mức 150%.

## 27/11/2026 — Xem lớn ảnh trong nội dung chi tiết sản phẩm

- Mở ảnh của các khối nội dung bằng trình xem ảnh sản phẩm hiện có. Dùng tên mô tả của ảnh cho nút mở và hộp thoại. Visual Builder giữ thao tác chọn khối để chỉnh sửa.
- Kiểm tra mở ảnh, phóng to, đóng bằng Escape và trả focus về ảnh. 16 lượt Playwright trên bốn chiều rộng đạt, lint các tệp sửa và build thành công. Không thay đổi database.

## 27/11/2026 — Khắc phục lỗi Chromium và kiểm tra lại WebKit

- Visual Builder cho phép chọn phần tử trong liên kết preview và mở bảng chỉnh trên màn hình nhỏ. Khôi phục viền focus của ô chat, lề giỏ hàng, cỡ chữ ô số lượng và thu gọn thanh mua nhanh ở 320 px.
- Đồng bộ các bài Playwright với tên dung tích kèm giá, cấu hình Zalo, xác nhận bỏ bản nhập, các chế độ preview, menu admin và hình học thực tế của hiệu ứng giỏ hàng.
- Đã chạy npm run check, 10 bài WebKit iOS của CI, kiểm tra giá preview trên cả bốn kích thước và chạy lại luồng checkout ở 320 px. Không thay đổi database.

## 27/11/2026 — Thư cần xử lý trong admin

- Gom thư xác nhận đơn, chào mừng và thông báo cửa hàng mới vào hai bộ sưu tập Firestore orderMailReview và newsletterMailReview, dùng quyền admin theo từng nguồn.
- Menu hiện số thư cần xử lý. Admin có thể chọn nhiều dòng hoặc chọn theo bộ lọc, đối chiếu Outlook và mở trang vận hành liên quan.
- Vercel Cron chạy hằng ngày (08 giờ Việt Nam), mỗi lượt tối đa 30 thư đến hạn cho mỗi nguồn. Cần CRON_SECRET và quyền Microsoft Graph đọc hộp thư. Bản ghi cũ tiếp tục tra ở lịch sử hiện có.
- Lint, build và 290 kiểm thử đạt. Chưa chạy cron hoặc đối chiếu Outlook trên production.

## 27/11/2026 — Báo cho cửa hàng khi có đơn hoặc đăng ký nhận tin mới

- API đặt đơn và đăng ký nhận tin gửi email nội bộ qua Microsoft khi vừa tạo bản ghi. Thư chứa liên kết đến khu vực xử lý trong admin. Có thể chọn hộp thư nhận qua STORE_NOTIFICATION_EMAIL.
- Ghi kết quả gửi tại storeNotification trên bản ghi tương ứng trong Firestore. Yêu cầu trùng và lần thử lại gửi thư chào mừng không phát sinh thông báo mới.
- 289 kiểm thử đạt, lint và build thành công. Chưa kiểm tra nhận thư qua hộp thư thật.

## 27/11/2026 — Tìm đơn, xóa danh mục và thư xác nhận

- Sửa lỗi tìm mã đơn khớp nhầm số điện thoại trong OrdersAdmin.
- Visual Builder hiển thị số sản phẩm trước khi xóa danh mục và đưa chúng về Chưa phân loại trong cùng giao dịch. Việc gán danh mục cập nhật assignmentVersion trên settings/productCategories để phát hiện cập nhật đồng thời. Danh mục trên 499 sản phẩm cần chuyển bớt trước khi xóa.
- Thư xác nhận dùng chung hướng dẫn với bản xem trước. Khi tắt tra cứu, liên kết mở email hỗ trợ với mã đơn trong tiêu đề. MailWriter cho thử cả hai trạng thái.
- Đã chạy lint, 289 kiểm thử và build thành công. Chưa gửi email hoặc thao tác trên Firestore thật.

## 27/11/2026 — Khắc phục toàn bộ lỗi Mức độ Cao & Trung bình sau rà soát toàn diện (Backend, Visual Builder, Admin & Storefront)

- **Lý do**: Thực hiện khắc phục toàn bộ các vấn đề mức độ Cao (H1–H6) và Trung bình (M1–M6) phát hiện trong đợt `/review` tổng thể trên nhánh `main` (`7f64a48`).
- **Thay đổi chính**:
  - **Backend, Tồn kho & Doanh thu (`server/orders.js`, `server/inventory.js`)**:
    - Bảo vệ tổng doanh thu theo ngày (`server/orders.js`): chỉ cộng/trừ delta vào `siteAnalyticsDaily/{day}` khi ngày đó đã có `revenueTracked === true`, tránh ghi đè làm mất doanh thu các đơn cũ khi đơn COD ngày cũ đổi trạng thái thanh toán hoặc bị hủy.
    - Giải phóng đúng `reserved` trên kho gốc từ `reservedTargets` kể cả khi chốt đơn (`paid`/`shipping`) sau lúc admin mới khởi tạo tồn kho theo dung tích (`server/inventory.js`), chấm dứt rò rỉ `reserved`.
  - **Admin, Đơn hàng & Email (`src/admin/OrdersAdmin.jsx`, `src/lib/mail-html.js`, `src/admin/MailWriter.jsx`, `src/lib/api.js`, `src/admin/builder/SharedBuilderPanels.jsx`)**:
    - Chuẩn hóa bộ lọc tìm đơn ở client (`OrdersAdmin.jsx`: bỏ dấu tiếng Việt, chuẩn hóa `+84`/`84`, tìm trên toàn bộ `order.items`) để không ẩn mất kết quả tìm trên máy chủ; bọc chống CSV formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`) khi xuất CSV đơn hàng.
    - Hỗ trợ `bankCode` (mã BIN ngân hàng) trong `renderOrderEmailHtml` và nạp `bankInfo` thật trong `MailWriter.jsx` để bản xem trước email đơn chuyển khoản hiển thị đúng STK & VietQR.
    - Bổ sung `deleteCategory` trong `src/lib/api.js` và nút xóa danh mục có xác nhận trong Visual Builder (`CategoriesBuilderPanel`).
  - **An toàn & Độ khớp Visual Builder (`src/admin/builder/VisualBuilder.jsx`, `src/admin/builder/builder-updaters.js`, `src/admin/builder/PreviewFrame.jsx`, `src/admin/builder/home-model.js`, `src/components/Extras.jsx`, `src/components/Hero.jsx`, `src/styles/hero.css`, `src/components/About.jsx`)**:
    - Bảo toàn `purchaseOptions` (STK ngân hàng, VietQR, nhãn checkout/biên nhận), kiểu Slogan, `navStyles.cart` và `navStyles.surfaces` khi bấm `Khôi phục mặc định mục này` ở `Chi tiết SP` hoặc `Navbar`.
    - Sửa rơi thay đổi ở 3 nhóm thiết lập `purchaseOptions`, `trustStrip`, `recentlyViewed` trong `builder-updaters.js`; mở lại thông báo lưu thành công trên thanh công cụ Visual Builder; chặn điều hướng `<Link>` trong `PreviewFrame` ở pha capture để không văng khỏi `/admin`; sửa `mergeNestedStyle` giữ nguyên giá trị boolean/string ngoài mặc định.
    - Gắn `reviewCardStyle(fs.card)` lên thẻ `.feature-card` (`Extras.jsx`), giữ nguyên khoảng trắng & màu chữ tùy chỉnh trên tiêu đề `Hero` (`Hero.jsx`, `hero.css`), bổ sung `textTransform` và `--mobile-font-size` ở `About.jsx`, đồng bộ `navStyles` + `sectionVisibility` vào preview `Collection`.
  - **Storefront, Công tắc hiển thị, Tìm kiếm & Checkout (`src/components/Navbar.jsx`, `src/components/MobileShopNav.jsx`, `src/components/Footer.jsx`, `src/components/PolicyPage.jsx`, `src/components/OrderSuccessView.jsx`, `src/components/ProductDetail.jsx`, `src/components/AddressSelect.jsx`, `src/lib/catalog-filters.js`, `src/components/Collection.jsx`, `src/components/OrderFormFields.jsx`, `src/components/OrderForm.jsx`)**:
    - Đồng bộ công tắc tắt `ordertracking` tại cả 5 điểm vào (`Navbar`, `MobileShopNav`, `Footer`, `PolicyPage`, biên nhận `OrderSuccessView`); đồng bộ công tắc `categories` trên dropdown `Navbar`; đồng bộ công tắc `policies` trên `.product-trust-strip` và `shoplinks` trên preview `ProductDetail`.
    - Thêm `tabIndex={-1}` cho các tùy chọn trong `AddressSelect` để không kẹt phím `Tab`; đồng bộ tìm theo `description` và giữ `?q=` giữa `NavbarQuickSearch` và `Collection`; bổ sung kiểm tra `pattern`/`onBlur` cho SĐT khôi phục từ nháp, khóa checkbox ghi nhớ trong preview và xóa đúng `startVariantId` khỏi giỏ khi đổi dung tích trong checkout.
- **Kiểm tra đã chạy**:
  - `npm run check`: toàn bộ 287/287 unit test đạt, ESLint 0 lỗi, Vite build & ngân sách bundle đạt.
- **Ảnh hưởng database**: Không thay đổi schema hay dữ liệu Firestore; bổ sung thao tác xóa danh mục trong `settings/productCategories`.

## 26/11/2026 — Khắc phục 4 vấn đề ưu tiên cao: Chống mời chuyển khoản trùng trong email, làm rõ chỉ số thống kê, ghi nguyên tử analytics & khung chờ ngay khi mở thẳng trang sản phẩm

- **Lý do**: Xử lý triệt để 4 phát hiện ưu tiên cao sau kiểm toán thực tế trên email xác nhận đơn, dashboard thống kê, luồng ghi Firestore analytics và tải trực tiếp trang chi tiết sản phẩm.
- **Thay đổi chính**:
  - **Email xác nhận đơn & VietQR (`src/lib/mail-html.js`, `src/lib/vietqr.js`, `tests/mail-html.test.js`)**:
    - `renderBankTransferBlock`: khi đơn chuyển khoản đã `paymentStatus === "paid"`, chỉ hiển thị thẻ xanh **Đã nhận thanh toán** (tuyệt đối không hiện STK/QR hay mời chuyển tiền lại khi admin gửi lại email).
    - Khi đơn chưa chốt tổng tiền (`totalAmount == null` hoặc `<= 0`), hiển thị thông báo chờ ORORA xác nhận tổng tiền trước khi chuyển khoản; yêu cầu `amount > 0` trong `vietQrUrl` để không bao giờ tạo mã QR bỏ trống số tiền.
    - Chỉ hiển thị STK & QR khi đơn còn phải thu, có tổng tiền hợp lệ và đủ tên ngân hàng, STK, chủ tài khoản.
  - **Làm rõ chỉ số Dashboard Thống kê (`src/admin/AnalyticsDashboard.jsx`)**:
    - Đổi nhãn KPI `"Khách truy cập"` thành **`Tổng lượt khách theo ngày`** (ghi rõ cộng theo từng ngày, có thể lặp qua nhiều ngày) và `"Tỷ lệ chuyển đổi"` thành **`Đơn đã thanh toán / lượt khách theo ngày`** (ghi chú rõ phụ thuộc thời điểm thu tiền, đặc biệt với COD).
  - **Ghi nguyên tử sự kiện Analytics (`server/analytics.js`, `tests/analytics.test.js`)**:
    - Đưa toàn bộ dấu chống trùng (`siteAnalyticsEvents`), dấu khách (`siteAnalyticsVisitors`), bộ đếm ngày (`siteAnalyticsDaily`) và bộ đếm sản phẩm (`siteAnalyticsProducts`) vào **cùng một `db.runTransaction(...)`** để không bao giờ xảy ra lệch số giữa hai bảng khi lỗi giữa chừng.
    - Bổ sung unit test mô phỏng lỗi giữa transaction rồi gửi lại cùng `eventId`, xác nhận cả hai bảng chỉ cộng đúng 1 lần.
  - **Khung chờ tức thì khi mở thẳng URL sản phẩm (`src/App.jsx`, `src/styles/global.css`)**:
    - Thêm `ProductRouteLoading` (khung chờ ảnh, ảnh phụ, tiêu đề, giá, mô tả, nút mua) và hiển thị ngay trên route `/product/:id` trong lúc `home.loading` lẫn `<Suspense>` fallback; bổ sung `.sr-only` vào `global.css` để không lộ chữ trợ năng.
- **Kiểm tra đã chạy**:
  - `npm run check`: 287/287 unit test đạt (gồm 2 kịch bản mới cho email QR/đã thanh toán và retry transaction analytics), ESLint 0 lỗi, Vite build & ngân sách bundle đạt.
- **Ảnh hưởng database**: Không thay đổi schema hay dữ liệu hiện có; mọi lượt ghi sự kiện analytics từ nay thực thi nguyên tử trong 1 transaction Firestore.

## 26/11/2026 — Đưa toàn bộ Thiết lập dùng chung & Cửa hàng vào Visual Builder, vẽ lại Thống kê thực tế và giữ nguyên chữ người dùng nhập

- **Lý do**: Chủ website yêu cầu đưa 2 mục Cửa hàng (`Kênh mua & thanh toán`, `Tra cứu đơn hàng`) cùng toàn bộ `Thiết lập dùng chung` (`Cam kết & chính sách`, `Danh mục`, `Slogan`, `Chọn theo nhu cầu`, `FAQ sản phẩm`) vào Visual Builder để chỉnh đầy đủ (nội dung, form, kiểu chữ, khung, bật/tắt) kèm xem trước trực tiếp; vẽ lại trang Thống kê & biểu đồ cho hợp lý; và không tự động dịch tiếng Anh sang tiếng Việt cho các nhãn người dùng tự nhập.
- **Thay đổi chính**:
  - **Tắt tự động dịch nhãn người dùng nhập (`src/lib/i18n.js`)**:
    - Gỡ bỏ bảng `vietnameseNavLabels` trong `navigationLabel` để khi ngôn ngữ là tiếng Việt (`vi`), mọi nhãn người dùng tự nhập (kể cả tiếng Anh như `Home`, `Products`, `About Us`, `Story`, `Contact`, `Cart`, `Discover`, `Scroll`, `Track Order`...) được giữ nguyên đúng ký tự đã nhập.
  - **Đưa toàn bộ Thiết lập dùng chung & Cửa hàng vào Visual Builder (`src/admin/builder/SharedBuilderPanels.jsx`, `src/admin/builder/VisualBuilder.jsx`, `src/lib/page-sections.js`, `src/admin/builder/save-sections.js`, `src/admin/builder/useBuilderDraft.js`)**:
    - Thay thẻ thông báo tạm của `Chọn theo nhu cầu` (`productneeds`) và `FAQ sản phẩm` (`productfaq`) bằng bộ chỉnh đầy đủ ngay trong Visual Builder (nội dung, thêm/sửa/xóa/đảo thứ tự mục, gán sản phẩm, kiểu chữ, khung/nền, công tắc bật/tắt).
    - Bổ sung 5 mục mới vào Visual Builder kèm xem trước trực tiếp trên khung Desktop/Tablet/Mobile: **Slogan sản phẩm** (`productslogan`), **Cam kết & chính sách** (`policies` — xem trước cả dải cam kết và 3 mục trang `/chinh-sach`), **Danh mục sản phẩm** (`categories`), **Kênh mua & thanh toán** (`shoplinks`), và **Tra cứu đơn hàng** (`ordertracking` — xem trước trực tiếp khung tìm kiếm + chi tiết đơn, chỉnh đầy đủ nội dung trang, nội dung kết quả, kiểu chữ và màu khung).
    - Đồng bộ hoàn toàn với Undo/Redo, Draft Guard và nút `Lưu tất cả`.
  - **Vẽ lại trang Thống kê & biểu đồ (`src/admin/AnalyticsDashboard.jsx`, `src/styles/admin.css`)**:
    - Gỡ bỏ `chartDisplaySeries` (không chèn số liệu minh họa vào biểu đồ live), hiển thị 100% dữ liệu thực tế.
    - Nâng cấp 6 thẻ KPI có chỉ số phụ (Doanh thu & TB/đơn AOV, Đơn thanh toán & số ngày có đơn, Lượt xem & TB/ngày, Khách truy cập & lượt xem/khách, Lượt bấm SP & CTR %, Tỷ lệ chuyển đổi).
    - Vẽ lại biểu đồ **Doanh thu theo ngày** sang dạng **biểu đồ cột (Bar Chart)** với trục Y chia bước đẹp (`niceCeiling`), tooltip hiển thị ngày, doanh thu, số đơn và TB/đơn.
    - Vẽ lại biểu đồ **Lượt truy cập & tương tác** với 3 đường (`Lượt xem`, `Khách/ngày`, `Bấm sản phẩm`) kèm **nút chú giải tương tác bật/tắt từng đường**.
    - Nâng cấp bảng Top sản phẩm (huy hiệu hạng `#1–#3`), bảng số liệu từng ngày (hàng Tổng cộng `<tfoot>`, căn số `tabular-nums`), nút **Xuất CSV thống kê** (UTF-8 BOM, chống CSV formula injection) và trạng thái tải skeleton.
- **Kiểm tra đã chạy**:
  - `npm run check`: 285/285 unit test đạt (gồm 2 kịch bản mới trong `tests/page-sections.test.js`), ESLint 0 lỗi, Vite build & ngân sách bundle đạt.
  - Playwright (`qa/visual-builder-focus.spec.js` tại `width-390` và `width-1440`): 6/6 đạt (kịch bản 1 ở 390px đạt khi chạy lại sau cold-start Vite).
- **Ảnh hưởng database**: Không thay đổi schema, security rules hay dữ liệu Firestore hiện có; các mục mới trong Visual Builder đọc và ghi vào đúng các khóa sẵn có trên `settings/home` (`productSlogan`, `productPolicies`, `policyPageContent`, `shopLinks`, `orderTrackingText`, `productNeeds`, `productFaq`) và `settings/productCategories`.

## 26/11/2026 — Thiết lập chuẩn mẫu email HTML cao cấp cho Thư Đăng Ký & Thư Xác Nhận Đơn Hàng (kèm VietQR & xem trước trực tiếp)

- **Lý do**: Chủ website yêu cầu thiết lập thư đăng ký nhận tin và thư xác nhận đơn hàng theo form chuẩn, sang trọng đồng bộ nhận diện ORORA.
- **Thay đổi chính**:
  - **Bộ dựng email HTML chuẩn thương hiệu (`src/lib/mail-html.js`, `src/lib/vietqr.js`)**:
    - Thiết kế bố cục email dạng bảng (table-based responsive), inline CSS tương thích Gmail/Outlook/Apple Mail, có preheader ẩn và thoát mã HTML chống XSS toàn bộ dữ liệu động.
    - **Thư đăng ký (`renderWelcomeEmailHtml`)**: Header nền mận tím `#3a1526` viền hồng ánh kim kèm wordmark `ORORA`, huy hiệu `Chào mừng thành viên mới`, nội dung tùy biến từ admin (hỗ trợ đoạn văn, danh sách gạch đầu dòng, tự động gắn liên kết an toàn), khối 3 giá trị thương hiệu, nút CTA `Khám phá bộ sưu tập ORORA` và chân trang có liên kết `Hủy đăng ký nhận tin` đồng bộ header RFC 8058.
    - **Thư xác nhận đơn hàng (`renderOrderEmailHtml`)**: Thẻ mã đơn hàng, ngày đặt (giờ Việt Nam), huy hiệu trạng thái thanh toán, thanh tiến trình 3 bước (`1. Đã tiếp nhận ✓` → `2. Xác nhận & đóng gói` → `3. Giao hàng tận nơi`), bảng chi tiết nhiều sản phẩm (tên, phân loại, số lượng, thành tiền), tổng kết tạm tính/phí giao/tổng thanh toán, khối thông tin giao nhận (kèm mã vận đơn `trackingCode` nếu có), khối **Chuyển khoản & mã VietQR động** (dùng chung `resolveBank`/`vietQrUrl` trong `src/lib/vietqr.js`, tự đọc thông tin ngân hàng từ cấu hình `settings/home` khi khách chọn chuyển khoản) và nút CTA `Tra cứu trạng thái đơn hàng`.
  - **Nâng cấp mẫu mặc định & gửi đa định dạng (`server/newsletter-content.js`, `server/order-mail.js`, `server/newsletter-admin.js`, `server/microsoft-smtp.js`, `server/microsoft-mail.js`, `src/lib/template-kinds.js`)**:
    - Cập nhật `DEFAULT_WELCOME` và `DEFAULT_ORDER_MESSAGE` theo văn phong chuẩn thương hiệu; bổ sung biến `{{trackingCode}}` (Mã vận đơn).
    - Nâng cấp SMTP (`microsoft-smtp.js`) gửi chuẩn `multipart/alternative` (cả `text` và `html`) và Graph fallback (`microsoft-mail.js`) hỗ trợ `contentType: "HTML"`; áp dụng luôn cho tính năng `Gửi thử` trong Admin. Giữ nguyên `mailEvents` chỉ lưu `subject`/`text` để không phình dung lượng Firestore.
  - **Xem trước trực tiếp trong Admin (`src/admin/MailWriter.jsx`, `src/styles/admin.css`)**:
    - Thêm khung xem trước email HTML trong iframe sandbox (`HTML · Máy tính`, `HTML · Điện thoại 390px`, `Văn bản thuần`), nút chèn nhanh `{{trackingCode}}` và nút `Nạp mẫu chuẩn ORORA` (nạp nhanh văn bản chuẩn mà không tự ghi đè cấu hình đã lưu cho tới khi bấm Lưu).
- **Kiểm tra đã chạy**:
  - `npm run check`: toàn bộ unit test đạt (gồm 4 kịch bản mới trong `tests/mail-html.test.js`), ESLint 0 lỗi, Vite build & ngân sách bundle đạt (0 byte tăng thêm cho bundle trang chủ).
  - Playwright (`qa/admin-appearance.spec.js --grep "email workflows"` tại `width-390` và `width-1440`): 2/2 đạt.
- **Ảnh hưởng database**: Không thay đổi schema, security rules hay dữ liệu Firestore hiện có; các mẫu thư đã lưu trong `newsletterSettings` và `newsletterTemplates` vẫn tương thích hoàn toàn và tự động được bọc trong khung email HTML chuẩn ORORA khi gửi.

## 26/11/2026 — Thanh toán, freeship, danh mục và vận hành

- Tạo VietQR ngay trên thiết bị từ mã BIN đã chọn. Admin xem trước bằng cùng bộ tạo mã với khách. Dùng tạm thông tin pháp nhân theo chủ cửa hàng, chỉ hiển thị số liệu thương hiệu có nguồn, Việt hóa các nhãn điều hướng mẫu và bổ sung hướng dẫn chọn sản phẩm.
- Miễn phí tại khu vực phục vụ khi tạm tính lớn hơn 400.000 đ. Giỏ hàng, checkout, API đơn hàng, cam kết và trang chính sách dùng chung cấu hình. Admin có thể đổi ngưỡng.
- Phân trang hàng đợi đơn theo trạng thái, quét hết kho theo lô, đo số tài liệu báo cáo và tránh quét những khoảng ngày đã tổng hợp. Danh mục công khai đi qua API; bộ rules mới yêu cầu admin khi đọc trực tiếp collection sản phẩm.
- Bổ sung workflow backup có thể kích hoạt qua OIDC, diễn tập khôi phục emulator và kiểm tra WebKit iOS trong CI. Không di chuyển dữ liệu production.
- Kiểm tra cục bộ: 279 unit test đạt; ESLint, build, bundle đạt; 44 ca Chromium về mua hàng/admin và 2 ca QR đạt, 8 ca WebKit iOS đạt. Khôi phục đơn và nhật ký mẫu đạt. Hai ca Storage emulator cho tài khoản admin thành viên bị từ chối, đã tái hiện cả trên main trước thay đổi. Chưa xác minh quyền lưu ảnh, cấu hình ngân hàng, backup và Firestore Rules trên production.

## 26/11/2026 — Nâng cấp toàn diện A→Z: Storefront, Checkout VietQR, SEO/Bảo mật, Backend Tồn kho/Mã đơn & Admin/Visual Builder

- **Lý do**: Thực hiện toàn bộ các cải tiến và sửa lỗi từ đợt rà soát tổng thể A→Z (giao diện, trải nghiệm mua hàng, SEO, bảo mật, tồn kho/mã đơn, vận hành đơn hàng và Visual Builder).
- **Thay đổi chính**:
  - **Hạ tầng, SEO & Bảo mật (`vercel.json`, `server/sitemap.js`, `src/components/Seo.jsx`)**:
    - Bổ sung `/chinh-sach` vào sitemap động và gắn security headers chuẩn (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Strict-Transport-Security`).
    - Giữ đúng ngôn ngữ đang chọn (`useLocale()`) trên `document.documentElement.lang` thay vì cố định `"vi"`.
  - **Storefront UI/UX, A11y & Chuyển đổi (`src/hooks/useHeroFonts.js`, `src/components/Navbar.jsx`, `src/components/ProductCard.jsx`, `src/components/Collection.jsx`, `src/components/ProductDetail.jsx`, `src/components/ProductPurchaseSelection.jsx`, `src/components/ShopCart.jsx`, `src/components/Hero.jsx`, `src/components/Extras.jsx`, `src/components/ChatPanel.jsx`, `src/styles/*.css`)**:
    - Sửa kẹt phông chữ dự phòng ở `useHeroFonts`; thay dải màu chữ Hero neon sang bảng màu Rose–Plum–Champagne đồng bộ thương hiệu; nới nhẹ `letter-spacing` tiêu đề để không dính dấu tiếng Việt.
    - Bổ sung trạng thái đang tải/lỗi/thử lại cho tìm kiếm nhanh trên Navbar, sửa cắt mép popover tìm kiếm trên mobile, trả focus khi nhấn Escape, chống auto-zoom trên iOS (`font-size: 16px`) cho các ô nhập và mở rộng `.mobile-drawer`.
    - Thẻ sản phẩm hỗ trợ chuyển ảnh phụ mượt khi rê chuột trên máy tính, tên sản phẩm là thẻ `<h3>` bấm được vào trang chi tiết; thêm thanh hiển thị từ khóa đang tìm kèm nút xóa nhanh ở `Collection`.
    - Cho phép bấm lại ảnh phụ đang xem để quay về ảnh chính #1 ở PDP; tách `volumeDisabled` khỏi `disabled` để chọn phân loại hết hàng không bị khóa nút chọn dung tích khác; lọc sạch cam kết đã tắt trên `.product-trust-strip`; đồng bộ màu/kiểu nút từ Visual Builder sang thanh mua dính trên desktop.
    - Giỏ hàng sticky chân tổng tiền và cho phép bấm ảnh/tên sản phẩm quay lại PDP; hoàn thiện thuộc tính trợ năng (`aria-hidden`, `role="img"`, `aria-modal="true"`).
  - **Checkout & VietQR (`src/components/OrderFormFields.jsx`, `src/components/OrderSuccessView.jsx`, `src/styles/checkout.css`)**:
    - Dùng `cdnSrc(THUMB)` cho ảnh sản phẩm trong checkout; tự động lưu và điền lại thông tin người nhận (`orora_checkout_profile` trong `localStorage`) cho khách quay lại.
    - Tự động tạo mã **VietQR động** (điền sẵn số tiền & nội dung chuyển khoản) trong biên nhận đơn hàng chuyển khoản ngân hàng.
  - **Backend Quy mô & Toàn vẹn dữ liệu (`server/orders.js`, `server/inventory.js`, `server/order-code.js`, `tests/order-code.test.js`, `tests/orders.test.js`)**:
    - Ghi nhận chính xác `reservedTargets` khi tạo đơn và hoàn đúng kho đã giữ khi hủy đơn (chống rò rỉ `reserved` khi thêm tồn kho theo dung tích về sau); giới hạn `.limit(500)` cho truy vấn `countWaitingForStockKey`.
    - Gỡ trần cứng 10.000 đơn ở `allocateOrderCode`: tự động chuyển tiếp mượt sang mã 5 chữ số (`OW_10000C`+) thay vì báo lỗi 503.
    - Thêm hành động `updateOrderMeta` trong `server/orders.js` để lưu mã vận đơn (`trackingCode`) và ghi chú nội bộ (`internalNote`).
  - **Admin & Visual Builder (`src/admin/OrdersAdmin.jsx`, `src/admin/builder/VisualBuilder.jsx`, `src/admin/builder/PreviewFrame.jsx`, `src/components/PolicyPage.jsx`, `src/admin/ProductPoliciesSettings.jsx`)**:
    - Thêm nút **Xuất CSV đơn hàng** (UTF-8 BOM cho Excel) và khung chỉnh sửa **Mã vận đơn & Ghi chú nội bộ** trong chi tiết đơn hàng.
    - Nâng cấp Visual Builder: phím tắt `Ctrl/Cmd+S` (Lưu), `Ctrl/Cmd+Z` (Hoàn tác), `Ctrl/Cmd+Shift+Z` / `Ctrl+Y` (Làm lại), thêm chế độ xem trước **Tablet (768px)** và bộ chọn **xem trước sản phẩm thật từ kho** ở mục Chi tiết SP.
    - Cho phép chỉnh sửa trực tiếp 3 mục nội dung trang `/chinh-sach` trong `ProductPoliciesSettings.jsx` (lưu vào `policyPageContent`, có mặc định an toàn).
- **Kiểm tra đã chạy**:
  - `npm run check`: 273/273 unit test đạt, ESLint 0 lỗi & 0 cảnh báo, Vite build & ngân sách bundle đạt.
  - Playwright (`qa/editor-checkout.spec.js`, `qa/mobile-catalog.spec.js`, `qa/navbar-cart.spec.js`, `qa/product-information-tabs.spec.js`, `qa/admin-appearance.spec.js`, `qa/visual-builder-focus.spec.js` tại `width-390` và `width-1440`): toàn bộ 57 kịch bản đều đạt.
- **Ảnh hưởng database**: Tương thích ngược hoàn toàn với dữ liệu Firestore hiện tại; bổ sung các trường tùy chọn mới (`reservedTargets`, `trackingCode`, `internalNote` trên `orders`; `overflowSeq` trên `orderCodePools`; `policyPageContent` trên cấu hình trang chủ) không làm ảnh hưởng tài liệu cũ.

## 26/11/2026 — Hoàn thiện chính sách, tìm khách hàng và xem trước giao hàng

- Giữ chính sách đổi trả mặc định 7 ngày, cho chọn loại cam kết trong admin. Giữ focus khi tìm email, dùng địa chỉ mẫu phù hợp với phí và dùng chung điều kiện bảo vệ bản nháp trong Visual Builder.
- Kiểm tra: npm run check đạt; kiểm thử Chromium cho mua hàng, điều hướng admin, chính sách và trình chỉnh sửa. Không thay đổi dữ liệu hoặc schema database.

## 26/11/2026 — Sửa luồng đặt hàng và quản trị sau rà soát UX

- Sửa rewrite trang chính sách, xác nhận bỏ bản nhập, kiểm tra điện thoại, tạm tính giỏ, tra cứu và thứ tự đăng ký nhận tin.
- Đồng bộ cam kết và phí giao hàng, thêm tình huống xem trước checkout, bảo vệ bản nháp khi duyệt lịch sử, sửa tiêu đề admin và số liệu theo kỳ. Cho phép tra email chính xác trên lịch sử đơn có phân trang.
- Kiểm tra trên môi trường phát triển: 273 kiểm thử đơn vị, 8 ca Chromium ở 390 px, lint và build. Kiểm tra đường dẫn chính sách từ checkout, trực tiếp và khi tải lại. Chưa kiểm tra bản triển khai Vercel.
- Database: bổ sung truy vấn đọc theo email, không đổi schema hoặc di chuyển dữ liệu.

## 26/11/2026 — Ẩn mặc định nhãn nhỏ "Products" ở mục Sản phẩm, thêm công tắc bật/tắt và rà soát an toàn code

- **Lý do**: Chủ website yêu cầu bỏ phần chữ nhãn nhỏ `Products` ở mục Sản phẩm vì chiếm chỗ không đẹp, sau đó rà soát lại toàn bộ code vừa sửa.
- **Thay đổi chính**:
  - **`src/components/Collection.jsx`**: Ẩn mặc định `.collection-label` ở mục Sản phẩm trang chủ (chỉ hiển thị khi bật `collectionStyles.label.enabled === true`), đồng thời giữ nguyên hiển thị khi tái sử dụng cho khối sản phẩm liên quan (`isRelated`).
  - **`src/admin/builder/CollectionPanels.jsx`**: Thêm công tắc bật/tắt `Hiển thị nhãn nhỏ trên website` trong Visual Builder → Sản phẩm → Nhãn nhỏ.
  - **`src/components/ChatPanel.jsx` & `qa/mobile-catalog.spec.js`**: Gán giá trị mặc định `messages = []` trong `ChatPanel` để chống lỗi runtime `Cannot read properties of undefined (reading 'at')` khi dữ liệu hội thoại chưa khởi tạo mảng tin nhắn, và đồng bộ bộ chọn nút đóng chat trong bài test Playwright.
- **Kiểm tra đã chạy**:
  - `npm run check`: 273/273 unit test, ESLint 0 lỗi, Vite build & giới hạn bundle đạt.
  - Playwright (`qa/mobile-catalog.spec.js`, `qa/product-information-tabs.spec.js` tại `width-390` và `width-1440`): 16/16 đạt tuyệt đối.
- **Ảnh hưởng database**: Không thay đổi schema, security rules hay dữ liệu production.

## 26/11/2026 — Sửa nhãn Products bị đè, thu gọn tiêu đề tab Mô tả và đồng bộ thanh điều hướng dưới theo vị trí cuộn trang chủ

- **Lý do**: Chủ website phản hồi trên mobile nhãn `Products` ở đầu mục sản phẩm bị phần trên đè cắt một nửa, khối nút `Mô tả` (khi bật 1 tab) đang bị to/lồng 2 lớp viền kém cân đối, và khi cuộn trang chủ xuống từng phần thì thanh điều hướng dưới (`MobileShopNav`) chưa tự chuyển mục đang chọn theo vị trí cuộn.
- **Thay đổi chính**:
  - **Chống đè/cắt nhãn `Products` (`src/components/Collection.jsx`)**:
    - Giới hạn không áp dụng `marginTop` âm từ cấu hình cũ lên `.collection-label` để nhãn `Products` không bị kéo tràn lên mép trên của `.collection` (`overflow: hidden`) và bị mục Câu chuyện phía trên đè cắt.
  - **Thu gọn & thiết kế lại khối tab đơn `Mô tả` (`src/styles/product-detail.css`, `src/styles/product-detail-mobile.css`, `src/styles/mobile-glass.css`)**:
    - Gỡ khung kính lồng 2 lớp trên `.product-information-nav[data-tab-count="1"]`, thay bằng thanh tiêu đề gọn với 2 đường kẻ mảnh hai bên (`──── Mô tả ────`) và nút pill mảnh (`min-height: 28px–30px`, `padding: 4px 14px`) cùng khoảng cách sát gọn tới khung ảnh bên dưới (vẫn giữ nguyên tùy chỉnh màu & kiểu chữ trong Visual Builder).
  - **Scroll-spy cho thanh điều hướng dưới trên trang chủ (`src/components/MobileShopNav.jsx`)**:
    - Tự động theo dõi vị trí cuộn trang trên `/` và trượt ống kính chọn (`aria-current="page"` + `.mobile-nav-lens`) sang đúng mục tương ứng (`Home` → `Story` → `Product`, v.v.) khi người dùng cuộn xuống, kèm khóa chống giật ngắn khi bấm trực tiếp vào tab.
- **Kiểm tra đã chạy**:
  - `npm run check`: 273/273 unit test, ESLint 0 lỗi, Vite build & giới hạn bundle đạt.
  - Playwright (`qa/product-information-tabs.spec.js`, `qa/mobile-catalog.spec.js` tại `width-390` và `width-1440`): 16/16 đạt.
- **Ảnh hưởng database**: Không thay đổi schema, security rules hay dữ liệu production.

## 26/11/2026 — Khôi phục bản trước đợt rà soát giao diện

- Theo yêu cầu của chủ website, hoàn tác commit 0a06f29. Đã đối chiếu mã nguồn và kiểm thử với cc097bd. Chỉ nhật ký thay đổi khác bản đó. Không thao tác trên database.

## 26/11/2026 — Rà soát trải nghiệm mua hàng, tìm kiếm và quản trị

- Khung mua trên PC cao theo nội dung. Mã sản phẩm vừa chữ, dung tích và số lượng xếp cạnh nhau khi đủ chỗ. Nút thêm giỏ và mua ngay có nhãn riêng. Tổng tiền xuất hiện khi đổi số lượng, cả hai thanh mua dùng chung lựa chọn và kiểu nút từ Visual Builder.
- Khách có thể đổi dung tích sau khi chọn loại hết hàng. Cam kết đã tắt được loại khỏi danh sách tự động. Thu gọn liên kết mua ngoài, đồng bộ kiểu chữ mặc định trong Builder và làm rõ nhãn nhóm trên thanh quản trị.
- Tìm kiếm trên navbar phân biệt đang tải, lỗi và kết quả rỗng, hỗ trợ thử lại và trả focus về nút tìm kiếm khi nhấn Escape. Trên điện thoại, ô tìm kiếm và ô số lượng dùng cỡ chữ dễ nhập, khung giỏ có khoảng đệm hai bên. Tăng cỡ chữ thông tin pháp lý ở chân trang.
- Sửa vòng focus khi nhập chat, xử lý lịch sử chat chưa có tin và cho Hero nhận phông tải xong sau khi đã hiển thị phông dự phòng.
- Kiểm tra gồm 273 bài Node, lint, build và ngân sách bundle. Playwright đã xác nhận bố cục mua ở 1024 và 1440 px, đổi dung tích, tồn kho, thêm giỏ, tổng tiền, checkout và tìm kiếm bàn phím. Cập nhật dữ liệu giả lập cho luồng có Zalo và cách đo hoạt ảnh. Lần chạy diện rộng trong quá trình sửa có lỗi ở các phép đo hoạt ảnh; kết quả toàn bộ ma trận cần đối chiếu với CI của commit.
- Phạm vi dữ liệu chỉ gồm mã giao diện và kiểm thử. Database, rules và dữ liệu production giữ nguyên.

## 25/11/2026 — Thiết kế lại giao diện khung mua sản phẩm trên PC và form chỉnh sửa Admin

- **Lý do**: Chủ website phản hồi khung thông tin & mua sản phẩm trên PC đang bố cục xấu (nhãn số thứ tự `01` bị kéo dài 100% chiều ngang thành thanh trống, khoảng cách giữa Dung tích và Số lượng bị hở do dòng trợ giúp ẩn vẫn chiếm chỗ, cỡ chữ và khung nút Mua ngay chưa hài hòa) và cần chỉnh lại đồng bộ cả giao diện Chi tiết sản phẩm lẫn form Admin.
- **Thay đổi chính**:
  - **Khung mua sản phẩm trên PC (`src/styles/product-detail.css`, `src/styles/purchase-selection.css`)**:
    - Thu gọn nhãn số thứ tự (`01` — `.product-detail-number`) và huy hiệu đánh giá (`.product-rating-summary`) về đúng kích thước `fit-content` (`align-self: flex-start`) thay vì bị kéo giãn 100% chiều rộng cột flex.
    - Xóa khoảng trống thừa giữa phần chọn **Dung tích** và **Số lượng** (`.product-selection-help { display: none }`), nâng cấp nút chọn dung tích (hiệu ứng gradient hồng phấn nhẹ khi chọn, bóng đổ tinh tế) và cụm nút tăng/giảm số lượng.
    - Cân chỉnh lại tỷ lệ chữ tiêu đề sản phẩm (`clamp(30px, 2.75vw, 44px)`), giá (`30px`), đường phân cách mảnh dưới mô tả ngắn, hộp hành động **Mua ngay & Thêm vào giỏ** nền hồng kem sang trọng, và tiêu đề `HOẶC MUA QUA` kèm đường kẻ mảnh nối ngang + nút `Facebook / Tiktok` cân đối.
  - **Giao diện Preview & Form Admin trong Visual Builder (`src/admin/builder/VisualBuilder.css`, `src/admin/builder/ProductCareBuilderPanel.jsx`)**:
    - Gỡ quy tắc cũ `.builder-preview--productdetail .product-detail-content { width: 92% !important; padding-bottom: 48px !important; }` để bản xem trước Chi tiết sản phẩm trong Admin khớp 100% với trang thật trên PC.
    - Tinh gọn giao diện form Admin bên cột phải Visual Builder (340px) cho các mục **Cách chăm sóc**, **Slogan**, danh sách chọn sản phẩm áp dụng và cụm nút thao tác nhóm (`+ Tạo mới / Nhân bản / Xóa bộ` chia 3 cột đều nhau).
- **Kiểm tra đã chạy**:
  - `npm run check`: 273/273 unit test, ESLint 0 lỗi, Vite build & giới hạn bundle đạt.
  - Playwright (`qa/editor-checkout.spec.js`, `qa/admin-appearance.spec.js`, `qa/visual-builder-focus.spec.js` tại `width-390` và `width-1440`): đạt toàn bộ.
- **Ảnh hưởng database**: Không thay đổi schema, security rules hay dữ liệu production.

## 25/11/2026 — Chuyển Cách chăm sóc vào Visual Builder và bổ sung tùy chỉnh cho Sản phẩm vừa xem & Dải chip Cam kết

- **Lý do**: Chủ website yêu cầu chuyển phần **Hướng dẫn chăm sóc phù hợp** vào Visual Builder (xóa khỏi `Sản phẩm → Thiết lập dùng chung`) kèm bật/tắt đầy đủ, đồng thời bổ sung bộ chỉnh nội dung, kiểu hiển thị và bật/tắt trong Visual Builder cho mục **Sản phẩm vừa xem (Gợi ý cho bạn)** và **Dải chip Cam kết** dưới nút mua hàng.
- **Thay đổi chính**:
  - **Chuyển "Cách chăm sóc" vào Visual Builder (`src/lib/page-sections.js`, `src/lib/product-care-guide.js`, `src/admin/builder/save-sections.js`, `src/admin/builder/useBuilderDraft.js`, `src/admin/builder/ProductCareBuilderPanel.jsx`, `src/admin/builder/VisualBuilder.jsx`, `src/admin/ProductsAdmin.jsx`)**:
    - Đăng ký mục `productcare` (`Cách chăm sóc`) trong danh sách section của Visual Builder với công tắc bật/tắt toàn cục (`productCareGuide.enabled`), xem trước trực tiếp `<ProductCareGuide>` và đầy đủ công cụ sửa nhóm hướng dẫn, gán sản phẩm, nội dung, kiểu chữ (máy tính/điện thoại) và khung/nền ngay trong Visual Builder.
    - Xóa tab `Cách chăm sóc` khỏi `Sản phẩm → Thiết lập dùng chung` và gỡ file `src/admin/ProductCareSettings.jsx` không còn dùng.
  - **Tùy chỉnh "Sản phẩm vừa xem (Gợi ý)" trong Visual Builder (`src/admin/builder/RecentlyViewedSettings.jsx`, `src/components/RecentlyViewedProducts.jsx`, `src/admin/builder/registry.js`, `src/admin/builder/ProductDetailPanels.jsx`, `src/admin/builder/StylePanels.jsx`)**:
    - Thêm thành phần `pdRecentlyViewed` có thể bấm trực tiếp trên khung xem trước `Chi tiết SP`: bật/tắt mục, sửa nhãn nhỏ, tiêu đề, số sản phẩm tối đa (2–4), màu/viền/bo góc/đệm khung & thẻ, kiểu chữ (font, cỡ máy tính/điện thoại, màu, độ đậm, căn chữ) cho nhãn, tiêu đề, tên sản phẩm và giá.
  - **Tùy chỉnh "Dải chip Cam kết" dưới nút mua (`src/admin/builder/TrustStripSettings.jsx`, `src/components/ProductDetail.jsx`, `src/admin/builder/registry.js`, `src/admin/builder/ProductDetailPanels.jsx`, `src/admin/builder/StylePanels.jsx`)**:
    - Thêm thành phần `pdTrustStrip` bấm trực tiếp trên khung xem trước `Chi tiết SP`: bật/tắt dải chip, bật/tắt dấu tích `✓` và đường kẻ ngăn, giới hạn số chip, nhập nội dung tùy chỉnh (hoặc tự động lấy từ Cam kết & chính sách), căn lề, màu nền/viền/icon, bo góc, đệm, khoảng cách và kiểu chữ máy tính/điện thoại.
- **Kiểm tra đã chạy**:
  - `npm run check`: 273/273 unit test (gồm test mới trong `tests/page-sections.test.js` cho `productcare`), ESLint 0 lỗi, Vite build & giới hạn bundle đạt.
  - Playwright (`qa/admin-appearance.spec.js`, `qa/visual-builder-focus.spec.js`, `qa/editor-checkout.spec.js` tại `width-390` và `width-1440`): 37/37 đạt.
- **Ảnh hưởng database**: Không thay đổi schema, security rules hay dữ liệu production; cấu hình mới lưu vào `productCareGuide` và `productDetailStyles.{trustStrip,recentlyViewed}` khi quản trị viên bấm lưu.

## 25/11/2026 — Thiết kế lại bố cục khung mua sản phẩm trên máy tính hết khoảng trống dưới

- **Lý do**: Chủ website phản hồi phần dưới của khung thông tin mua hàng (`.product-detail-info`) bị trống nhiều khi kéo bằng chiều cao khung ảnh.
- **Thay đổi chính**:
  - Cập nhật `src/styles/product-detail.css`: bố cục lại `.product-purchase-content` thành 2 vùng cân đối trên máy tính (vùng trên: mã SP, tên, giá, mô tả ngắn; vùng dưới gắn sát đáy với đường phân cách mảnh gồm chọn dung tích/số lượng, thanh `Mua ngay` & các kênh `Facebook / Tiktok` trải đều toàn chiều rộng khung, kèm dải chip **Cam kết mua hàng** lấy từ dữ liệu Admin).
- **Kiểm tra đã chạy**:
  - `npm run check`: 272/272 unit test, ESLint 0 lỗi, Vite build & giới hạn bundle đạt.
  - Playwright (`qa/editor-checkout.spec.js` tại `width-1440`): đạt toàn bộ.
- **Ảnh hưởng database**: Không thay đổi database hay security rules.

## 25/11/2026 — Thu gọn khoảng cách Dải chữ chạy ↔ Câu chuyện ↔ Sản phẩm và chống giật khung khi đổi chế độ Lưới / Trượt ngang

- **Lý do**: Chủ website phản hồi khoảng cách giữa Dải chữ chạy, Câu chuyện và Sản phẩm đang quá xa nhau, và khi bấm chuyển giữa `?view=grid#shop` và `?view=carousel#shop` thì khung ảnh sản phẩm bị nhảy.
- **Thay đổi chính**:
  - **Thu gọn khoảng cách các mục (`src/styles/about.css`, `src/styles/collection.css`, `src/admin/builder/defaults.js`)**:
    - Bỏ `min-height: 100vh` khỏi `.about` và `.collection`, giảm khoảng đệm dọc mặc định từ `140px / 150px` xuống `72px` trên máy tính và `52px–64px` trên điện thoại để 3 khu vực liền mạch, cân đối (vẫn giữ tùy chỉnh padding trong Visual Builder).
  - **Chống nhảy khung khi chuyển Lưới / Trượt ngang (`src/components/Collection.jsx`, `src/components/ScrollToTop.jsx`, `src/styles/catalog-filters.css`)**:
    - Truyền `state: { keepScroll: true }` khi đổi bộ lọc/chế độ xem để `ScrollToTop` không cuộn giật trang mỗi lần đổi `?view=grid#shop` ↔ `?view=carousel#shop`.
    - Khởi tạo đồng bộ số cột (`perView`) và khoảng cách cột (`gap`: `28px / 20px / 14px`) + `padding-top: 0` giữa chế độ Lưới và Trượt ngang để khung ảnh sản phẩm đứng yên, không nhảy chiều cao/bề rộng khi chuyển qua lại.
- **Kiểm tra đã chạy**:
  - `npm run check`: 272/272 unit test, ESLint 0 lỗi, Vite build & giới hạn bundle đạt.
  - Playwright (`qa/mobile-catalog.spec.js`, `qa/carousel-resilience.spec.js` tại `width-390` và `width-1440`): đạt toàn bộ.
- **Ảnh hưởng database**: Không thay đổi database hay security rules.

## 25/11/2026 — Căn đều chiều cao khung ảnh và khung mua sản phẩm trên máy tính

- **Lý do**: Chủ website phản hồi khung ảnh (`.product-detail-gallery`) và khung thông tin mua hàng (`.product-detail-info`) trên trang Chi tiết sản phẩm đang lệch đáy không đều nhau.
- **Thay đổi chính**:
  - Cập nhật `src/styles/product-detail.css` (`@media (min-width: 901px)`): đổi `.product-detail-shell .product-detail-content` sang `align-items: stretch`, kéo đều `height: 100%` cho cả `.product-detail-gallery` và `.product-detail-info` để mép trên và mép dưới hai khung luôn bằng nhau bất kể tỷ lệ ảnh hay số lượng dung tích.
- **Kiểm tra đã chạy**:
  - `npm run check`: 272/272 unit test, ESLint 0 lỗi, Vite build & giới hạn bundle đạt.
  - Playwright (`qa/editor-checkout.spec.js` tại `width-1440`): đạt toàn bộ.
- **Ảnh hưởng database**: Không thay đổi database hay security rules.

## 25/11/2026 — Nâng cấp trải nghiệm chuẩn flagship (Desktop Sticky Buy Bar, Navbar Search, Sản phẩm vừa xem, SEO, Chat AI & Admin)

- **Lý do**: Thực hiện toàn bộ nhóm sửa lỗi nhỏ và nâng cấp trải nghiệm người dùng + quản trị viên chuẩn các website mỹ phẩm cao cấp.
- **Thay đổi chính**:
  - **Sửa lỗi & đồng bộ (`src/styles/chat-button.css`, `src/components/Seo.jsx`, `src/lib/seo.js`, `src/components/ProductCard.jsx`, `qa/mobile-catalog.spec.js`)**:
    - Đặt quy tắc trừ `--mobile-shop-nav-height` xuống cuối `chat-button.css` (áp dụng cả `[data-dock-side]`) để khung Chat AI trên điện thoại luôn nằm gọn phía trên thanh điều hướng dưới.
    - Cập nhật `document.title` theo từng trang (`<Tên sản phẩm> | ORORA VN`, `Tra cứu đơn hàng | ORORA VN`...) và bổ sung đa ảnh + `availability` (khi có dữ liệu tồn kho thực) vào JSON-LD `Product`.
    - Tắt hiệu ứng nghiêng 3D trên thẻ sản phẩm khi bật `prefers-reduced-motion: reduce`; đồng bộ bài test `qa/mobile-catalog.spec.js`.
  - **Trải nghiệm Website chuẩn Flagship (`src/components/ProductDetail.jsx`, `src/components/RecentlyViewedProducts.jsx`, `src/components/Navbar.jsx`, `src/styles/product-detail.css`, `src/styles/navbar.css`)**:
    - Thêm **Desktop Sticky Buy Bar** nổi gọn khi cuộn qua khối mua hàng trên máy tính (ảnh nhỏ, tên, dung tích/giá, nút Thêm giỏ & Mua ngay).
    - Thêm dải **Cam kết ngắn gọn** (`.product-trust-strip`) ngay dưới cụm nút mua trên điện thoại (lấy trực tiếp từ cấu hình Cam kết trong Admin).
    - Thêm **Tìm kiếm nhanh** trên thanh `Navbar` (`NavbarQuickSearch`) giúp tìm và nhảy thẳng tới sản phẩm từ mọi trang.
    - Thêm dải **Sản phẩm vừa xem** (`RecentlyViewedProducts`, lưu `localStorage`) ở cuối trang chi tiết sản phẩm và nâng cấp trang 404 **Không tìm thấy sản phẩm** thành card đồng bộ kèm gợi ý sản phẩm nổi bật.
  - **Tiện ích Admin (`src/admin/ProductsAdmin.jsx`, `src/styles/admin.css`)**:
    - Thêm nút **Xem trang sản phẩm ↗** ngay trên thanh đầu form sửa sản phẩm và hiển thị tóm tắt số mục nội dung đang bật + số dung tích ngay trên danh sách sản phẩm.
- **Kiểm tra đã chạy**:
  - `npm run check`: 272/272 unit test, ESLint 0 lỗi, Vite build & giới hạn bundle đạt.
  - Playwright (`qa/navbar-cart.spec.js`, `qa/cart.spec.js`, `qa/product-information-tabs.spec.js`, `qa/editor-checkout.spec.js` tại `width-390` và `width-1440`): đạt toàn bộ.
- **Ảnh hưởng database**: Không thay đổi schema, security rules hay dữ liệu production.

## 25/11/2026 — Giữ thanh điều hướng dưới khi mở Chat AI trên điện thoại

- **Lý do**: Chủ website yêu cầu khi mở Chat AI trên điện thoại không ẩn thanh điều hướng phía dưới.
- **Thay đổi chính**:
  - Gỡ `.orora-chat-panel` và `.orora-chat-channel-chooser` khỏi quy tắc ẩn `.mobile-shop-nav` trong `src/styles/mobile-shop-nav.css`.
  - Giới hạn chiều cao `.orora-chat-panel` trên màn hình hẹp trong `src/styles/chat-button.css` chừa đúng khoảng `--mobile-shop-nav-height` để khung nhập tin nhắn nằm gọn phía trên thanh điều hướng dưới.
- **Kiểm tra đã chạy**:
  - `npm run check`: 272/272 unit test, ESLint 0 lỗi, Vite build & giới hạn bundle đạt.
- **Ảnh hưởng database**: Không thay đổi database hay security rules.

## 25/11/2026 — Thêm tooltip & toast "Đã thêm vào giỏ" thiết kế riêng, và định dạng lại nút "Tải lại địa chỉ"

- **Lý do**: Chủ website yêu cầu tăng phản hồi cho nút biểu tượng thêm vào giỏ (tooltip thiết kế đẹp + `aria-label` + toast chỉ hiển thị `"Đã thêm vào giỏ"` đồng bộ thẩm mỹ ORORA, không dùng kiểu mặc định và bỏ nút Xem giỏ) và định dạng lại nút "Tải lại địa chỉ" trong form đặt hàng khỏi kiểu nút trần mặc định của trình duyệt.
- **Thay đổi chính**:
  - **Nút thêm vào giỏ & Toast (`src/components/ProductDetail.jsx`, `src/styles/product-detail.css`, `src/components/ShopCart.jsx`, `src/styles/shop-cart.css`)**:
    - Thêm tooltip nổi dạng viên thuốc kính mờ hồng kem (`data-tooltip` kết hợp `aria-label`, bỏ `title` mặc định của trình duyệt) trên nút giỏ hàng cạnh nút Mua ngay.
    - Nâng cấp thông báo `.cart-announcement` thành toast kính mờ hồng kem kèm biểu tượng dấu tích tròn màu hồng chỉ hiển thị `"Đã thêm vào giỏ"` (đọc từ cấu hình Admin, tự tránh đè thanh điều hướng & thanh Mua ngay trên mobile).
  - **Form đặt hàng (`src/components/OrderFormFields.jsx`, `src/styles/checkout.css`)**:
    - Bọc lỗi tải địa chỉ bằng `.order-error-action` và gắn class `.order-retry-btn` cho nút `Tải lại địa chỉ` đồng bộ màu viền, bo góc và trạng thái hover/focus của form đặt hàng.
- **Kiểm tra đã chạy**:
  - `npm run check`: 272/272 unit test, ESLint 0 lỗi, Vite build & giới hạn bundle đạt.
  - Playwright (`qa/cart.spec.js`, `qa/editor-checkout.spec.js` tại `width-320` và `width-1440`): đạt toàn bộ.
- **Ảnh hưởng database**: Không thay đổi database hay security rules.

## 25/11/2026 — Chuyển 3 mục Mô tả / Thông số / Hướng dẫn sử dụng sang mặc định tắt, chỉ hiện khi bật ở từng sản phẩm

- **Lý do**: Chủ website yêu cầu 3 mục (`Mô tả`, `Thông số`, `Hướng dẫn sử dụng`) không tự hiển thị mặc định nữa; chỉ khi bấm bật công tắc hiển thị trong chi tiết từng sản phẩm thì mục đó mới hiện trên trang thật, trong khi cấu trúc và giao diện 3 mục vẫn giữ là thuộc tính dùng chung.
- **Thay đổi chính**:
  - Thêm `isProductContentGroupVisible` & `normalizeProductDetailVisibility` trong `src/lib/product-content.js` với mặc định `false` cho cả 3 mục (`description`, `specifications`, `usage`).
  - Cập nhật `src/components/ProductInformation.jsx`, `src/components/ProductDetail.jsx`, `src/admin/builder/registry.js` và `src/styles/product-detail.css`: trên trang thật chỉ hiển thị các mục được bật tường minh (`detailVisibility[group] === true`) và ẩn hoàn toàn khối 3 tab nếu chưa bật mục nào; bỏ dòng tiêu đề mục lặp lại bên dưới thanh tab (và gỡ `pdAboutTitle` thừa khỏi Visual Builder); thanh tab tự căn giữa và co gọn dạng viên thuốc khi chỉ bật 1 mục (`data-tab-count="1"`), chia 2 cột cân đối khi bật 2 mục (`data-tab-count="2"`), và mở rộng đủ 3 cột khi bật cả 3 mục; trong Visual Builder (`preview`) vẫn hiển thị đủ 3 tab dùng chung (`src/admin/builder/preview-products.js`) để chỉnh giao diện.
  - Cập nhật `src/admin/ProductInformationEditor.jsx` & `src/admin/ProductsAdmin.jsx`: công tắc mặc định ở trạng thái tắt, hiển thị nhãn `· Đang hiện / · Đang ẩn` ngay trên từng tiêu đề mục và chuẩn hóa `detailVisibility` khi mở sửa/lưu sản phẩm.
- **Kiểm tra đã chạy**:
  - `npm run check`: 272/272 unit test, ESLint 0 lỗi, Vite build & giới hạn bundle đạt.
  - Playwright (`qa/product-information-tabs.spec.js`, `qa/product-detail-mobile.spec.js` tại `width-320` và `width-1440`): đạt toàn bộ.
- **Ảnh hưởng database**: Không thay đổi schema, security rules hay xóa dữ liệu production; sản phẩm cũ chưa bật `detailVisibility` sẽ ẩn 3 mục cho đến khi admin bật và lưu.

## 25/11/2026 — Đồng bộ Admin ↔ Website, sửa thao tác chọn Preview và nâng cấp trải nghiệm trang Chi tiết sản phẩm

- **Lý do**: Thực hiện các hạng mục rà soát đồng bộ giữa Admin/Visual Builder và Website thật, đồng thời nâng cấp trải nghiệm trang Chi tiết sản phẩm theo chuẩn các trang thương mại điện tử mỹ phẩm cao cấp.
- **Thay đổi chính**:
  - **Admin & Visual Builder (`src/admin/builder/InformationTabsSettings.jsx`, `src/components/ProductInformation.jsx`, `src/admin/builder/ProductDetailPanels.jsx`, `src/admin/builder/ProductDetailPanels.helpers.js`, `src/admin/builder/builder-updaters.js`, `src/admin/ProductsAdmin.jsx`)**:
    - Đồng bộ tab đang mở của `InformationTabsSettings` khi chuyển chọn giữa `Khung ảnh`, `Chú thích`, `Tab` trên Preview và tự mở đúng sub-tab `Đầu mục` / `Nội dung` / `Khung nền` ngay cả khi vừa bấm từ thành phần khác sang.
    - Trỏ các dòng Thông số dạng chữ trên Preview về `pdInfoCaption` thay vì mục cũ đã xóa; gỡ hẳn nhánh thừa `pdRowValue` / `pdFieldLabel` / `pdValue:` / `pdLabel:` / `__labelKey`, gỡ CSS cũ (`subheading`, `body`, `rowLabel`, `rowValue`) trộn vào chú thích, và bỏ trường `effect` thừa khi tạo khối mới.
  - **Đồng bộ Admin ↔ Website thật (`src/components/ProductCard.jsx`, `src/styles/product-detail-mobile.css`, `src/components/ProductDetail.jsx`, `src/styles/product-detail.css`)**:
    - Hiển thị đúng chữ nút trên Thẻ sản phẩm theo cấu hình trong Admin thay vì tự cắt `"Xem chi tiết"` thành `"Xem"`.
    - Thay cỡ chữ fix cứng `!important` trên mobile (`.product-detail-number`, `.purchase-subtotal strong`) sang dùng biến `--mobile-font-size`, sửa fallback khoảng cách ảnh phụ (`thumbsLayout.gap`), và thay các mã màu cố định trong khu vực mua hàng/tư vấn/ảnh phụ sang biến CSS theo theme.
  - **Giao diện Website chuẩn Flagship (`src/components/ProductDetail.jsx`, `src/components/ProductReviews.jsx`, `src/components/Navbar.jsx`, `src/styles/product-detail.css`, `src/styles/product-detail-mobile.css`, `src/styles/mobile-shop-nav.css`)**:
    - Kích hoạt bộ xem ảnh toàn màn hình `ProductImageLightbox` từ nút kính lúp trên ảnh chính.
    - Nâng vị trí nút `Back-to-top` trên mobile để không đè lên thanh `Mua ngay` kính lỏng; tăng bề rộng nút `+ / -` chọn số lượng trên điện thoại lên `42px`.
    - Thêm dòng tóm tắt số sao đánh giá (`★ avg (N đánh giá)`) dưới giá sản phẩm (bấm cuộn mượt tới mục đánh giá) và đưa phần Đánh giá ra cột chính rộng rãi dưới nội dung 3 tab, đồng bộ khung thẻ và thứ tự hiển thị (`order: 3`) trên màn hình hẹp.
    - Thay khung chờ tải trang sản phẩm bằng Skeleton 2 cột khớp bố cục thật; đo chiều cao thực của Navbar (`--navbar-height`) để căn vị trí thanh Tab dính (`sticky`) chính xác.
- **Kiểm tra đã chạy**:
  - `npm run check`: **272/272** unit test đạt, `eslint .` 0 lỗi, `vite build` & giới hạn bundle đạt.
  - Playwright (`qa/admin-appearance.spec.js`, `qa/admin-consistency.spec.js`, `qa/visual-builder-focus.spec.js`, `qa/review-card-style.spec.js`, `qa/product-information-tabs.spec.js`, `qa/product-detail-mobile.spec.js`, `qa/editor-simplification.spec.js`, `qa/petals-icons.spec.js` tại `width-320` và `width-1440`): **38/38** bài đạt.
- **Ảnh hưởng database**: Không thay đổi schema, security rules hay dữ liệu production.

## 25/11/2026 — Nâng cấp khối Ảnh + Chú thích, công tắc bật/tắt, hiệu ứng tải & Visual Builder cho nội dung sản phẩm

- **Lý do**: Chủ website yêu cầu bật/tắt riêng từng mục (Mô tả / Thông số / Hướng dẫn sử dụng), thêm nhiều khối Ảnh + Chú thích có công tắc bật/tắt, xóa text/ảnh cũ, cố định ảnh tỷ lệ 3:2 (1920 × 1280 px), bỏ ô văn bản thay thế cho ảnh, gọn phần nhập từng sản phẩm chỉ gồm Đầu mục & Nội dung cơ bản, còn toàn bộ font/màu/hiệu ứng load ảnh & load text dùng chung chỉnh tập trung trong Visual Builder (trang Chi tiết sản phẩm).
- **Thay đổi chính**:
  - **Quản lý nội dung từng sản phẩm (`src/admin/ProductInformationEditor.jsx`, `src/admin/ProductsAdmin.jsx`, `src/lib/product-content.js`, `src/admin/builder/preview-products.js`, `src/components/ProductDetail.jsx`, `src/styles/admin.css`)**:
    - Bật/tắt riêng từng mục (`detailVisibility`), bật/tắt từng khối (`enabled`), bật/tắt riêng chú thích (`showText`), sắp xếp thứ tự khối (↑/↓), xem trước, xóa từng khối / xóa sạch mục / xóa toàn bộ nội dung.
    - Bỏ ô văn bản thay thế cho ảnh và bỏ bộ chỉnh font/màu/hiệu ứng riêng từng khối; chỉ giữ **Đầu mục** và **Nội dung** (chỉnh text cơ bản).
    - Gỡ nhánh fallback nội dung cũ, chuyển dữ liệu mẫu Visual Builder sang khối mới, và tự động làm sạch các trường text cũ (`story`, `material`, `size`, `color`, `origin`) khi lưu sản phẩm.
  - **Khung ảnh 3:2 (1920 × 1280), Skeleton/Shimmer & Hiệu ứng load ảnh/text (`src/components/ProductInformation.jsx`, `src/lib/product-information.js`, `src/styles/product-detail.css`)**:
    - Cố định tỷ lệ khung ảnh `3 / 2` (`1920 × 1280`), hỗ trợ `cover`/`contain`, bo góc, viền, màu nền, đổ bóng, khoảng cách khối, tự nhận diện ảnh đã cache (`img.complete`).
    - Hiệu ứng tải **Skeleton / Shimmer** (`shimmer`, `pulse`, `static`), hiệu ứng chuyển tab (`slide-up`, `fade`, `zoom`, `none`), hiệu ứng load ảnh (`rise`, `fade`, `zoom`, `none`) và hiệu ứng load text dùng chung (`fade`, `rise`, `zoom`, `none`), tôn trọng `prefers-reduced-motion: reduce`.
  - **Tùy chỉnh gọn gàng & giàu hiệu ứng trong Visual Builder (`src/admin/builder/InformationTabsSettings.jsx`, `src/admin/builder/StylePanels.jsx`, `src/admin/builder/ProductDetailPanels.jsx`, `src/admin/builder/PurchaseOptionsSettings.jsx`, `src/admin/builder/VisualBuilder.jsx`, `src/admin/builder/VisualBuilder.css`, `src/admin/builder/registry.js`)**:
    - Thiết kế lại thành 4 tab con gọn (`Tab` / `Khung ảnh` / `Chú thích` / `Hiệu ứng`), bỏ bảng lặp đôi khi chọn trực tiếp trên preview, tách riêng 3 mục nhỏ `Đầu mục` / `Nội dung` / `Khung nền` trong tab Chú thích.
    - Xóa 4 mục cũ thừa (`pdRowLabel`, `pdRowValue`, `pdSubheading`, `pdBody`) và sắp xếp lại danh sách thành phần Chi tiết sản phẩm theo thứ tự từ trên xuống dưới; click Đầu mục / Nội dung trên preview mở thẳng đúng sub-tab Chú thích; click Tab mở luôn bộ chỉnh màu thanh tab & 4 nhóm chỉnh; thay Form đặt hàng lồng lặp trong Chi tiết sản phẩm bằng nút chuyển nhanh sang mục `Form đặt hàng`.
    - Bỏ bước mở `<details>` thừa và khung xem trước lặp lại dưới textarea trong `Sản phẩm → Nội dung` (`ProductInformationEditor.jsx`, `ProductContentEditor.jsx`).
    - Thêm bộ Preset nhanh 1-click cho khung ảnh & hiệu ứng, nút **▶ Xem thử hiệu ứng trên preview** (chạy lại skeleton/shimmer → load ảnh → load text ngay trên khung xem trước), cùng nhiều hiệu ứng mới (`shimmer-rose`, `wave`, `blur-in`, `curtain`, `slide-left`, `stagger`).
- **File / khu vực liên quan**: `src/lib/product-content.js`, `src/lib/product-information.js`, `src/components/ProductInformation.jsx`, `src/components/ProductDetail.jsx`, `src/admin/ProductInformationEditor.jsx`, `src/admin/ProductContentEditor.jsx`, `src/admin/ProductsAdmin.jsx`, `src/admin/builder/InformationTabsSettings.jsx`, `src/admin/builder/StylePanels.jsx`, `src/admin/builder/ProductDetailPanels.jsx`, `src/admin/builder/PurchaseOptionsSettings.jsx`, `src/admin/builder/VisualBuilder.jsx`, `src/admin/builder/VisualBuilder.css`, `src/admin/builder/registry.js`, `src/admin/builder/preview-products.js`, `src/styles/product-detail.css`, `src/styles/admin.css`, `tests/product-content.test.js`, `qa/product-information-tabs.spec.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **272/272** unit test đạt, `eslint .` 0 lỗi, `vite build` & giới hạn bundle đạt.
  - Playwright (`qa/product-information-tabs.spec.js` tại `width-320` và `width-1440` bằng Chrome hệ thống): **8/8** bài đạt.
- **Ảnh hưởng database**: Không thay đổi schema hay security rules và không xóa hàng loạt dữ liệu production. Cấu hình dùng chung lưu trong `home.productDetailStyles.informationTabs`; khi lưu từng sản phẩm, dữ liệu khối mới lưu vào `detailSections` và các trường text cũ được làm sạch.

## 24/11/2026 — Làm sạch nội dung cũ và thêm thao tác cho từng mục ảnh

- Mô tả, Thông số và Hướng dẫn sử dụng hiển thị các mục ảnh mới. Nội dung chi tiết cũ được bỏ qua trong trang sản phẩm và trình sửa. Mỗi tab bắt đầu với một ô ảnh nếu chưa có mục mới.
- Admin có thể thêm, xem trước và xóa từng mục. Chữ dưới ảnh hỗ trợ xuống dòng bằng Enter hoặc ký hiệu xuống dòng như hướng dẫn trong form.
- Ảnh giữ tỷ lệ 3:2 và hiện dần, trượt nhẹ khi cuộn tới. Tùy chọn giảm chuyển động của hệ điều hành được áp dụng.
- Kiểm tra đạt với npm run check và sáu bài Playwright ở 320 px và 1440 px.
- Không xóa hàng loạt dữ liệu production. Khi lưu từng sản phẩm, trình sửa lưu danh sách mục mới vào trường nội dung chi tiết hiện có.

## 24/11/2026 — Xếp ảnh dọc trong ba mục chi tiết sản phẩm

- Mô tả, Thông số và Hướng dẫn sử dụng hỗ trợ nhiều ảnh toàn chiều rộng cột, tỷ lệ 1920 × 1280. Ảnh tải theo cuộn, giữ sẵn khung và hiện dần khi tải xong.
- Sản phẩm → Nội dung cung cấp một ô ảnh ban đầu cho mỗi mục, nút thêm ảnh, chữ và kiểu chữ tùy chọn sau mỗi ảnh, hiệu ứng chữ và công tắc hiển thị từng tab.
- Nội dung chữ cũ vẫn đọc được. Dữ liệu tùy chọn được ghi vào sản phẩm khi admin bấm lưu. Không chạy chuyển đổi dữ liệu hoặc sửa rules.
- Kiểm tra đạt với npm run check và tám bài Playwright tại 320 px và 1440 px cho tab, ảnh, công tắc và giao diện admin.

## 22/11/2026 — Làm gọn dải ảnh phụ ở trang chi tiết

- Hai ảnh phụ hiển thị theo khung vuông, mặc định 48 px trên desktop và 44 px ở màn hình hẹp. Bộ chỉnh Ảnh phụ dùng cạnh hình vuông và áp dụng giới hạn để khung luôn gọn.
- Khi có hơn hai ảnh phụ, hiển thị lát ảnh mờ không viền và không bóng ở cả hai bên. Bấm mỗi bên để lướt theo hướng tương ứng.
- Kiểm tra đạt với npm run check và hai bài Playwright ở 320 px và 1440 px, gồm trường hợp bật hiệu ứng kính.
- Database giữ nguyên dữ liệu, cấu trúc và rules.

## 22/11/2026 — Thu gọn ảnh phụ và tạm ẩn bộ chọn ngôn ngữ

- Trang chi tiết hiển thị tối đa hai ảnh phụ đầy đủ. Khi còn ảnh, nút tiếp hiển thị một phần ảnh kế được làm mờ. Mặc định ảnh vuông 56 px, giảm còn 48 px ở màn hình hẹp. Visual Builder vẫn chỉnh được khung ảnh và có thêm các mức chiều cao nhỏ.
- Website dùng tiếng Việt trong thời gian tạm ẩn bộ chọn. Phần cấu hình và xem trước bản dịch vẫn có trong Visual Builder.
- Kiểm tra gồm 270 bài Node, lint, build, giới hạn bundle và 4 bài Playwright cho ảnh phụ và ngôn ngữ tại 320 px và 1440 px, tất cả đều đạt. Kiểm tra thêm phát hiện ngưỡng chiều cao thanh mua ở 320 px đã vượt từ bản gốc 51b99de. Bài hoàn tác trong Builder đạt khi chạy lại riêng.
- Database giữ nguyên dữ liệu, cấu trúc và rules.

## 21/11/2026 — Đồng bộ kích thước khung ảnh Chi tiết sản phẩm, rà soát toàn bộ bộ chỉnh Admin và nâng cấp giao diện thanh bên / mục lớn Admin

- **Lý do**:
  1. Khung ảnh chính và hàng ảnh phụ ở trang Chi tiết sản phẩm bị không đều và không nhận cấu hình từ Admin do nhiều quy tắc `!important` trong `src/styles/product-detail.css` (`height: var(--balanced-image-height) !important; aspect-ratio: auto !important;` và kích thước cứng `90px !important` trên `.product-detail-thumb`) ghi đè lên các thông số chiều cao, tỷ lệ khung, bo góc và cách cắt ảnh (`objectFit`) mà chủ website chỉnh trong Visual Builder.
  2. Rà soát toàn bộ các mục trên Trang chủ & Chi tiết sản phẩm phát hiện một số thuộc tính khung chưa nối ra trang thật (chiều cao/bo góc/độ dày viền ảnh phần Câu chuyện `About.jsx`, màu nền/viền/bo góc Nút chính `btnPrimary` của `Hero`, khung thẻ Ưu điểm `Features`, khung nền khối Nhận tin `Newsletter`, và chữ nút `Xem tất cả sản phẩm` ở cột `RelatedProductsSidebar`), đồng thời có 6 mục dư thừa trong danh sách chọn phần tử của `Chi tiết sản phẩm` (`pdNavigation`, `pdSectionTitle`, `relLabel`, `relHeader`, `relSection`, `relDescription`) không còn tương ứng với giao diện hiện tại.
  3. Chủ website yêu cầu làm đậm các mục lớn và nâng cấp giao diện thanh bên (sidebar) trong Admin cho rõ ràng, có điểm nhấn hơn.
- **Thay đổi chính**:
  - **Đồng bộ kích thước khung ảnh Chi tiết sản phẩm (`src/hooks/useProductPanelSize.js`, `src/components/ProductDetail.jsx`, `src/styles/product-detail.css`)**:
    - Chỉ áp dụng chiều cao cân bằng tự động (`--balanced-image-height`, tối thiểu `360px`) khi admin để chiều cao tự động (`height = 0`) và tỷ lệ mặc định (`3 / 4`); khi admin chọn chiều cao cố định hoặc tỷ lệ khung riêng (`1 / 1`, `4 / 5`, `2 / 3`, ...), khung ảnh chính giữ đúng tỷ lệ/chiều cao đã cấu hình.
    - Xóa các quy tắc `!important` khóa cứng `.product-detail-gallery`, `.product-detail-image`, `object-fit` và `.product-detail-thumb`; chuyển hàng ảnh phụ sang hiển thị flex đồng tâm với biến `--pd-thumb-size` (mặc định `88×88px` vuông đều) và `--pd-thumb-radius` đọc trực tiếp từ bộ chỉnh `Ảnh phụ`.
  - **Bổ sung đầy đủ bộ chỉnh cho từng khung, chữ, nút trên Trang chủ & loại bỏ mục dư (`src/components/About.jsx`, `src/components/Extras.jsx`, `src/components/Hero.jsx`, `src/components/RelatedProductsSidebar.jsx`, `src/lib/review-card-style.js`, `src/admin/builder/HeroPanels.jsx`, `src/admin/builder/ReviewCardSettings.jsx`, `src/admin/builder/StylePanels.jsx`, `src/admin/builder/ProductDetailPanels.jsx`, `src/admin/builder/ProductRelatedPanels.jsx`, `src/admin/builder/registry.js`)**:
    - **Câu chuyện (`About.jsx`, `Extras.jsx`)**: Truyền `image.height`, `image.radius` và `image.borderWidth` từ bộ chỉnh Hình ảnh xuống `.about-image-wrapper` thông qua `RevealBox`/`Reveal`.
    - **Hero (`Hero.jsx`, `HeroPanels.jsx`)**: Thêm bộ chỉnh màu nền, màu viền và độ bo góc cho **Nút chính (`btnPrimary`)** tương tự Nút phụ.
    - **Ưu điểm & Đánh giá & Nhận tin (`Extras.jsx`, `ReviewCardSettings.jsx`, `review-card-style.js`, `StylePanels.jsx`)**: Mở rộng `ReviewCardSettings` hỗ trợ chỉnh màu nền thẻ, bo góc, độ dày viền, màu viền và độ đệm trong (`padding`); gắn thiết lập **Khung thẻ ưu điểm** cho mục `Ưu điểm` (`featuresStyles.card`) và **Khung nhận tin** cho mục `Nhận tin` (`newsletterStyles.frame`).
    - **Sản phẩm khác (`RelatedProductsSidebar.jsx`, `registry.js`)**: Cho phép sửa nội dung chữ link **Xem tất cả sản phẩm** (`relButton.text`).
    - **Dọn bỏ 6 mục thừa trong `PRODUCT_DETAIL_FIELD_MAP` (`registry.js`, `ProductDetailPanels.jsx`, `ProductRelatedPanels.jsx`)**: Gỡ `pdNavigation`, `pdSectionTitle`, `relLabel`, `relHeader`, `relSection`, `relDescription` khỏi danh sách chọn phần tử để tránh gây rối khi chỉnh sửa.
  - **Nâng cấp giao diện Admin — Mục lớn đậm rõ & Thanh bên có điểm nhấn (`src/styles/admin.css`, `src/admin/builder/VisualBuilder.css`)**:
    - Tăng độ đậm và phân cấp thị giác cho các tiêu đề lớn (`.admin-shell h1` `font-weight: 800`, `h2`/`h3` `font-weight: 700`, tiêu đề Inspector và nhóm cài đặt `font-weight: 700–800`).
    - Thiết kế lại thanh bên `.admin-side` và `.builder-sections` với nền chuyển sắc dịu (`#ffffff` → `#fff9fb`), huy hiệu `ADMIN` cạnh thương hiệu `ORORA`, đóng khung từng nhóm công việc (`.admin-nav-group`), tiêu đề nhóm chữ in hoa đậm (`font-weight: 800`) có đường kẻ phân tách, và mục đang chọn (`.active`) nổi bật với thanh nhấn trái `3px` màu hồng đậm kèm nền gradient nhẹ.
- **File / khu vực liên quan**: `src/hooks/useProductPanelSize.js`, `src/components/ProductDetail.jsx`, `src/styles/product-detail.css`, `src/components/About.jsx`, `src/components/Extras.jsx`, `src/components/Hero.jsx`, `src/components/RelatedProductsSidebar.jsx`, `src/lib/review-card-style.js`, `src/admin/builder/HeroPanels.jsx`, `src/admin/builder/ReviewCardSettings.jsx`, `src/admin/builder/StylePanels.jsx`, `src/admin/builder/ProductDetailPanels.jsx`, `src/admin/builder/ProductRelatedPanels.jsx`, `src/admin/builder/registry.js`, `src/styles/admin.css`, `src/admin/builder/VisualBuilder.css`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **270/270** unit test đạt, `eslint .` 0 lỗi, `vite build` & ngân sách bundle đạt (`149.28 kB` gzip).
  - Playwright (`width-1440` & `width-390`): **37/37** test đạt trên `qa/admin-appearance.spec.js`, `qa/admin-consistency.spec.js`, `qa/review-card-style.spec.js`, và `qa/editor-checkout.spec.js` (1 test mobile-only bỏ qua trên `width-1440`).
- **Ảnh hưởng database**: Không thay đổi schema hay rules; các thuộc tính khung mới (`heroStyles.btnPrimary`, `featuresStyles.card`, `newsletterStyles.frame`, `relButton.text`) lưu gọn trong document cấu hình trang chủ hiện có khi quản trị viên chỉnh sửa.

## 21/11/2026 — Thêm cụm chuyển ngôn ngữ `VI` / `EN` / `JA` trên Navbar và bộ dịch đa ngôn ngữ toàn trang

- **Lý do**: Chủ website yêu cầu thêm nút chuyển ngôn ngữ tiếng Việt (`VI`), tiếng Anh (`EN`) và tiếng Nhật (`JA`) ngay trên thanh điều hướng (Navbar) để khách hàng quốc tế có thể chuyển đổi ngôn ngữ xem trang chủ và các luồng mua hàng, đồng thời cho phép quản trị viên tùy chỉnh giao diện nút chọn và bản dịch trong Admin Visual Builder.
- **Thay đổi chính**:
  - **Store ngôn ngữ & từ điển dịch tự động kết hợp bản dịch tùy chỉnh (`src/lib/i18n.js`, `src/hooks/useHomeContent.js`, `src/hooks/useProducts.js`, `src/hooks/useCategories.js`)**:
    - Xây dựng store ngôn ngữ phản ứng (`getLocale`, `setLocale`, `useLocale`) lưu lựa chọn vào `localStorage` (`orora_locale`) và đồng bộ `document.documentElement.lang`.
    - Cung cấp bộ từ điển dịch sẵn (`PHRASE_DICTIONARY`, `PRODUCT_PHRASES`) chuẩn phong cách mỹ phẩm cho toàn bộ nội dung mặc định tiếng Anh (`en`) và tiếng Nhật (`ja`), kết hợp cơ chế ưu tiên bản dịch ghi đè của admin trong `home.translations.en` / `home.translations.ja` (`localizeHomeContent`, `localizeProduct`, `translatePhrase`).
  - **Cụm nút chuyển ngôn ngữ trên Navbar & Mobile Drawer (`src/components/Navbar.jsx`, `src/styles/navbar.css`, `src/lib/navbar-links.js`)**:
    - Thêm `LanguageSwitcher` (`VI` / `EN` / `JA`) đặt cạnh nút Giỏ hàng trong `.navbar-actions` trên desktop và trong `.mobile-drawer-lang` trên menu di động.
    - Hỗ trợ chọn trực tiếp trên khung xem trước Visual Builder (`data-builder-key="navLang"`) và đọc đầy đủ cấu hình ẩn/hiện, bật/tắt từng ngôn ngữ, nhãn nút, màu nền, màu viền, màu nút đang chọn, độ bo góc và kiểu chữ.
  - **Đồng bộ đa ngôn ngữ trên toàn bộ luồng khách hàng (`src/components/ProductCard.jsx`, `src/components/CatalogFilters.jsx`, `src/components/MobileShopNav.jsx`, `src/components/ProductDetail.jsx`, `src/components/ProductPurchaseSelection.jsx`, `src/components/ProductInformation.jsx`, `src/components/ShopCart.jsx`, `src/components/OrderForm.jsx`, `src/components/OrderFormFields.jsx`, `src/components/OrderSuccessView.jsx`, `src/components/OrderTracking.jsx`, `src/components/OrderTrackingDetails.jsx`, `src/lib/order-tracking-copy.js`)**:
    - Tự động chuyển ngữ cho thẻ sản phẩm, bộ lọc danh mục, thanh điều hướng dưới mobile, trang Chi tiết sản phẩm (breadcrumb, dung tích, số lượng, nút Mua ngay/Thêm vào giỏ, các tab thông tin, hộp thoại tư vấn), Giỏ hàng, Form đặt hàng, Biên lai Đã nhận đơn và trang Tra cứu đơn hàng.
  - **Bộ chỉnh giao diện & bản dịch trong Admin Visual Builder (`src/admin/builder/LanguageSwitcherSettings.jsx`, `src/admin/builder/NavbarPanels.jsx`, `src/admin/builder/StylePanels.jsx`, `src/admin/builder/navbar-state.js`, `src/admin/builder/home-model.js`, `src/admin/builder/save-sections.js`, `src/admin/builder/element-options.js`)**:
    - Thêm phần tử **Chuyển ngôn ngữ (VI / EN / JA)** (`navLang`) vào mục **Thanh điều hướng** của Visual Builder.
    - Cho phép chỉnh nhãn nút (`VI`, `EN`, `JA`), bật/tắt từng ngôn ngữ, đổi ngôn ngữ xem trước, chỉnh màu nền/viền/nút đang chọn/bo góc/font/cỡ chữ desktop & mobile, và mở trình sửa bản dịch `EN` / `JA` theo từng khu vực (Thanh điều hướng, Mở đầu Hero, Câu chuyện & Triết lý, Bộ sưu tập & Điểm nổi bật, Đánh giá & Nhận tin, Chân trang) kèm nút **Điền gợi ý tự động**.
- **File / khu vực liên quan**: `src/lib/i18n.js`, `src/hooks/useHomeContent.js`, `src/hooks/useProducts.js`, `src/hooks/useCategories.js`, `src/components/Navbar.jsx`, `src/styles/navbar.css`, `src/lib/navbar-links.js`, `src/components/ProductCard.jsx`, `src/components/CatalogFilters.jsx`, `src/components/MobileShopNav.jsx`, `src/components/ProductDetail.jsx`, `src/components/ProductPurchaseSelection.jsx`, `src/components/ProductInformation.jsx`, `src/components/ShopCart.jsx`, `src/components/OrderForm.jsx`, `src/components/OrderFormFields.jsx`, `src/components/OrderSuccessView.jsx`, `src/components/OrderTracking.jsx`, `src/components/OrderTrackingDetails.jsx`, `src/lib/order-tracking-copy.js`, `src/admin/builder/LanguageSwitcherSettings.jsx`, `src/admin/builder/NavbarPanels.jsx`, `src/admin/builder/StylePanels.jsx`, `src/admin/builder/navbar-state.js`, `src/admin/builder/home-model.js`, `src/admin/builder/save-sections.js`, `src/admin/builder/element-options.js`, `tests/presentation-defaults.test.js`, `qa/navbar-cart.spec.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **270/270** unit test đạt, `eslint .` 0 lỗi, `vite build` & ngân sách bundle đạt (`148.82 kB` gzip).
  - Playwright (`width-1440` & `width-390`): **42/42** test đạt trên `qa/navbar-cart.spec.js`, `qa/admin-appearance.spec.js`, `qa/editor-checkout.spec.js`, và `qa/presentation-polish.spec.js` (2 test phân tách thiết bị bỏ qua đúng điều kiện).
- **Ảnh hưởng database**: Lưu cấu hình nút chuyển ngôn ngữ tại `home.navStyles.languageSwitcher` và bản dịch tùy chỉnh tại `home.translations.{en,ja}` trong document cấu hình trang chủ hiện có; không thay đổi schema hay rules.

## 21/11/2026 — Sửa lỗi Footer tự đổi `Information` → `Thông tin`, `Contact` → `Liên hệ`

- **Lý do**: Hàm `footerCopy()` trong `src/lib/footer-copy.js` có cơ chế tự dịch cứng các nhãn tiếng Anh cũ (`information`, `contact`, `about us`, `shop`, `terms & conditions`, `privacy policy`, `follow us`, `All rights reserved.`) sang tiếng Việt, khiến mỗi khi chủ website cố tình nhập `Information` hoặc `Contact` trong trình sửa Footer thì chữ bị tự động nhảy ngược lại thành `Thông tin` / `Liên hệ`.
- **Thay đổi chính**:
  - **Giữ nguyên giá trị chủ website đã lưu (`src/lib/footer-copy.js`)**: `footerCopy()` chỉ điền nhãn mặc định tiếng Việt khi trường chưa được thiết lập (`null`/`undefined`); mọi chuỗi quản trị viên đã nhập (kể cả tiếng Anh như `Information`, `Contact` hoặc chuỗi rỗng) đều được giữ nguyên ở cả trình sửa lẫn trang thật.
  - **Kiểm thử (`tests/presentation-defaults.test.js`, `qa/presentation-polish.spec.js`)**: Cập nhật unit test và Playwright test xác minh `footerCopy()` giữ nguyên nhãn tiếng Anh người quản trị nhập và chỉ điền mặc định cho trường chưa có dữ liệu.
- **File / khu vực liên quan**: `src/lib/footer-copy.js`, `tests/presentation-defaults.test.js`, `qa/presentation-polish.spec.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **269/269** unit test đạt, `eslint .` 0 lỗi, `vite build` & ngân sách bundle đạt.
  - Playwright (`width-1440` & `width-390`): **7/7** test đạt trên `qa/presentation-polish.spec.js` (1 test mobile-only bỏ qua trên desktop).
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu.

## 21/11/2026 — Hoàn thiện trải nghiệm Form đặt hàng, Màn Đã nhận đơn và Khung Chat AI

- **Lý do**: Xử lý hàng loạt điểm chưa hợp lý phát hiện qua rà soát thực tế trên 3 luồng khách hàng: Form đặt hàng (trùng dòng Tạm tính, mâu thuẫn lý do phí ship, lặp hướng dẫn chuyển khoản, viền focus trên nút `×` khi vừa mở, lệch kiểu mũi tên mở rộng, hộp thoại còn lề trên mobile), Màn Đã nhận đơn (sai thứ tự ưu tiên, chân trang yếu), và Khung Chat AI (lộ thông báo nội bộ khi chưa cấu hình Zalo, cắt biểu tượng, tiêu đề chào quá lớn, thừa nhãn "Bạn", viền kép ở ô nhập).
- **Thay đổi chính**:
  - **Form đặt hàng (`src/components/OrderFormFields.jsx`, `src/components/ModalDialog.jsx`, `src/styles/global.css`, `src/styles/checkout.css`)**:
    - Ẩn dòng `Tạm tính` trùng lặp khi chưa có phí giao hàng (`shipping.fee === null`), chỉ giữ 1 dòng `Tạm tính (chưa gồm phí giao)`.
    - Hiển thị đúng `shipping.reason` từ `shippingFeeFor()` tại dòng phí giao hàng để khớp hoàn toàn cả 3 tình huống (chưa chọn địa chỉ / chưa có biểu phí / chưa bật tính phí).
    - Bỏ dòng hướng dẫn phương thức thanh toán bị lặp lại dưới khung tóm tắt (giữ bản ngay trong từng lựa chọn thanh toán). Link chính sách giữ `target="_blank" rel="noopener noreferrer"` để không làm mất dữ liệu đang nhập.
    - Focus vào tiêu đề hộp thoại (`tabIndex={-1}`, ẩn outline focus lập trình) thay vì nút đóng `×` khi mở `ModalDialog`.
    - Thống nhất mũi tên mở rộng dạng chevron xoay mượt trên cả `.checkout-note summary` và `.order-received-details summary`.
    - Trên mobile (`≤ 768px`), `.order-form-modal[open]:not(.checkout-preview)` hiển thị toàn màn hình (`100%`, không lề, không bo góc).
  - **Màn Đã nhận đơn hàng (`src/components/OrderSuccessView.jsx`, `src/lib/checkout-presentation.js`, `src/styles/checkout.css`)**:
    - Sắp xếp lại theo thứ tự ưu tiên: **Mã đơn** → **Bước tiếp theo & Thông tin chuyển khoản** → **Chi tiết đơn & Người nhận** → **Lưu ảnh biên lai / Xác nhận nhanh**.
    - Nâng cấp chân trang thành 2 nút rõ ràng: nút phụ **Tra cứu đơn** (dạng nút viền gắn sẵn `?code=...`) và nút chính **Tiếp tục mua sắm** (nút hồng nổi bật; vẫn giữ khả năng đổi chữ trong Visual Builder).
  - **Khung Chat AI (`src/components/ChatButton.jsx`, `src/components/ChatChannelChooser.jsx`, `src/components/ChatPanel.jsx`, `src/styles/chat-button.css`, `qa/chat-popup-side.spec.js`)**:
    - Khi chưa cấu hình Zalo (chỉ có 1 kênh AI), bấm nút chat hoặc gợi ý sẽ mở thẳng khung chat AI; thông báo nội bộ `Zalo chưa được cấu hình...` chỉ hiện ở chế độ xem trước admin (`preview`), không bao giờ lộ ra khách.
    - Sửa lỗi cắt biểu tượng `✧` ở đầu vùng tin nhắn, thu gọn tiêu đề lời chào (`17px` gọn gàng cho khung ~310px, vẫn tôn trọng biến tùy chỉnh admin), bỏ nhãn `"Bạn"` thừa trên bong bóng tin nhắn của khách, và xóa viền kép trên `textarea` của ô nhập liệu.
- **File / khu vực liên quan**: `src/components/OrderFormFields.jsx`, `src/components/ModalDialog.jsx`, `src/components/OrderSuccessView.jsx`, `src/lib/checkout-presentation.js`, `src/styles/global.css`, `src/styles/checkout.css`, `src/components/ChatButton.jsx`, `src/components/ChatChannelChooser.jsx`, `src/components/ChatPanel.jsx`, `src/styles/chat-button.css`, `qa/chat-popup-side.spec.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **269/269** unit test đạt, `eslint .` 0 lỗi, `vite build` & ngân sách bundle đạt (`136.90 kB` gzip).
  - Playwright (`width-1440` & `width-390`): **32/32** test đạt trên `qa/editor-checkout.spec.js`, `qa/order-receipt.spec.js`, `qa/chat-popup-side.spec.js`, `qa/chat-liquid.spec.js`, và `qa/glass-surfaces.spec.js` (2 test phân tách thiết bị bỏ qua đúng điều kiện).
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu.

## 21/11/2026 — Tối ưu hiệu năng, giảm giật lag cho Form đặt hàng

- **Lý do**: Người dùng phản ánh form đặt hàng có cảm giác lag khi mở, cuộn và gõ chọn địa chỉ; kiểm tra cho thấy nguyên nhân chính đến từ `backdrop-filter: blur(4px)` toàn màn hình trên `dialog::backdrop` chạy chồng lên hiệu ứng cánh hoa rơi nền, kết hợp `backdrop-filter` glass trên mobile, `scrollIntoView` cưỡng bức trên mỗi lần gõ phím trong `AddressSelect`, và thời lượng mở modal `420ms` kèm re-render không cần thiết.
- **Thay đổi chính**:
  - **Loại bỏ GPU blur toàn màn hình & tạm dừng cánh hoa nền (`src/styles/global.css`, `src/styles/checkout.css`)**:
    - Bỏ `backdrop-filter: blur(4px)` ở `.orora-modal::backdrop`, thay bằng lớp phủ tối dịu (`rgba(32, 16, 26, .48)`), thêm `overscroll-behavior: contain` và tạm dừng hiệu ứng `.petal` (`animation-play-state: paused`) khi bất kỳ hộp thoại modal nào đang mở.
    - Tắt rõ `backdrop-filter` trên `.order-form-modal.orora-modal` (nền trắng đặc) để tránh lớp kính kép gây nặng khi cuộn trên mobile.
  - **Giảm reflow khi tìm địa chỉ (`src/components/AddressSelect.jsx`)**: Chỉ gọi `scrollIntoView({ block: "nearest" })` khi điều hướng bằng phím mũi tên (`ArrowDown`/`ArrowUp`) thay vì chạy trên mỗi ký tự gõ, và giới hạn danh sách hiển thị tối đa `40` mục mỗi lần lọc.
  - **Mở form nhanh hơn & giảm re-render (`src/components/OrderForm.jsx`, `src/components/OrderFormFields.jsx`)**: Rút ngắn `motionDuration` của form đặt hàng xuống `240ms`, memoize `modalStyle`/`titleStyle`/`shippingProp`/`methods` trong `OrderForm.jsx` và bọc `OrderFormFields` bằng `React.memo` kèm `useMemo` cho toàn bộ style cấu hình.
- **File / khu vực liên quan**: `src/styles/global.css`, `src/styles/checkout.css`, `src/components/AddressSelect.jsx`, `src/components/OrderForm.jsx`, `src/components/OrderFormFields.jsx`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **269/269** unit test đạt, `eslint .` 0 lỗi, `vite build` & ngân sách bundle đạt.
  - Playwright (`width-1440` & `width-390`): **25/25** test đạt trên `qa/editor-checkout.spec.js`, `qa/glass-surfaces.spec.js`, và `qa/petals-icons.spec.js` (1 test mobile-only bỏ qua trên `width-1440`).
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu.

## 21/11/2026 — Bỏ phần `/ dung tích` bên cạnh giá sản phẩm và sắp xếp lại cụm nút mua hàng

- **Lý do**: Chủ website yêu cầu bỏ phần `/ 180ml` dư thừa bên cạnh giá ở trang Chi tiết sản phẩm (vì dung tích đã chọn ngay bên dưới) và sắp xếp lại vị trí các nút mua hàng cho hợp lý, đồng đều kích thước.
- **Thay đổi chính**:
  - **Hiển thị giá gọn sạch (`src/components/ProductDetail.jsx`)**: Xóa phần `/ {variant.label}` bên cạnh giá sản phẩm (`349.000 đ` thay vì `349.000 đ / 180ml`); dung tích đã chọn vẫn hiển thị rõ ở phần chọn Dung tích và dòng tóm tắt trong thanh Mua ngay.
  - **Bố cục cụm nút mua hàng (`src/components/ProductDetail.jsx`, `src/styles/product-detail.css`)**:
    - Đưa thanh **Mua ngay + Giỏ hàng** (hành động chính) lên **trên cùng**, ngay dưới bộ chọn Số lượng, với độ rộng thống nhất `440px` trên desktop.
    - Đưa cụm kênh phụ (**Facebook / Tiktok** và nút **Tư vấn** nếu bật) xuống **bên dưới** trong `.purchase-channels-block` có cùng độ rộng `440px` để thẳng mép hai bên, với tiêu đề mặc định gọn hơn (`Hoặc mua qua`, vẫn giữ đầy đủ chữ/kiểu chỉnh trong Visual Builder).
  - **Kiểm thử (`qa/editor-checkout.spec.js`)**: Cập nhật kiểm tra xác minh không còn `.product-price-variant` cạnh giá chính và dung tích vẫn hiện trong `.product-mobile-buy-total`.
- **File / khu vực liên quan**: `src/components/ProductDetail.jsx`, `src/styles/product-detail.css`, `qa/editor-checkout.spec.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **269/269** unit test đạt, `eslint .` 0 lỗi, `vite build` & ngân sách bundle đạt.
  - Playwright (`width-1440` & `width-390`): **17/17** test đạt trên `qa/editor-checkout.spec.js` và `qa/product-detail-mobile.spec.js` (1 test mobile-only bỏ qua trên `width-1440`).
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu.

## 21/11/2026 — Sửa lỗi nút Chat AI bị nhảy vị trí trên desktop ở trang Chi tiết sản phẩm

- **Lý do**: Trên desktop (`≥ 769px`), khung `.product-mobile-buy` nằm trong luồng nội dung (`position: relative`) thay vì cố định dưới đáy như trên mobile, nhưng `dock()` trong `ChatButton.jsx` vẫn lấy `getBoundingClientRect().top` của nó để đẩy nút chat lên trên — khiến nút chat bị nhảy lên giữa hoặc đầu màn hình mỗi khi người dùng cuộn hoặc bấm chuyển các mục trong trang chi tiết sản phẩm.
- **Thay đổi chính**:
  - **Chỉ né thanh mua cố định (`src/components/ChatButton.jsx`)**: Kiểm tra `getComputedStyle(buyBar).position === "fixed"` (và loại trừ `.is-preview`) trước khi tính khoảng né `aboveBuy` trong `dock()`. Nhờ vậy, trên mobile nút chat vẫn tự né thanh mua cố định phía dưới, còn trên desktop nút chat luôn neo ổn định ở góc dưới.
  - **Kiểm thử hồi quy (`qa/chat-popup-side.spec.js`)**: Thêm test xác minh trên desktop (`width-1440`) khi có thẻ `.product-mobile-buy` dạng `position: relative` ở giữa trang, nút chat vẫn neo ổn định ở đáy màn hình và không nhảy khi DOM thay đổi.
- **File / khu vực liên quan**: `src/components/ChatButton.jsx`, `qa/chat-popup-side.spec.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **269/269** unit test đạt, `eslint .` 0 lỗi, `vite build` & ngân sách bundle đạt.
  - Playwright (`width-1440` & `width-390`): **9/9** test đạt trên `qa/chat-popup-side.spec.js`, `qa/chat-liquid.spec.js`, và `qa/product-information-tabs.spec.js` (1 test desktop-only bỏ qua trên `width-390`).
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu.

## 21/11/2026 — Thiết kế lại giao diện trang Tra cứu đơn hàng (UI & tùy chỉnh Admin)

- **Lý do**: Chủ website yêu cầu thiết kế lại giao diện trang tra cứu đơn hàng cho tinh tế, rõ phân cấp và đồng bộ phong cách thương hiệu ORORA trên cả máy tính lẫn điện thoại, đồng thời giữ đầy đủ khả năng chỉnh nội dung & kiểu hiển thị trong trang quản trị.
- **Thay đổi chính**:
  - **Bố cục trang & thẻ tra cứu (`src/components/OrderTracking.jsx`, `src/components/OrderTrackingSearch.jsx`, `src/styles/order-tracking.css`)**:
    - Đưa phần tiêu đề trang sang bố cục căn giữa thoáng gọn với thanh `← Trở về trang chủ` nhẹ ở góc trên.
    - Nâng cấp thẻ tra cứu (`order-tracking-panel`) với đổ bóng mềm, thanh chuyển chế độ dạng segmented pill có biểu tượng (Số điện thoại / Mã đơn), lưới 2 cột cân đối cho chế độ tra mã đơn trên màn hình rộng, hiệu ứng focus dịu và dòng ghi chú bảo mật có biểu tượng khiên ở chân thẻ.
    - Thiết kế lại mục **Hướng dẫn & hỗ trợ** thành thẻ gấp/mở gọn có mũi tên xoay và lưới 3 bước nằm ngang trên desktop (xếp dọc trên mobile).
  - **Danh sách đơn & chi tiết đơn (`src/components/OrderTracking.jsx`, `src/components/OrderTrackingDetails.jsx`, `src/styles/order-tracking.css`)**:
    - Thêm nhãn trạng thái phân màu ngữ nghĩa (`data-status`: mới nhận, đã xác nhận, đang giao, hoàn tất, đã hủy), thẻ kết quả có hiệu ứng hover nhẹ và bố cục 3 tầng gọn gàng trên mobile (không còn lưới 2×2 chật).
    - Nâng cấp thanh tiến trình đơn hàng (`order-tracking-steps`) thành stepper nối liền (nằm ngang trên desktop, timeline dọc trên mobile) với dấu `✓` cho các bước đã qua và vòng nhấn cho bước hiện tại; hộp **Bước tiếp theo** và hộp **Chi tiết số tiền** dùng nền phụ dịu mắt.
  - **Tùy chỉnh trong Admin (`src/admin/OrderTrackingSettings.jsx`, `src/lib/order-tracking-copy.js`, `src/admin/controls/color-defaults.js`)**:
    - Bổ sung tùy chọn **Màu nền phụ (tab / hộp gợi ý)** (`surface` → `--tracking-surface`) trong `Kiểu chữ & khung`, mở rộng khoảng đệm mặc định `24px` (8–40px) và chiều cao ô mặc định `46px` (44–60px), áp dụng đồng bộ giữa bản xem trước admin và trang thật.
  - **Kiểm thử (`tests/order-tracking-copy.test.js`)**: Cập nhật kiểm tra giá trị mặc định mới và xác minh biến `--tracking-surface`.
- **File / khu vực liên quan**: `src/components/OrderTracking.jsx`, `src/components/OrderTrackingSearch.jsx`, `src/components/OrderTrackingDetails.jsx`, `src/styles/order-tracking.css`, `src/admin/OrderTrackingSettings.jsx`, `src/lib/order-tracking-copy.js`, `src/admin/controls/color-defaults.js`, `tests/order-tracking-copy.test.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **269/269** unit test đạt, `eslint .` 0 lỗi, `vite build` và ngân sách bundle đạt (`136.84 kB` gzip).
  - Playwright (`width-390` & `width-1440`): **20/20** test đạt trên `qa/tracking-layout.spec.js` và `qa/admin-appearance.spec.js`.
- **Ảnh hưởng database**: Chỉ bổ sung khóa tùy chọn `orderTrackingText.styles.surface` trên cấu hình giao diện khi quản trị viên chủ động đổi màu; không thay đổi schema hay rules.

## 21/11/2026 — Sửa 7 lỗi sau kiểm thử hệ thống Email (A–G: chèn biến mẫu, mã lỗi 5.1.x, kiểm tra lô chiến dịch, fallback tra cứu Outlook, điền sẵn `?code=`, chặn đăng ký lại, đồng bộ nhãn)

- **Lý do**: Xử lý 7 vấn đề phát hiện khi chạy thử bản nâng cấp hệ thống Email trước đó (chèn biến làm 409 `template_changed`, mã `550` chung bị coi nhầm là lỗi người nhận, tự loại `bounced` chưa chạy theo lô và chưa có bộ lọc, cửa sổ cố định của `checkBatch` làm bỏ sót thư cũ, trang tra cứu đơn chưa đọc `?code=`, người đã hủy đăng ký/bounce vẫn bị kích hoạt lại khi gửi form đăng ký, và còn sót nhãn cũ `"Đã nhận"` / trùng mục lọc `"Cần kiểm tra"`).
- **Thay đổi chính**:
  - **A — Chèn biến không giữ `templateRef` cũ (`src/admin/MailWriter.jsx`)**: `insertToken` bỏ `templateRef` khi chèn biến vào mẫu đã chọn để tránh lỗi `409 template_changed` lúc gửi.
  - **B — Phân biệt chính xác lỗi riêng người nhận (`5.1.x`) & tự chuyển `bounced` (`server/newsletter-admin.js`)**: `sendBatch` chỉ coi là lỗi riêng người nhận khi có mã chi tiết SMTP `5.1.x` (`/^5\.1\.\d+$/`) hoặc `recipientRejected === true`, đồng thời cập nhật ngay `status: "bounced"` trên `newsletterSubscribers/{id}`. Mã `550` chung phía người gửi (ví dụ `5.7.60`) sẽ dừng chiến dịch an toàn.
  - **C — Kiểm tra toàn bộ chiến dịch & bộ lọc `Bị trả lại` (`server/newsletter-admin.js`, `src/admin/CampaignOutlookStatus.jsx`, `src/admin/NewsletterAdmin.jsx`)**:
    - Thêm action `checkCampaignBatchOutlook` quét tối đa 30 người nhận mỗi đợt chiến dịch bằng `syncOutlookBatch` và tự động chuyển các địa chỉ bị trả lại sang `status: "bounced"`.
    - Thêm nút **Kiểm tra toàn bộ** trong chi tiết chiến dịch và thêm tùy chọn lọc `Bị trả lại` (`bounced`) trong danh sách người đăng ký.
  - **D — Fallback tra cứu chính xác khi quét theo lô không thấy (`server/outlook-status.js`)**: Với bản ghi có kết quả `not_found` trong `check.checkBatch` (do nằm ngoài cửa sổ 100 thư gửi / 150 thư nhận gần nhất), tự động gọi lại `check(record)` để dò chính xác theo `internetMessageId`.
  - **E — Tự điền mã đơn từ `?code=` trên trang tra cứu (`src/components/OrderTracking.jsx`, `server/order-mail.js`)**: Trang tra cứu đọc tham số `?code=` từ URL, chuyển sang chế độ tra cứu theo mã, điền sẵn mã đơn và đưa con trỏ vào ô nhập 4 số cuối SĐT; cập nhật `DEFAULT_ORDER_MESSAGE` ghi rõ gợi ý nhập 4 số cuối SĐT cạnh `{{trackingUrl}}`.
  - **F — Không kích hoạt lại email đã hủy đăng ký hoặc bị trả lại (`server/newsletter.js`)**: Trong transaction đăng ký, nếu bản ghi đã ở trạng thái `unsubscribed` hoặc `bounced`, giữ nguyên trạng thái và trả về `"exists"` mà không gửi lại thư chào.
  - **G — Đồng bộ toàn bộ nhãn còn sót (`src/admin/NewsletterAdmin.jsx`, `src/admin/OrderMailHistory.jsx`, `src/admin/email-export.js`, `tests/email-export.test.js`)**: Chuyển các nhãn cũ `"Đã nhận"` sang `"Đã gửi đi"` trong thông báo hoàn tất, bảng người đăng ký, ghi chú lịch sử thư đơn và file xuất Excel; gộp hai mục lọc trùng tên `"Cần kiểm tra"` (`stuck` + `unknown`) thành một mục `needs_check`.
  - **Kiểm thử (`tests/newsletter.test.js`, `tests/email-export.test.js`)**: Bổ sung 3 unit test mới kiểm tra chặn đăng ký lại (`unsubscribed`/`bounced`), phân biệt `550` chung vs `5.1.1` auto-bounce trong `sendBatch`, và `checkCampaignBatchOutlook` tự động chuyển `bounced`; cập nhật kỳ vọng nhãn trong `tests/email-export.test.js`.
- **File / khu vực liên quan**: `src/admin/MailWriter.jsx`, `server/newsletter-admin.js`, `src/admin/CampaignOutlookStatus.jsx`, `src/admin/NewsletterAdmin.jsx`, `server/outlook-status.js`, `src/components/OrderTracking.jsx`, `server/order-mail.js`, `server/newsletter.js`, `src/admin/OrderMailHistory.jsx`, `src/admin/email-export.js`, `tests/newsletter.test.js`, `tests/email-export.test.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **269/269** unit test đạt, `eslint .` 0 lỗi, `vite build` và ngân sách bundle đạt (`136.84 kB` gzip).
  - Playwright (`width-390`): **14/14** test đạt trên `qa/admin-appearance.spec.js`, `qa/admin-confirm.spec.js`, và `qa/tracking-layout.spec.js`.
- **Ảnh hưởng database**: Cập nhật `status: "bounced"` (kèm `bouncedAt`) trên `newsletterSubscribers/{id}` khi `sendBatch` gặp lỗi người nhận `5.1.x` hoặc khi `checkCampaignBatchOutlook` phát hiện thư bị trả lại; không thay đổi schema hay rules.

## 21/11/2026 — Nâng cấp độ tin cậy hệ thống Email (Graph headers, tự chặn bounce, quét NDR 1 lần, thống nhất trạng thái)

- **Lý do**: Xử lý các lỗi kỹ thuật và điểm chưa đồng bộ trong hệ thống gửi/kiểm tra email được phát hiện qua rà soát (header `List-Unsubscribe` trên Microsoft Graph, thiếu `trackingUrl`/`total` trong `hasOrderTokens`, địa chỉ bounce không tự bị loại khỏi chiến dịch, 1 địa chỉ lỗi làm dừng cả chiến dịch, quét NDR lặp nhiều lần gây tốn quota Graph, chèn biến luôn nối cuối nội dung, và từ vựng trạng thái thư khác nhau giữa 3 màn hình).
- **Thay đổi chính**:
  - **Microsoft Graph & Header (`server/microsoft-mail.js`)**: Chỉ gửi header tùy chỉnh bắt đầu bằng `x-` (`x-orora-mail-id`) trong `internetMessageHeaders` của Graph JSON để tránh bị Microsoft Graph từ chối khi bật `MS_MAIL_TRANSPORT=graph` (SMTP mặc định vẫn gửi đầy đủ `List-Unsubscribe` / `List-Unsubscribe-Post`).
  - **Một nguồn chân lý cho biến đơn hàng (`src/lib/template-kinds.js`, `server/order-mail.js`)**: Chuyển `ORDER_TOKENS` sang `src/lib/template-kinds.js` và sinh regex `hasOrderTokens` trực tiếp từ `ORDER_TOKENS` (bao gồm `trackingUrl` và `total`). Cập nhật `DEFAULT_ORDER_MESSAGE` dùng `Tổng dự kiến`, thêm `{{trackingUrl}}` (tự gắn `?code=...`), bỏ email viết cứng `sales@ororavn.com`.
  - **Tự động chặn địa chỉ bị trả lại & không dừng cả chiến dịch vì 1 người nhận lỗi (`server/newsletter-admin.js`, `src/admin/NewsletterAdmin.jsx`)**:
    - Khi `checkWelcomeOutlook` hoặc `checkCampaignOutlook` phát hiện `bounced`, tự động chuyển `status: "bounced"` trên `newsletterSubscribers/{id}` để loại khỏi các chiến dịch sau.
    - Trong `sendBatch`, phân biệt lỗi riêng của người nhận (`recipientRejected` / `mail_recipient_rejected` / SMTP `550`/`551`/`553`) để ghi nhận `failed` và gửi tiếp thay vì dừng cả chiến dịch; lỗi xác thực/cấu hình toàn cục vẫn dừng an toàn.
  - **Quét NDR gộp 1 lần & phát hiện thư `stuck` thật (`server/outlook-status.js`, `server/orders.js`)**:
    - Bổ sung `check.checkBatch` và `syncOutlookBatch` để tải Sent Items & NDR **1 lần duy nhất** từ mốc thời gian cũ nhất của cả lô rồi đối chiếu trong bộ nhớ thay vì quét lặp lại cho từng thư.
    - Dùng `effectiveMailState(ev, clock())` trong `checkAllOrderOutlook` để phát hiện cả thư `sending` bị kẹt quá 5 phút.
  - **Soạn thư & thống nhất từ vựng trạng thái (`src/admin/MailWriter.jsx`, `src/admin/order-api.js`, `src/admin/OutlookCheck.jsx`, `src/admin/NewsletterAdmin.jsx`, `qa/admin-confirm.spec.js`)**:
    - Nút chèn biến trong `MailWriter.jsx` chèn đúng tại vị trí con trỏ của cả **Tiêu đề** và **Nội dung**, và đồng bộ link xem trước `{{trackingUrl}}` có `?code=`.
    - Thống nhất nhãn trạng thái gọn rõ: `Chưa gửi`, `Đang gửi`, `Đã gửi đi`, `Bị trả lại`, `Gửi lỗi`, `Cần kiểm tra`.
  - **Kiểm thử (`tests/order-flow-and-stock.test.js`)**: Thêm 2 unit test cho Graph `x-*` headers + `hasOrderTokens` (`trackingUrl`, `total`), tự động chặn subscriber `bounced`, và tiếp tục chiến dịch khi 1 người nhận bị từ chối.
- **File / khu vực liên quan**: `server/microsoft-mail.js`, `src/lib/template-kinds.js`, `server/order-mail.js`, `server/outlook-status.js`, `server/orders.js`, `server/newsletter-admin.js`, `src/admin/MailWriter.jsx`, `src/admin/order-api.js`, `src/admin/OutlookCheck.jsx`, `src/admin/NewsletterAdmin.jsx`, `tests/order-flow-and-stock.test.js`, `qa/admin-confirm.spec.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **266/266** unit test đạt, `eslint .` 0 lỗi, `vite build` và ngân sách bundle đạt (`136.84 kB` gzip).
  - Playwright (`width-390`): **11/11** test đạt trên `qa/admin-confirm.spec.js` và `qa/admin-appearance.spec.js`.
- **Ảnh hưởng database**: Bổ sung giá trị trạng thái `status: "bounced"` (kèm `bouncedAt`) trên tài liệu `newsletterSubscribers/{id}` khi kiểm tra Outlook phát hiện thư bị trả lại; không thay đổi schema/rules hiện có.

## 21/11/2026 — Chuyển phóng to ảnh sản phẩm sang dạng phóng trực tiếp theo vị trí con trỏ (không mở popup riêng)

- **Lý do**: Chủ website yêu cầu di chuột vào vị trí nào trên ảnh sản phẩm thì phóng to trực tiếp ngay tại chỗ đó thay vì mở cửa sổ popup Lightbox riêng.
- **Thay đổi chính**:
  - **Phóng to trực tiếp trên khung ảnh (`src/components/ProductDetail.jsx`, `src/styles/product-detail.css`)**:
    - Bỏ hoàn toàn popup `ProductImageLightbox` khỏi trang Chi tiết sản phẩm.
    - Trên desktop: di chuột vào ảnh tự động phóng to `2.15×` ngay tại tọa độ con trỏ (`--zoom-x`, `--zoom-y`, cập nhật trực tiếp qua style DOM mượt 60fps) và tự nạp ảnh độ phân giải cao `w_1600`; rời chuột khỏi ảnh hoặc đưa chuột vào nút `‹` / `›` sẽ tự thu về `1×`.
    - Trên mobile: chạm trực tiếp để bật/tắt phóng to tại điểm chạm và kéo ngón tay theo hướng tự nhiên (ảnh di chuyển cùng chiều ngón tay thay vì ngược chiều), kèm chặn sự kiện chuột giả lập sau thao tác chạm; vuốt ngang khi ở mức `1×` để đổi ảnh.
  - **Kiểm thử (`qa/editor-checkout.spec.js`)**: Cập nhật test xác minh di chuột vào ảnh kích hoạt `data-zooming="true"`, cập nhật đúng `--zoom-x`/`--zoom-y`, nạp ảnh `w_1600`, không mở bất kỳ `dialog` nào và tự tắt khi rời chuột.
- **File / khu vực liên quan**: `src/components/ProductDetail.jsx`, `src/styles/product-detail.css`, `qa/editor-checkout.spec.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **264/264** unit test đạt, `eslint .` 0 lỗi, `vite build` và ngân sách bundle đạt (`136.83 kB` gzip).
  - Playwright (`width-1440` & `width-390`): **15/15** test đạt trên `qa/editor-checkout.spec.js` (1 test mobile-only bỏ qua trên desktop).
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu.

## 21/11/2026 — Bỏ nút "Phóng to ảnh" riêng lẻ, nâng cấp trải nghiệm xem & phóng to ảnh sản phẩm chuẩn e-commerce

- **Lý do**: Nút `Phóng to ảnh` đặt bên dưới ảnh chính làm thừa chi tiết và không tự nhiên bằng thao tác bấm/chạm trực tiếp vào ảnh như các trang thương mại điện tử lớn.
- **Thay đổi chính**:
  - **Thư viện ảnh chính (`src/components/ProductDetail.jsx`, `src/styles/product-detail.css`)**:
    - Xóa bỏ nút `Phóng to ảnh` rời dưới ảnh.
    - Cho phép bấm/chạm trực tiếp lên ảnh chính (hoặc nhấn `Enter`/`Space`) để mở khung xem ảnh phóng to (`cursor: zoom-in`), kèm hiệu ứng phóng nhẹ khi di chuột trên desktop và biểu tượng kính lúp nhỏ gọn ở góc ảnh.
    - Khi sản phẩm có nhiều ảnh, hiển thị nút mũi tên `‹` / `›` khi di chuột trên desktop, hỗ trợ vuốt ngang trên mobile và phím `←` / `→`, kèm huy hiệu số thứ tự ảnh (`1 / N`).
  - **Khung xem ảnh phóng to (`src/components/ProductImageLightbox.jsx`, `src/styles/product-detail.css`)**:
    - Hỗ trợ chạm trực tiếp vào ảnh để phóng to/thu về `100% ↔ 200%`, kéo để lia ảnh khi đang phóng to, pinch 2 ngón trên mobile, và chuyển ảnh ngay trong Lightbox bằng nút `‹` / `›`, vuốt ngang hoặc phím `←` / `→`.
    - Tinh gọn thanh điều khiển sang dạng pill (`−`, `100%`, `+` và bộ đếm `1 / N`) kèm dòng gợi ý thao tác ngắn.
- **File / khu vực liên quan**: `src/components/ProductDetail.jsx`, `src/components/ProductImageLightbox.jsx`, `src/styles/product-detail.css`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **264/264** unit test đạt, `eslint .` 0 lỗi, `vite build` và ngân sách bundle đạt (`136.84 kB` gzip).
  - Playwright (`width-1440` & `width-390`): **15/15** test đạt trên `qa/editor-checkout.spec.js` (gồm luồng mở lightbox, phóng to, kéo lia ảnh và đóng bằng `Escape`).
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu.

## 20/11/2026 — Đưa nút Giỏ hàng (kèm biểu tượng SVG) vào thanh Mua ngay và thêm tùy chọn ẩn nút Tư vấn

- **Lý do**: Nút giỏ hàng đặt cạnh giá trên cùng chưa hợp lý và bị trống biểu tượng do `productCart` chưa có mặc định trong `ButtonIcon`; chủ website muốn đặt nút giỏ hàng ngay bên cạnh giá tạm tính & nút **Mua ngay** ở thanh dưới và tạm ẩn nút **Tư vấn** theo tùy chọn quản trị.
- **Thay đổi chính**:
  - **Thanh Mua ngay (`src/components/ProductDetail.jsx`, `src/styles/product-detail.css`)**:
    - Đưa giá sản phẩm phía trên về dạng sạch gọn ban đầu.
    - Chuyển nút biểu tượng giỏ hàng (`.product-buy-cart-btn`, kèm SVG giỏ hàng mặc định qua `ButtonIcon allowHidden={false}`) vào trong thanh `.product-mobile-buy` ngay giữa giá tạm tính và nút **Mua ngay** (đồng bộ trên cả desktop và mobile, vẫn giữ tùy chỉnh `pdAddToCart`).
  - **Tùy chọn bật/tắt nút Tư vấn (`src/admin/builder/ProductContactSettings.jsx`, `src/components/ProductDetail.jsx`)**:
    - Thêm công tắc `Hiện nút Tư vấn trên trang sản phẩm` (`showTrigger`, mặc định tắt) trong Visual Builder; trang thật ẩn nút Tư vấn khi tắt và Visual Builder hiển thị mờ để quản trị viên vẫn bấm bật lại được bất kỳ lúc nào.
  - **Kiểm thử (`qa/editor-checkout.spec.js`)**: Chỉ định rõ selector `.product-mobile-buy .product-mobile-buy-cta` khi kiểm tra trạng thái hết hàng.
- **File / khu vực liên quan**: `src/components/ProductDetail.jsx`, `src/styles/product-detail.css`, `src/admin/builder/ProductContactSettings.jsx`, `qa/editor-checkout.spec.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **264/264** unit test đạt, `eslint .` 0 lỗi, `vite build` và ngân sách bundle đạt (`136.84 kB` gzip).
  - Playwright (`width-1440` & `width-390`): **15/15** test đạt trên `qa/editor-checkout.spec.js` (1 test mobile-only bỏ qua trên desktop).
- **Ảnh hưởng database**: Không thay đổi schema hay dữ liệu; bổ sung trường tùy chọn `productDetailStyles.contactActions.showTrigger` (mặc định `false`).

## 20/11/2026 — Bổ sung chức năng Kiểm tra toàn bộ mail 1 lần để phát hiện thư lỗi / trả lại

- **Lý do**: Quản trị viên cần kiểm tra 1 lần toàn bộ email đơn hàng gần đây thay vì phải mở từng đơn để kiểm tra Outlook thủ công.
- **Thay đổi chính**:
  - **Backend (`server/orders.js`)**: Thêm action `checkAllOrderOutlook` trên `POST /api/admin-orders` để quét song song có giới hạn (4 luồng đồng thời, tối đa 30 thư từ tối đa 30 đơn gần nhất) qua `syncOutlookStatus`, đồng thời tổng hợp cả thư lỗi gửi cục bộ (`failed`, `stuck`, `unknown`), thư bị trả lại (`bounced` / NDR) và thư gửi chậm (`delayed`).
  - **Giao diện Admin (`src/admin/OrdersAdmin.jsx`, `src/admin/OrderMailHistory.jsx`)**:
    - Thêm nút **Kiểm tra toàn bộ mail** ở đầu trang `Đơn hàng` (kèm nút **Lọc xem thư lỗi** ngay trên thông báo nếu phát hiện lỗi) và đầu mục `Lịch sử email` (cập nhật trạng thái Outlook trực tiếp trên danh sách).
  - **Kiểm thử (`tests/order-flow-and-stock.test.js`)**: Thêm unit test cho `checkAllOrderOutlook` xác minh tổng hợp thư bình thường, thư trả lại (NDR) và thư lỗi gửi.
- **File / khu vực liên quan**: `server/orders.js`, `src/admin/OrdersAdmin.jsx`, `src/admin/OrderMailHistory.jsx`, `tests/order-flow-and-stock.test.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **264/264** unit test đạt, `eslint .` 0 lỗi, `vite build` và ngân sách bundle đạt (`136.84 kB` gzip).
- **Ảnh hưởng database**: Chỉ cập nhật trường `outlook` trên các tài liệu `orders/{id}/mailEvents/{eventId}` đã tồn tại giống luồng kiểm tra đơn lẻ, không thay đổi schema hay rules.

## 20/11/2026 — Sắp xếp trực tiếp trên tiêu đề cột Đơn hàng và tải tức thì tab Đơn hàng, Kiểm kho, Email

- **Lý do**: Quản trị viên muốn bấm trực tiếp vào từng tiêu đề cột trong bảng Đơn hàng để sắp xếp (bỏ hộp chọn `Sắp xếp đơn` thừa ở trên) và khắc phục tình trạng phải chờ tải lại từ đầu mỗi lần bấm vào các mục `Đơn hàng`, `Kiểm kho`, `Email`.
- **Thay đổi chính**:
  - **Sắp xếp trực tiếp trên tiêu đề cột (`src/admin/OrdersAdmin.jsx`, `src/styles/admin.css`)**:
    - Bỏ dropdown `Sắp xếp đơn` trên thanh lọc.
    - Chuyển toàn bộ 7 tiêu đề cột (`Mã đơn / Ngày đặt`, `Người mua`, `Sản phẩm`, `Giá trị đơn`, `Trạng thái`, `Thanh toán`, `Thư xác nhận`) thành nút bấm sắp xếp tăng/giảm trực tiếp kèm `aria-sort` và mũi tên chỉ hướng (`↑`/`↓`/`↕`).
  - **Cache SWR & tải trước nền cho Admin (`src/admin/admin-cache.js`, `src/admin/AdminApp.jsx`, `src/admin/OrdersAdmin.jsx`, `src/admin/InventoryAdmin.jsx`, `src/admin/NewsletterAdmin.jsx`)**:
    - Tạo bộ nhớ đệm in-memory dùng chung `src/admin/admin-cache.js` kèm chống gọi trùng (`dedupe`) cho `Đơn hàng`, `Kiểm kho`, `Email`.
    - Tải trước nền (chỉ đọc GET + preload JS chunk) sau 500ms khi vào Admin và khi di chuột/focus vào nút menu bên trái; xóa cache khi đăng xuất.
    - Khi bấm vào `Đơn hàng`, `Kiểm kho`, `Email`, dữ liệu đã tải hiện lên ngay lập tức và tự làm mới âm thầm ở nền; tách `ensureDefaultTemplates` sang chạy tối đa 1 lần mỗi phiên ở nền thay vì chặn hiển thị trang Email.
- **File / khu vực liên quan**: `src/admin/admin-cache.js`, `src/admin/AdminApp.jsx`, `src/admin/OrdersAdmin.jsx`, `src/admin/InventoryAdmin.jsx`, `src/admin/NewsletterAdmin.jsx`, `src/styles/admin.css`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **263/263** unit test đạt, `eslint .` 0 lỗi, `vite build` và ngân sách bundle đạt (`136.84 kB` gzip).
  - Playwright (`width-1440` & `width-390`): **24/24** test đạt trên `qa/admin-appearance.spec.js`, `qa/admin-navigation.spec.js`, `qa/audit-resilience.spec.js`.
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu.

## 20/11/2026 — Tinh gọn Tổng quan & Thống kê Admin; thiết kế lại nút Giỏ hàng, Tư vấn (Zalo/AI) và Mua ngay trên trang sản phẩm

- **Lý do**:
  - Trang Tổng quan và Thống kê Admin có nhiều điều khiển thừa (thanh trượt Thu/phóng thời gian trùng với bộ chọn khoảng ngày, panel tùy chỉnh màu/nét đường X–Y và thanh giãn mốc trên từng biểu đồ, tiêu đề trùng lặp, đoạn chú thích dài dòng).
  - Trên trang Chi tiết sản phẩm, nút `Thêm vào giỏ` chiếm nguyên hàng gây nặng bố cục, nút `Tư vấn` quá lớn và cần hỗ trợ chọn nhanh giữa **Tư vấn qua Zalo** hoặc **Tư vấn cùng AI** giống khung Chat AI.
- **Thay đổi chính**:
  - **Tổng quan & Thống kê Admin (`src/admin/Dashboard.jsx`, `src/admin/TodayTasks.jsx`, `src/admin/AnalyticsDashboard.jsx`, `src/styles/admin.css`)**:
    - Đưa hàng 4 thẻ KPI lên đầu trang Tổng quan, nhấn màu khi có đơn chờ xác nhận; trình bày lại `Cần xử lý hôm nay` gọn gàng với nhãn lý do và số lượng tồn kho còn bán được.
    - Bỏ toàn bộ điều khiển thừa trên trang Thống kê (thanh trượt `Thu/phóng thời gian`, `Kiểu đường X–Y`, `Khoảng cách mốc` và tiêu đề `<h2>` trùng với `<h1>Thống kê</h1>`), thay bằng nhóm nút chọn nhanh `7 / 14 / 30 / 90 ngày`, đưa KPI **Doanh thu đã thanh toán** lên đầu, thêm vùng đổ bóng gradient nhẹ trên biểu đồ SVG, định dạng ngày `DD/MM/YYYY` trong bảng số liệu và gom ghi chú kỹ thuật vào mục thu gọn.
  - **Khu vực mua hàng & Tư vấn trên Chi tiết sản phẩm (`src/components/ProductDetail.jsx`, `src/components/ChatButton.jsx`, `src/styles/product-detail.css`)**:
    - Bỏ nút `Thêm vào giỏ` cỡ lớn, chuyển thành nút biểu tượng giỏ hàng nhỏ gọn (`40×40px`, giữ nguyên tùy chỉnh `pdAddToCart` trong Visual Builder) đặt ngay bên cạnh giá sản phẩm.
    - Thu gọn nút **Tư vấn** (`min-height: 36px`) nằm gọn cùng hàng với **Facebook** / **Tiktok**, đặt khung **Mua ngay** phía dưới cùng.
    - Nâng cấp popup Tư vấn (`ConsultationDialog`) hiển thị lựa chọn **Tư vấn qua Zalo** và **Tư vấn cùng AI** (phát sự kiện `orora-chat-open` mở thẳng khung Chat AI trong `ChatButton.jsx`) cùng tùy chọn gọi điện nếu có cấu hình.
- **File / khu vực liên quan**: `src/admin/Dashboard.jsx`, `src/admin/TodayTasks.jsx`, `src/admin/AnalyticsDashboard.jsx`, `src/styles/admin.css`, `src/components/ProductDetail.jsx`, `src/components/ChatButton.jsx`, `src/styles/product-detail.css`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **263/263** unit test đạt, `eslint .` 0 lỗi, `vite build` và ngân sách bundle đạt (`136.82 kB` gzip).
  - Playwright (`width-1440` & `width-390`): **16/16** test đạt trên `qa/admin-appearance.spec.js` & `qa/admin-navigation.spec.js`; **33/33** test đạt trên `qa/editor-checkout.spec.js`, `qa/cart.spec.js` & `qa/button-press.spec.js` (1 test mobile-only bỏ qua trên desktop).
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu.

## 20/11/2026 — Thiết kế lại bố cục khung nút Mua ngay trên trang Chi tiết sản phẩm (Desktop)

- **Lý do**: Trên giao diện máy tính, khung tạm tính & nút **Mua ngay** bị đặt ở dưới cùng sau `Thêm vào giỏ`, `Tư vấn`, `Facebook`/`Tiktok`, bề ngang chật (`320px`) và không đồng bộ bo góc với các nút kênh mua hàng khác.
- **Thay đổi chính**:
  - **Thứ bậc nút mua hàng (`src/components/ProductDetail.jsx`)**: Đưa khung tạm tính & nút **Mua ngay** (`product-mobile-buy` khi không ghim mobile) lên vị trí đầu tiên ngay dưới tiêu đề `Chọn cách mua hàng`, ngay trên nút phụ **Thêm vào giỏ**; vẫn giữ nguyên thanh kính nổi ghim đáy màn hình trên mobile (`<= 768px`) và giữ đủ tùy chỉnh từ Visual Builder (`PurchaseOptionsSettings`, `pdWebsiteText`).
  - **Đồng bộ thẩm mỹ & kích thước (`src/styles/product-detail.css`)**:
    - Đồng nhất bề ngang `max-width: 380px` và hệ bo góc `12px–14px` cho toàn bộ khối mua hàng (`Mua ngay`, `Thêm vào giỏ`, `Tư vấn`, `Facebook`, `Tiktok`).
    - Nâng cấp khung **Mua ngay** trên desktop sang nền trắng sạch (`#ffffff`), viền mảnh `#e9dde3`, bóng nhẹ, nút CTA rộng rãi (`min-width: 152px`); nút **Thêm vào giỏ** chuyển sang kiểu viền mảnh đồng cặp; tách nhóm hỗ trợ (`Tư vấn` + `Facebook`/`Tiktok`) bên dưới bằng đường kẻ mảnh.
  - **Kiểm thử (`qa/editor-checkout.spec.js`)**: Đợi hoàn tất hiệu ứng mở modal `OrderForm` trước khi đo tọa độ nhãn trên mobile (`width-390`).
- **File / khu vực liên quan**: `src/components/ProductDetail.jsx`, `src/styles/product-detail.css`, `qa/editor-checkout.spec.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **263/263** unit test đạt, `eslint .` 0 lỗi, `vite build` và ngân sách bundle đạt (`136.78 kB` gzip).
  - Playwright (`width-390` & `width-1440`): **15/15** test đạt trên `qa/editor-checkout.spec.js` (1 test mobile-only bỏ qua trên desktop) và **2/2** test đạt trên `qa/cart.spec.js`.
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu.

## 20/11/2026 — Nâng cấp tồn kho theo biến thể dung tích, tổng hợp doanh thu theo ngày, chỉ mục Firestore và tối ưu UI/UX Storefront & Admin

- **Lý do**: Xử lý các hạng mục đã xác minh từ báo cáo kiểm tra kỹ thuật toàn diện (bỏ qua các mục trùng/đã xử lý và bỏ qua đổi Rate Limiter sang Redis/KV theo yêu cầu), đồng thời nâng cấp schema Firestore khi website đang trong giai đoạn thử nghiệm.
- **Thay đổi chính**:
  - **Tồn kho theo biến thể dung tích (`server/inventory.js`, `server/orders.js`, `server/storefront-stock.js`, `src/admin/InventoryAdmin.jsx`, `src/components/ProductDetail.jsx`, `src/components/ShopCart.jsx`)**:
    - Tách tài liệu tồn kho theo mã `{productId}__{variantId}` cho sản phẩm có nhiều dung tích (`volumeOptions`), vẫn tương thích ngược với tài liệu `{productId}` cũ khi chưa tách kho.
    - Cập nhật `createOrderHandler` và `settleOrderInventory` để giữ chỗ, chặn đặt vượt kho và trừ/hoàn kho đúng theo từng dung tích trong transaction an toàn (đọc trước khi ghi).
    - Cập nhật `server/storefront-stock.js`, `ProductDetail.jsx` và `ShopCart.jsx` đọc trạng thái tồn kho theo từng dung tích đang chọn.
    - Thêm nút **Lưu tất cả (N)** theo lô trên trang Kiểm hàng (`InventoryAdmin.jsx`).
  - **Tổng hợp doanh thu theo ngày & chỉ mục Firestore (`server/orders.js`, `server/analytics.js`, `firestore.indexes.json`)**:
    - Cập nhật nguyên tử `paidAmount`, `paidOrders`, `unpricedPaid`, `revenueTracked: true` vào `siteAnalyticsDaily/{YYYY-MM-DD}` ngay khi đơn hàng đổi trạng thái thanh toán hoặc hủy.
    - `server/analytics.js` đọc trực tiếp tổng hợp doanh thu từ `siteAnalyticsDaily` và bỏ qua quét collection `orders` cho các ngày đã có `revenueTracked: true` (giữ fallback quét cho ngày cũ chưa tổng hợp).
    - Tạo `firestore.indexes.json` khai báo composite index cho `orders (status ASC, createdAt DESC)` và `orders (customer.phone ASC, createdAt DESC)`.
  - **Tối ưu bundle, mobile & typography (`src/components/ChatPanel.jsx`, `src/components/RelatedProductsSidebar.jsx`, `src/styles/checkout.css`, `src/styles/hero.css`)**:
    - Chuyển import `cdnSrc`/`THUMB` ở `ChatPanel.jsx` và `RelatedProductsSidebar.jsx` sang `../lib/image-cdn` để tách mã upload Cloudinary khỏi bundle storefront.
    - Đặt `font-size: 16px` cho các trường nhập ở màn hình đặt hàng mobile (`checkout.css`) để tránh iOS Safari tự phóng to khi focus.
    - Đổi `letter-spacing` của `.hero-title` từ `-4px` sang `-0.02em` để tránh dính dấu tiếng Việt.
  - **Cải tiến UI/UX Storefront & Admin (`src/components/CursorSparkle.jsx`, `src/App.jsx`, `src/admin/builder/SurfaceSettings.jsx`, `src/components/ProductDetail.jsx`, `src/components/ShopCart.jsx`, `src/styles/shop-cart.css`, `src/admin/AdminApp.jsx`, `src/admin/AdminLogin.jsx`, `src/admin/order-api.js`, `src/admin/ProductReviewsEditor.jsx`, `src/admin/ProductVolumeEditor.jsx`)**:
    - Tắt mặc định hiệu ứng lấp lánh theo con trỏ (`CursorSparkle`) và thêm công tắc bật/tắt trong Visual Builder (`SurfaceSettings.jsx`).
    - Giữ cố định thứ tự ảnh thumbnail và hỗ trợ vuốt ngang đổi ảnh trên mobile trong `ProductDetail.jsx`.
    - Thêm thanh **Hoàn tác** 5 giây khi xóa sản phẩm và gợi ý 3 sản phẩm khi giỏ hàng trống trong `ShopCart.jsx`.
    - Hỗ trợ đường dẫn sạch `/admin/:tab` trong `AdminApp.jsx` (vẫn tương thích `#hash` cũ), thêm xác nhận `useConfirm()` trước khi xóa đánh giá/dung tích, hiển thị trạng thái `"Đang đăng nhập…"` trên nút đăng nhập Admin và thay câu thông báo kỹ thuật Vercel trong `order-api.js`.
  - **Kiểm thử (`tests/order-flow-and-stock.test.js`)**:
    - Thêm 2 unit test cho tách tồn kho theo biến thể (`productId__variantId`) và tổng hợp doanh thu ngày không quét `orders`.
- **File / khu vực liên quan**: `firestore.indexes.json`, `server/inventory.js`, `server/orders.js`, `server/storefront-stock.js`, `server/analytics.js`, `src/App.jsx`, `src/components/ChatPanel.jsx`, `src/components/RelatedProductsSidebar.jsx`, `src/components/CursorSparkle.jsx`, `src/components/ProductDetail.jsx`, `src/components/ShopCart.jsx`, `src/styles/checkout.css`, `src/styles/hero.css`, `src/styles/shop-cart.css`, `src/admin/AdminApp.jsx`, `src/admin/AdminLogin.jsx`, `src/admin/InventoryAdmin.jsx`, `src/admin/ProductReviewsEditor.jsx`, `src/admin/ProductVolumeEditor.jsx`, `src/admin/order-api.js`, `src/admin/builder/SurfaceSettings.jsx`, `tests/order-flow-and-stock.test.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **263/263** unit test đạt, `eslint .` 0 lỗi, `vite build` và ngân sách bundle đạt (`136.78 kB` gzip).
  - Playwright (`width-390`): **30/30** test đạt trên `qa/cart.spec.js`, `qa/cart-toggle.spec.js`, `qa/cart-settings.spec.js`, `qa/admin-navigation.spec.js`, `qa/admin-appearance.spec.js`, `qa/audit-resilience.spec.js`, `qa/shopping.spec.js`, `qa/button-press.spec.js`.
- **Ảnh hưởng database**:
  - Mở rộng collection `inventory` hỗ trợ document ID `{productId}__{variantId}` cho sản phẩm có nhiều dung tích (tương thích ngược với `{productId}`).
  - Bổ sung các trường tổng hợp doanh thu (`paidAmount`, `paidOrders`, `unpricedPaid`, `revenueTracked`) vào `siteAnalyticsDaily/{YYYY-MM-DD}`.
  - Bổ sung `firestore.indexes.json` (cần chạy `firebase deploy --only firestore:indexes` khi triển khai lên môi trường Firebase mới).

## 20/11/2026 — Đồng bộ toàn diện Backend, Popup Storefront và vận hành Admin sau rà soát chi tiết

- **Lý do**: Rà soát lại toàn bộ hệ thống từ Backend (`server/`), giao diện Storefront đến Admin để xử lý các trường hợp biên, đồng bộ ngôn ngữ thiết kế tối giản cao cấp và hiệu ứng mở/đóng cho toàn bộ popup trên website, cũng như tối ưu thao tác vận hành hằng ngày cho quản trị viên.
- **Thay đổi chính**:
  - **Backend (`server/orders.js`, `server/inventory.js`, `server/order-tracking.js`, `server/chat-knowledge.js`, `server/unsubscribe.js`)**:
    - Chuẩn hóa biến thể SĐT (`0...`, `+0...`, `84...`, `+84...`) bằng `normalizeTrackingPhone`, mở rộng tìm mã đơn và bổ sung tìm theo tên khách hàng / tên sản phẩm không dấu khi Admin tìm kiếm trên máy chủ (`GET /api/admin-orders?q=`).
    - Tính `available = Math.max(0, quantity - reserved)` trong `GET /api/inventory?lowStock=1` để cảnh báo sớm cả sản phẩm đang có nhiều đơn chờ giữ chỗ (giữ nguyên tương thích ngược khi `reserved = 0`), và hiển thị chi tiết trên `TodayTasks.jsx`.
    - Bổ sung fallback an toàn trong `server/order-tracking.js` khi Firestore chưa tạo composite index cho truy vấn tra cứu theo SĐT.
    - Thêm liên kết nhanh **Tra cứu đơn hàng** (`/tra-cuu-don-hang`) và **Chính sách đổi trả & bảo mật** (`/chinh-sach`) vào `buildChatKnowledge` và `guidedChatReply` của Chat AI.
    - Nâng cấp trang xác nhận hủy đăng ký email (`/api/unsubscribe` `GET` & `POST`) thành giao diện thẻ HTML chuẩn thương hiệu ORORA, có `<meta name="viewport">` và nút quay về trang chủ.
  - **Giao diện & UX Storefront (`src/components/CartSelectionDialog.jsx`, `src/components/ConsultationDialog.jsx`, `src/components/OrderForm.jsx`, `src/components/OrderTracking.jsx`, `src/components/ProductDetail.jsx`, `src/components/ShopCart.jsx`, `src/components/Extras.jsx`, `src/styles/shop-cart.css`, `src/styles/storefront-polish.css`)**:
    - Nâng cấp popup **Chọn dung tích** (`CartSelectionDialog`) và **Tư vấn** (`ConsultationDialog`) sang thẻ trắng tinh khiết (`#ffffff`), viền `#ebe4e8`, đổ bóng sâu, nút CTA nổi bật và gắn hiệu ứng mở/đóng mượt từ nút bấm.
    - Đồng bộ hiệu ứng mở/đóng từ tọa độ nút bấm (`motionSource` + `motionClosing`) cho **Form Đặt hàng / Đã nhận hàng** (`OrderForm`) và **Chi tiết đơn tra cứu** (`OrderTracking`).
    - Xóa component `Footer` cũ không còn sử dụng trong `src/components/Extras.jsx`.
  - **Giao diện & Quy trình Admin (`src/admin/MailWriter.jsx`, `src/admin/OrdersAdmin.jsx`, `src/admin/ProductsAdmin.jsx`, `src/admin/Dashboard.jsx`, `src/admin/AdminApp.jsx`, `src/admin/TodayTasks.jsx`, `src/admin/EmailExport.jsx`)**:
    - Đồng bộ đủ 18 biến đơn hàng (`ORDER_TOKENS`) và hiển thị danh sách nhiều sản phẩm trong khung Xem trước thư thực tế của `MailWriter.jsx`.
    - Thêm nút sao chép 1 chạm cho **Mã đơn**, **Số điện thoại** và **Địa chỉ giao hàng** trong modal Chi tiết đơn hàng Admin.
    - Chuyển ảnh bảng sản phẩm trong `ProductsAdmin.jsx` sang thumbnail CDN (`cdnSrc(p.image, THUMB)`) kèm `loading="lazy" decoding="async"`.
    - Nâng cấp thẻ thống kê trên `Dashboard.jsx` hiển thị số liệu vận hành (`Sản phẩm`, `Đơn chờ xác nhận`, `Đang xử lý & giao`, `Đơn hoàn tất`) có thể bấm để mở thẳng mục tương ứng; mặc định chọn sẵn `Email đã đăng ký` ở `EmailExport.jsx`.
  - **Kiểm thử (`tests/order-flow-and-stock.test.js`)**:
    - Thêm 3 unit test mới cho tìm đơn theo biến thể SĐT & tên không dấu, cảnh báo tồn kho có tính `reserved`, và liên kết nhanh Chat AI.
- **File / khu vực liên quan**: `server/orders.js`, `server/inventory.js`, `server/order-tracking.js`, `server/chat-knowledge.js`, `server/unsubscribe.js`, `src/components/CartSelectionDialog.jsx`, `src/components/ConsultationDialog.jsx`, `src/components/OrderForm.jsx`, `src/components/OrderTracking.jsx`, `src/components/ProductDetail.jsx`, `src/components/ShopCart.jsx`, `src/components/Extras.jsx`, `src/styles/shop-cart.css`, `src/styles/storefront-polish.css`, `src/admin/MailWriter.jsx`, `src/admin/OrdersAdmin.jsx`, `src/admin/ProductsAdmin.jsx`, `src/admin/Dashboard.jsx`, `src/admin/AdminApp.jsx`, `src/admin/TodayTasks.jsx`, `src/admin/EmailExport.jsx`, `tests/order-flow-and-stock.test.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **261/261** unit test đạt, `eslint .` 0 lỗi, `vite build` và ngân sách bundle đạt (`140.2 kB` gzip).
  - Playwright (`width-390`): **25/25** test đạt trên `qa/cart.spec.js`, `qa/cart-toggle.spec.js`, `qa/cart-settings.spec.js`, `qa/form-builder.spec.js`, `qa/shopping.spec.js`, `qa/tracking-layout.spec.js`, `qa/admin-appearance.spec.js`, `qa/audit-resilience.spec.js`.
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu hiện có; truy vấn tra cứu SĐT có fallback an toàn nếu chưa có composite index.

## 20/11/2026 — Đồng bộ hiệu ứng mở và đóng Giỏ hàng theo đúng hiệu ứng nút Chat AI

- **Lý do**: Chủ website yêu cầu đồng bộ hiệu ứng khi mở và đóng giỏ hàng giống hệt hiệu ứng mở và đóng của nút Chat AI để trải nghiệm mượt mà, dứt khoát và đồng nhất trên toàn trang.
- **Thay đổi chính**:
  - **Hiệu ứng mở/đóng Giỏ hàng (`src/lib/popup-motion.js`, `src/components/ModalDialog.jsx`, `src/components/ShopCart.jsx`, `src/components/CartSelectionDialog.jsx`)**:
    - Thay hiệu ứng lò xo nảy chậm (650ms) bằng chuyển động phóng mở dứt khoát từ đúng vị trí và tỉ lệ nút giỏ hàng (`sx`/`sy` trong khoảng `0.05–0.4`, `opacity: 0 → 1`) với đường cong `cubic-bezier(.16, 1, .3, 1)` và thời gian mặc định `420ms` (`200–700ms`), giống hệt `useChatEntrance.js` của Chat AI.
    - Hiệu ứng đóng thu gọn mượt ngược về nút giỏ hàng với thời gian bằng `0.65×` thời gian mở (`120–380ms`) và đường cong đối xứng tương đương `cubic-bezier(.4, 0, .7, .4)` của `animateChatExit`, tái sử dụng animation sẵn có (`playbackRate = -1`) để tránh xung đột WebKit.
  - **Tùy chỉnh trong Visual Builder (`src/admin/builder/CartSettings.jsx`, `src/admin/builder/FormBuilderPanels.jsx`)**:
    - Cập nhật nhãn công tắc thành `Mở giỏ hàng từ nút giỏ hàng` và giới hạn ô `Thời gian mở giỏ (ms)` về `200–700ms` (mặc định `420ms`) đồng bộ với cài đặt mở form Chat AI.
- **File / khu vực liên quan**: `src/lib/popup-motion.js`, `src/components/ModalDialog.jsx`, `src/components/ShopCart.jsx`, `src/components/CartSelectionDialog.jsx`, `src/admin/builder/CartSettings.jsx`, `src/admin/builder/FormBuilderPanels.jsx`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **258/258** unit test đạt, `eslint .` 0 lỗi, `vite build` và ngân sách bundle đạt (`140.1 kB` gzip).
  - Playwright (`width-390`): **15/15** test đạt trên `qa/cart-toggle.spec.js`, `qa/cart.spec.js`, `qa/cart-settings.spec.js`, `qa/form-builder.spec.js`, `qa/button-press.spec.js`.
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu hiện có.

## 20/11/2026 — Đồng bộ giao diện Giỏ hàng, Tra cứu đơn, Chính sách, Admin và tối ưu hiệu năng hiển thị

- **Lý do**: Rà soát toàn diện website khách hàng và trang quản trị phát hiện một số điểm chưa đồng bộ về thẩm mỹ với hệ giao diện tối giản cao cấp mới, thao tác admin còn rời rạc ở Chat AI và Email, cùng 3 điểm nghẽn hiệu năng ở thẻ sản phẩm và hook tải danh mục.
- **Thay đổi chính**:
  - **Đồng bộ giao diện Storefront (`src/components/ShopCart.jsx`, `src/components/CartFormPreview.jsx`, `src/styles/shop-cart.css`, `src/components/OrderTrackingDetails.jsx`, `src/components/PolicyPage.jsx`, `src/styles/order-tracking.css`)**:
    - Bỏ lệnh ép cứng `if (copy.order === 'Đặt sản phẩm này')` trong `ShopCart` và `CartFormPreview` để tôn trọng 100% nhãn nút do Admin chỉnh.
    - Nâng cấp khung Giỏ hàng (`shop-cart.css`) sang nền trắng tinh khiết, viền mảnh `#ece4e8`, đổ bóng sâu, thẻ `.cart-summary-card` đóng khung rõ ràng, số tiền `tabular-nums`, và hiển thị **thành tiền theo số lượng** kèm chú thích đơn giá khi `SL > 1` (vẫn giữ nguyên toàn bộ biến `--cart-*` của Visual Builder).
    - Nâng cấp Tra cứu đơn hàng (`OrderTrackingDetails.jsx`) thêm **nút Sao chép 1 chạm** cạnh mã đơn hàng và **vòng tròn đánh số bước `1–4`** trên thanh tiến trình.
    - Chuyển trang Chính sách (`PolicyPage.jsx`) từ inline style sang hệ thẻ chuẩn (`.policy-page`, `.policy-header`, `.policy-card`, `.policy-contact-card`) đồng bộ với trang Tra cứu đơn.
  - **Đồng bộ giao diện & thao tác Admin (`src/admin/ChatSettings.jsx`, `src/admin/AdminApp.jsx`, `src/admin/NewsletterAdmin.jsx`)**:
    - Chuyển `ChatSettings.jsx` sang chỉ render đúng tab đang mở thay vì mount cả 5 tab ẩn trong DOM, đồng thời đổi khung xem trước font chữ sang `.admin-detail-box` đồng bộ theme phẳng.
    - Thêm nút **Xuất Excel / CSV** ngay trên thanh công cụ tab **Người đăng ký** trong `NewsletterAdmin.jsx` để chuyển thẳng sang màn hình xuất file.
  - **Tối ưu hiệu năng Web & Visual Builder (`src/components/Collection.jsx`, `src/components/ProductCard.jsx`, `src/hooks/useProducts.js`)**:
    - Loại bỏ hook `useHomeContent()` riêng lẻ trong từng thẻ `ProductCard`, truyền cấu hình giỏ hàng đã `useMemo` từ `Collection.jsx` và bọc `React.memo(ProductCard)` để tránh 30–40 thẻ render lại đồng loạt khi cuộn hoặc chỉnh trong Visual Builder.
    - Throttle hiệu ứng nghiêng 3D (`handleMove`) trên `ProductCard` bằng `requestAnimationFrame` và cache `getBoundingClientRect()` khi `onMouseEnter` để loại bỏ forced layout reflow.
    - Bổ sung bộ nhớ đệm snapshot 30 giây ở mức module trong `useProducts.js` để các component mount sau (như Giỏ hàng, chuyển trang) hiển thị danh sách sản phẩm tức thì không nháy trạng thái tải lại (vẫn xóa cache khi bấm thử lại).
- **File / khu vực liên quan**: `src/components/ShopCart.jsx`, `src/components/CartFormPreview.jsx`, `src/styles/shop-cart.css`, `src/components/OrderTrackingDetails.jsx`, `src/components/PolicyPage.jsx`, `src/styles/order-tracking.css`, `src/admin/ChatSettings.jsx`, `src/admin/AdminApp.jsx`, `src/admin/NewsletterAdmin.jsx`, `src/components/Collection.jsx`, `src/components/ProductCard.jsx`, `src/hooks/useProducts.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **258/258** unit test đạt, `eslint .` 0 lỗi, `vite build` và ngân sách bundle đạt (`140.2 kB` gzip).
  - Playwright (`width-390`): **23/23** test đạt trên `qa/cart.spec.js`, `qa/cart-settings.spec.js`, `qa/form-builder.spec.js`, `qa/tracking-layout.spec.js`, `qa/shopping.spec.js`, `qa/admin-appearance.spec.js`, `qa/audit-resilience.spec.js`.
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu hiện có.

## 20/11/2026 — Sửa 5 điểm Backend Admin về tồn kho đa sản phẩm, biến mẫu mail, gửi thử và truy vấn lọc đơn

- **Lý do**: Rà soát chuyên sâu backend quản trị phát hiện 5 điểm bất cập trong tính toán `reserved` cho đơn nhiều sản phẩm, đồng bộ `reserved` khi nhập tồn kho lần đầu, nhật ký trừ kho đa sản phẩm, biến mẫu email đơn hàng (`{{trackingUrl}}`, `{{total}}`), dữ liệu mẫu khi gửi thử email, sắp xếp lọc đơn theo trạng thái và tối ưu truy vấn Kiểm Hàng.
- **Thay đổi chính**:
  - **Tồn kho & hàng chờ đa sản phẩm (`server/inventory.js`, `src/admin/InventoryAdmin.jsx`)**:
    - Sửa fallback tính `reserved` (`countWaitingForProduct`) để cộng đúng số lượng của từng sản phẩm trong cả đơn nhiều món (`order.items`) thay vì cộng tổng số lượng cả giỏ.
    - Đồng bộ và lưu luôn `reserved` hiện tại ngay khi Admin nhập tồn kho lần đầu qua `POST /api/inventory`.
    - Gắn tổng `quantity` đã trừ kho vào `inventory` của đơn nhiều sản phẩm để `recordOrderActivity` ghi nhật ký đầy đủ.
    - Trả `reserved` đã đồng bộ trong `GET /api/inventory` và tối ưu `InventoryAdmin.jsx` dùng trực tiếp `reserved` (chỉ fallback quét `?pending=1` khi còn sản phẩm cũ chưa đồng bộ).
  - **Biến mẫu email & Gửi thử (`server/order-mail.js`, `server/newsletter-admin.js`, `src/admin/MailWriter.jsx`)**:
    - Bổ sung `{{trackingUrl}}` (link `/tra-cuu-don-hang`) và alias `{{total}}` vào `ORDER_TOKENS`, `renderOrderMessage`, cùng chip chèn nhanh & xem trước trong `MailWriter`.
    - Bổ sung đủ `priceText`, `unitPrice`, `subtotal`, `shippingFee`, `totalAmount`, `createdAt` cho đơn giả lập khi bấm **Gửi thử** (`sendTest`).
  - **Sắp xếp lọc đơn theo trạng thái (`server/orders.js`)**:
    - Ưu tiên `orders.where("status", "==", rawStatus).orderBy("createdAt", "desc").limit(100)` và tự động fallback an toàn nếu Firestore chưa tạo composite index.
  - **Kiểm thử (`tests/order-flow-and-stock.test.js`)**:
    - Thêm unit test xác minh fallback `reserved` đa sản phẩm, đồng bộ `reserved` khi nhập tồn lần đầu, `GET /api/inventory` trả `reserved`, tổng `quantity` khi trừ kho đơn nhiều món và biến `{{trackingUrl}}`/`{{total}}`.
- **File / khu vực liên quan**: `server/inventory.js`, `server/order-mail.js`, `server/newsletter-admin.js`, `server/orders.js`, `src/admin/InventoryAdmin.jsx`, `src/admin/MailWriter.jsx`, `tests/order-flow-and-stock.test.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **258/258** unit test đạt, `eslint .` 0 lỗi, `vite build` và ngân sách bundle đạt.
  - Playwright (`width-390`): **11/11** test đạt trên `qa/audit-resilience.spec.js` và `qa/admin-appearance.spec.js`.
- **Ảnh hưởng database**: Không thay đổi schema hay rules; `POST /api/inventory` tự khởi tạo trường `reserved` cho sản phẩm chưa có, còn truy vấn `status` có fallback an toàn nếu chưa tạo composite index.

## 20/11/2026 — Thiết kế lại giao diện Form đặt hàng và Form đã nhận đơn theo chuẩn thương mại điện tử tối giản cao cấp

- **Lý do**: Chủ website yêu cầu thiết kế lại Form đặt hàng và Form đã nhận hàng cho sang trọng, hiện đại và dễ thao tác giống các thương hiệu thương mại điện tử lớn (chuẩn Shopify Checkout / Glossier / Stripe), đồng thời vẫn tương thích hoàn toàn với toàn bộ tùy chỉnh trong Visual Builder.
- **Thay đổi chính**:
  - **Form đặt hàng (`src/components/OrderFormFields.jsx`, `src/styles/checkout.css`)**:
    - Chuyển nền hộp thoại sang trắng tinh khiết (`#ffffff`), thẻ phụ sáng nhẹ (`#faf8f9`), viền mảnh (`#ece4e8`), đổ bóng mềm sâu và chữ số căn cột (`tabular-nums`).
    - Bổ sung **ảnh thumbnail sản phẩm** (54×54 bo góc kèm badge số lượng) ở thẻ tóm tắt đầu form.
    - Đánh số bước trực quan **`1` Thông tin người nhận → `2` Địa chỉ giao hàng → `3` Phương thức thanh toán**.
    - Thay dropdown phương thức thanh toán khô cứng bằng **thẻ chọn trực quan (Payment Option Cards)** hiển thị ngay mô tả ngắn của COD / Chuyển khoản và highlight khi chọn.
    - Bổ sung dòng **Tạm tính** rõ ràng trước Phí giao hàng và Tổng cộng trong khối Tóm tắt thanh toán.
  - **Form đã nhận đơn hàng (`src/components/OrderSuccessView.jsx`, `src/components/OrderReceiptActions.jsx`, `src/styles/checkout.css`)**:
    - Thêm **biểu tượng dấu tích thành công (checkmark badge)** ở banner xác nhận, kèm **nút Sao chép 1 chạm** ngay cạnh Mã đơn hàng, Số tài khoản và Nội dung chuyển khoản.
    - Thêm **thanh tiến trình 3 bước** (`1. Đã tiếp nhận` → `2. Xác nhận & đóng gói` → `3. Giao tận nơi`) trong khối Bước tiếp theo.
    - Nâng cấp nút **Lưu ảnh đơn hàng** thành nút có icon kèm nhãn `"Tải ảnh"` rõ ràng, cân đối với nút xác nhận nhanh Zalo/Facebook.
  - **Bộ chỉnh format chữ đầy đủ cho mọi thành phần trong Visual Builder (`src/admin/builder/FormBuilderPanels.jsx`, `src/components/OrderFormFields.jsx`, `src/components/OrderSuccessView.jsx`, `src/components/OrderReceiptActions.jsx`, `src/styles/checkout.css`)**:
    - Bổ sung đầy đủ `StyleTypographyBlock` (font, cỡ chữ desktop/mobile, màu chữ, độ đậm, chữ hoa/thường, giãn chữ/giãn dòng, căn lề, in nghiêng, lề/đệm) cho toàn bộ các phần tử trước đây còn thiếu ở **Form đặt hàng** (`ofSelection`, `ofPaymentFields`, `ofSummary`, `ofConsent`) và **Form đã đặt hàng** (nhãn mã đơn `osCode`, `osSave`, nội dung `osDetails`, nội dung `osRecipient`, `osBank`, `osNextSteps`, `osEmailNote`, và kiểu chữ chung `receiptTextStyle`).
    - Kết nối trực tiếp mọi cấu hình kiểu chữ mới vào trang thật và bản xem trước Visual Builder, đảm bảo kế thừa sạch vào các thành phần con.
- **File / khu vực liên quan**: `src/admin/builder/FormBuilderPanels.jsx`, `src/components/OrderFormFields.jsx`, `src/components/OrderSuccessView.jsx`, `src/components/OrderReceiptActions.jsx`, `src/styles/checkout.css`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **256/256** unit test đạt, `eslint .` 0 lỗi, `vite build` và ngân sách bundle đạt.
  - Playwright: **24/24** test đạt trên `qa/shopping.spec.js`, `qa/editor-checkout.spec.js`, `qa/form-builder.spec.js`, `qa/order-receipt.spec.js`, `qa/admin-appearance.spec.js` (`width-390`) + **5/5** test đạt trên `qa/shopping.spec.js` và `qa/form-builder.spec.js` (`width-1440`), và xác nhận lại **17/17** test sau khi bổ sung bộ chỉnh format chữ.
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu hiện có.

## 20/11/2026 — Chuẩn hóa quy trình tìm/lọc/sắp xếp đơn từ server, thao tác nhanh trạng thái, xem trước biến email và bỏ quét toàn bộ đơn

- **Lý do**: Rà soát thao tác vận hành thực tế theo chuẩn quản trị thương mại điện tử phát hiện các điểm chưa hợp lý: tìm/lọc trạng thái đơn chỉ chạy trên 50 đơn mới nhất ở trình duyệt, ô Sắp xếp bị giấu trong Bộ lọc nâng cao, bảng đơn thiếu cột Sản phẩm, chưa có nút hành động 1 chạm cho bước xử lý tiếp theo, chưa có xem trước thư sau khi ghép biến `{{...}}`, hai tab Khách hàng & Lịch sử email tự động quét toàn bộ đơn khi mở, và còn tab trung gian dư thừa.
- **Thay đổi chính**:
  - **Tìm đơn & lọc trạng thái trực tiếp trên server (`server/orders.js`, `src/admin/OrdersAdmin.jsx`, `tests/order-flow-and-stock.test.js`)**:
    - Bổ sung `GET /api/admin-orders?q=...` (tra trực tiếp theo mã đơn `OW_...`, SĐT, email hoặc ID đơn bằng single-field index mặc định của Firestore) và `GET /api/admin-orders?status=...` (lấy đúng các đơn theo trạng thái đang chọn kể cả đơn cũ nằm ngoài 50 đơn mới nhất).
    - Đưa dropdown **Sắp xếp đơn** và **Thanh toán** lên thẳng thanh công cụ chính cạnh ô tìm kiếm; bấm `Enter` hoặc nút **Tìm trên máy chủ** để tra thẳng trong toàn bộ database.
  - **Bảng đơn rõ sản phẩm & Nút thao tác nhanh 1 chạm (`src/admin/OrdersAdmin.jsx`)**:
    - Bổ sung cột **Sản phẩm** (tên + dung tích + số lượng) ngay trên bảng danh sách đơn, bỏ 2 nút `Gọi` / `Sao chép số` lặp lại trên từng dòng (giữ link `tel:` gọn sạch và nút gọi trong chi tiết đơn).
    - Thêm thanh nút hành động bước tiếp theo nổi bật ngay trong Chi tiết đơn (`Xác nhận đơn`, `Giao ngay` / `Bắt đầu giao`, `Hoàn tất đơn`, `Hủy đơn`).
  - **Xem trước thư thực tế trong `MailWriter` (`src/admin/MailWriter.jsx`)**:
    - Bổ sung khối **Xem trước thư thực tế** tự động thay các biến `{{customerName}}`, `{{orderCode}}`, `{{productName}}`, `{{quantity}}`, `{{subtotal}}`, `{{shippingFee}}`, `{{totalAmount}}`, `{{paymentMethod}}`, `{{address}}`, `{{phone}}` bằng dữ liệu của đơn đang chọn (hoặc dữ liệu minh họa khi sửa mẫu tự động).
  - **Chặn quét vô hạn toàn bộ đơn & Dọn tab dư thừa (`src/admin/OrderMailHistory.jsx`, `src/admin/OrderCustomers.jsx`, `src/admin/OrdersAdmin.jsx`, `src/admin/ProductsAdmin.jsx`)**:
    - Thay vòng lặp tự quét toàn bộ database ở `OrderMailHistory` và `OrderCustomers` bằng tải 1 trang gần nhất (20/50 đơn) kèm nút **Tải thêm từ đơn cũ hơn** khi cần.
    - Bỏ 2 tab trung gian chỉ chứa nút chuyển trang: `Chữ trang tra cứu` trong Đơn hàng và `Kênh mua hàng` trong Sản phẩm -> Thiết lập dùng chung (cả 2 đã có sẵn ở mục `Cửa hàng`).
- **File / khu vực liên quan**: `server/orders.js`, `src/admin/OrdersAdmin.jsx`, `src/admin/MailWriter.jsx`, `src/admin/OrderMailHistory.jsx`, `src/admin/OrderCustomers.jsx`, `src/admin/ProductsAdmin.jsx`, `tests/order-flow-and-stock.test.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **256/256** unit test đạt, `eslint .` 0 lỗi, `vite build` và ngân sách bundle đạt.
  - Playwright: **14/14** test `qa/admin-appearance.spec.js` đạt trên cả mobile (`390px`) và desktop (`1440px`), cùng **5/5** test `qa/admin-confirm.spec.js` và `qa/admin-navigation.spec.js` đạt.
- **Ảnh hưởng database**: Không thay đổi schema, rules hay index; các truy vấn `?q=` và `?status=` đều dùng single-field index mặc định của Firestore.

## 20/11/2026 — Đại tu giao diện Admin theo phong cách vận hành phẳng, gọn quy trình và giảm lag

- **Lý do**: Chủ website phản ánh giao diện quản trị đang bị lag, có các hiệu ứng/bóng đổ không cần thiết, đồng thời một số màn hình chính (Đơn hàng, Gửi mail, Sản phẩm, Visual Builder) có bố cục dàn trải hoặc tải ẩn quá nhiều DOM/dữ liệu gây chậm khi thao tác.
- **Thay đổi chính**:
  - **Hệ thống giao diện vận hành phẳng, không hiệu ứng thừa (`src/styles/admin-theme.css`, `src/styles/admin.css`, `src/admin/builder/VisualBuilder.css`)**:
    - Chuyển nền làm việc sang tông xám-trắng trung tính (`#f8fafc` / `#ffffff`), viền `1px` sắc nét (`#e2e8f0`), giữ điểm nhấn hồng ORORA (`#b8446d` / `#9a3358`) cho nút hành động chính và nút nguy hiểm.
    - Loại bỏ toàn bộ `box-shadow` trang trí và `transition` thừa trên sidebar, thẻ, bảng, nút, ô nhập liệu và khung chrome của Visual Builder (không ảnh hưởng bản xem trước website).
    - Bổ sung bố cục lưới vận hành 2 cột chuẩn responsive cho chi tiết đơn hàng và khung soạn thư.
  - **Đơn hàng 1 màn hình, lọc gọn (`src/admin/OrdersAdmin.jsx`)**:
    - Chỉ render đúng tab đang mở (bỏ cơ chế giữ DOM ẩn của các tab khác), thu gọn thanh tìm kiếm/lọc về 1 hàng (`.admin-order-filter-bar`), phân trang 25 đơn/trang và bỏ vòng lặp `"Tải toàn bộ đơn để lọc"` gây treo máy.
    - Chuyển hộp thoại **Chi tiết đơn hàng** từ 3 tab rải rác sang bố cục **1 màn hình 2 cột**: cột trái gồm sản phẩm, tổng tiền, trạng thái đơn, thanh toán và hoàn kho; cột phải gồm thông tin người nhận, trạng thái/lịch sử/gửi lại email xác nhận; bên dưới là mục **Nhật ký xử lý** dạng gập gọn (`<details>`).
  - **Gửi Email 2 cột, chèn biến nhanh, giảm tải nền (`src/admin/NewsletterAdmin.jsx`, `src/admin/MailWriter.jsx`)**:
    - Chỉ render đúng tab đang mở trong `NewsletterAdmin`, bỏ cơ chế tự gọi `loadRemainingContacts()` khi bấm vào ô tìm kiếm (thay bằng nút tải rõ ràng khi cần).
    - Tái thiết kế `MailWriter` theo bố cục 2 cột (trái: soạn tiêu đề & nội dung kèm các nút chip bấm chèn nhanh biến `{{customerName}}`, `{{orderCode}}`, `{{productName}}`, `{{total}}`, `{{paymentMethod}}`, `{{trackingUrl}}`; phải: chọn đối tượng/đơn hàng và hành động gửi).
    - Chỉ bật chu kỳ tự làm mới 30 giây khi đơn hàng đang chọn thực sự ở trạng thái `"sending"`.
  - **Sản phẩm gọn nhẹ (`src/admin/ProductsAdmin.jsx`)**:
    - Chỉ render đúng màn hình và tab đang mở (danh sách sản phẩm, từng nhóm trong Thiết lập dùng chung, từng mục trong form chỉnh sản phẩm) thay vì giữ toàn bộ cây DOM ẩn và các listener nền cùng lúc.
  - **Trang Chính sách `/chinh-sach` & Header hủy đăng ký Microsoft Graph (`src/components/PolicyPage.jsx`, `src/App.jsx`, `src/lib/seo.js`, `src/components/Footer.jsx`, `src/components/OrderFormFields.jsx`, `server/microsoft-mail.js`)**:
    - Tạo trang `/chinh-sach` hiển thị Điều khoản sử dụng, Chính sách đổi trả, Chính sách bảo mật và thông tin cam kết/liên hệ đọc từ cấu hình quản trị; gắn link trực tiếp ở Footer và ngay tại ô tích đồng ý trong Form đặt hàng.
    - Bổ sung header `List-Unsubscribe` và `List-Unsubscribe-Post: List-Unsubscribe=One-Click` cho kênh gửi mail Microsoft Graph (`server/microsoft-mail.js`) đồng bộ với kênh SMTP.
- **File / khu vực liên quan**: `src/styles/admin-theme.css`, `src/styles/admin.css`, `src/admin/builder/VisualBuilder.css`, `src/admin/OrdersAdmin.jsx`, `src/admin/MailWriter.jsx`, `src/admin/NewsletterAdmin.jsx`, `src/admin/ProductsAdmin.jsx`, `src/components/PolicyPage.jsx`, `src/App.jsx`, `src/lib/seo.js`, `src/components/Footer.jsx`, `src/components/OrderFormFields.jsx`, `server/microsoft-mail.js`, `qa/audit-resilience.spec.js`, `qa/mobile-polish.spec.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **255/255** unit test đạt, `eslint .` 0 lỗi, `vite build` và ngân sách bundle đạt.
  - Playwright: **127/127** test toàn bộ bộ kiểm thử `qa/*.spec.js` (`width-390`) đạt (2 test desktop-only bỏ qua theo cấu hình viewport), và **14/14** test `qa/admin-appearance.spec.js` đạt trên cả mobile (`390px`) và desktop (`1440px`).
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu hiện có.

## 20/11/2026 — Chuẩn hóa 3 form trong Visual Builder: bấm đúng từng phần tử để chỉnh và chỉ chỉnh UI với mục dữ liệu tự động

- **Lý do**: Chủ website yêu cầu 3 mục **Form giỏ hàng**, **Form đặt hàng** và **Form đã đặt hàng** trong Visual Builder phải có trải nghiệm chỉnh sửa giống hệt các mục khác: bấm trúng từng thành phần nào thì mở đúng bộ chỉnh của thành phần đó, có tab **Thiết lập mục** riêng cho khung/màu chung, và những mục hiển thị dữ liệu tự động từ sản phẩm/đơn hàng thì chỉ cho chỉnh UI chứ không hiện ô sửa nội dung.
- **Thay đổi chính**:
  - **Bấm chọn từng phần tử riêng biệt trên bản xem trước (`src/components/CartFormPreview.jsx`, `src/components/OrderFormPreview.jsx`, `src/components/OrderFormFields.jsx`, `src/components/OrderSuccessView.jsx`, `src/components/OrderReceiptActions.jsx`, `src/admin/builder/element-options.js`, `src/admin/builder/home-model.js`)**:
    - **Form giỏ hàng** (12 phần tử độc lập): Tiêu đề, Nút đóng ×, Ảnh sản phẩm, Tên sản phẩm, Dung tích/phân loại, Giá sản phẩm, Khung chọn số lượng, Nút Xóa, Nút Chi tiết, Chú thích phí giao hàng, Dòng Tạm tính, Nút Mua ngay.
    - **Form đặt hàng** (15 phần tử độc lập): Tiêu đề hộp thoại, Nút đóng ×, Tên sản phẩm, Lời hướng dẫn, Nhãn giá, Dung tích & số lượng, Tiêu đề Người nhận, Các ô Người nhận, Tiêu đề Địa chỉ, Các ô Địa chỉ, Tiêu đề Thanh toán, Phương thức thanh toán & Ghi chú, Khối Tóm tắt, Ô tích đồng ý, Nút Đặt hàng ngay.
    - **Form đã đặt hàng** (13 phần tử độc lập): Tiêu đề hộp thoại, Nút đóng ×, Mã đơn hàng, Lời cảm ơn/Lời nhắn, Xác nhận nhanh (Zalo/FB), Lưu ảnh đơn hàng, Chi tiết đơn hàng, Thông tin người nhận, Thông tin chuyển khoản, Bước tiếp theo, Ghi chú email, Link Tra cứu đơn, Nút Đóng.
  - **Chỉ chỉnh UI với thành phần dữ liệu tự động + Tab Thiết lập mục (`src/admin/builder/FormBuilderPanels.jsx`, `src/admin/builder/StylePanels.jsx`, `src/lib/checkout-presentation.js`, `src/styles/checkout.css`)**:
    - Các thành phần dữ liệu tự động (Ảnh, Tên sản phẩm, Dung tích, Giá, Khung số lượng, Nút đóng ×, Thông tin người nhận) chỉ hiển thị bộ chỉnh giao diện (kiểu chữ, màu, viền, bo góc) kèm ghi chú nguồn dữ liệu giống mục Sản phẩm và Chi tiết SP.
    - Chuyển các thiết lập khung hộp thoại, màu nền/viền tổng thể, hiệu ứng và nút giỏ hàng navbar vào tab **Thiết lập mục** riêng của `Inspector`.
  - **Kiểm thử (`qa/form-builder.spec.js`)**:
    - Bổ sung bước kiểm tra bấm trực tiếp vào từng phần tử dữ liệu tự động (`cartItemName`, `ofPrice`) xác nhận chỉ mở chỉnh UI và hiện ghi chú nguồn dữ liệu.
- **File / khu vực liên quan**: `src/components/CartFormPreview.jsx`, `src/components/OrderFormPreview.jsx`, `src/components/OrderFormFields.jsx`, `src/components/OrderSuccessView.jsx`, `src/components/OrderReceiptActions.jsx`, `src/admin/builder/FormBuilderPanels.jsx`, `src/admin/builder/StylePanels.jsx`, `src/admin/builder/element-options.js`, `src/admin/builder/home-model.js`, `src/lib/checkout-presentation.js`, `src/styles/checkout.css`, `qa/form-builder.spec.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **255/255** unit test đạt, `eslint .` 0 lỗi, `vite build` và ngân sách bundle đạt.
  - Playwright (`width-390`): **15/15** test đạt trên `qa/form-builder.spec.js`, `qa/cart-settings.spec.js`, `qa/visual-builder-focus.spec.js` và `qa/editor-checkout.spec.js`.
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu hiện có.

## 20/11/2026 — Hoàn thiện máy trạng thái đơn, kiểm kho nhanh, nội dung đặt hàng/chuyển khoản và tối ưu giảm lag trang Admin

- **Lý do**: Khắc phục các điểm tồn đọng theo rà soát: gom máy trạng thái đơn về một nguồn dùng chung, cho phép `new → shipping` và `completed → cancelled` (kèm hoàn kho cho đơn hoàn tất bị trả hàng), chặn tuyệt đối đổi `paymentStatus` trên đơn đã hủy, thay vòng lặp 10 trang kho ở `TodayTasks` bằng endpoint `?lowStock=1`, bổ sung hướng dẫn chuyển khoản / Bước tiếp theo / biên nhận / email xác nhận, dọn các khóa chết trong `CHECKOUT_COPY`, và tách chunk lazy-load + tách tab Thống kê để giảm lag trang Admin.
- **Thay đổi chính**:
  - **Máy trạng thái đơn & Kiểm kho (`src/lib/order-flow.js`, `server/orders.js`, `src/admin/OrdersAdmin.jsx`, `server/inventory.js`, `src/admin/TodayTasks.jsx`)**:
    - Tạo file dùng chung `src/lib/order-flow.js` chứa `ORDER_STATUSES` và `NEXT_ORDER_STATUSES` cho cả API và giao diện quản trị.
    - Cho phép chuyển thẳng `new → shipping` và `completed → cancelled` (mở khóa thao tác hủy đơn hoàn tất trong `OrdersAdmin` và hỗ trợ hoàn kho kể cả đơn nhiều sản phẩm qua `restockOrder`).
    - Chặn mọi yêu cầu thay đổi `paymentStatus` khi đơn đã ở trạng thái `cancelled` (kể cả khi gửi kèm `status: "cancelled"`).
    - Bổ sung chế độ `GET /api/inventory?lowStock=1` trả danh sách sản phẩm sắp hết hàng trong 1 truy vấn duy nhất thay vì quét tuần tự tới 10 trang trong `TodayTasks`.
  - **Nội dung Form đặt hàng, Giỏ hàng, Trang đã đặt, Ảnh biên nhận & Email (`src/lib/checkout-presentation.js`, `src/components/OrderFormFields.jsx`, `src/components/OrderSuccessView.jsx`, `src/components/OrderReceiptActions.jsx`, `src/lib/order-receipt.js`, `server/order-mail.js`, `src/components/ShopCart.jsx`, `src/lib/cart-copy.js`, `src/admin/builder/CheckoutSettings.jsx`, `src/admin/builder/FormBuilderPanels.jsx`)**:
    - Bỏ 4 khóa không sử dụng (`productHeading`, `confirmHeading`, `continueLabel`, `backLabel`) khỏi `CHECKOUT_COPY` và `CheckoutSettings`.
    - Hiển thị rõ `"Chọn tỉnh và phường để tính phí"` và `"Tạm tính (chưa gồm phí giao)"` trước khi có phí ship; đổi ghi chú thanh toán linh hoạt theo phương thức đang chọn (COD / Chuyển khoản).
    - Mở sẵn khung **Thông tin người nhận**, bổ sung khối **Thông tin chuyển khoản** (ngân hàng, số tài khoản, chủ tài khoản, mẫu nội dung `{{code}}`) và khối **Bước tiếp theo** trên trang Đã đặt hàng (tất cả chỉnh được trong Visual Builder).
    - Thêm nút **Xem sản phẩm** khi giỏ hàng trống; bổ sung **Ngày đặt**, **Tình trạng thanh toán** và **Liên hệ ORORA** vào ảnh biên nhận PNG; bổ sung mục **Bước tiếp theo** và email hỗ trợ vào mẫu mail xác nhận mặc định.
  - **Tối ưu hiệu năng trang Admin (`src/admin/AdminApp.jsx`, `src/admin/Dashboard.jsx`)**:
    - Tách toàn bộ các mục quản trị bằng `React.lazy` + `Suspense` (giảm chunk khởi đầu `AdminApp` từ ~483 KB xuống ~15 KB).
    - Chỉ render đúng tab đang mở kèm cảnh báo giữ bản nháp khi chuyển tab, tránh giữ toàn bộ DOM ẩn và render lại mỗi 60 giây khi polling thông báo.
    - Tách `AnalyticsDashboard` sang tab **Thống kê** riêng để màn hình **Tổng quan** chỉ tải `TodayTasks` và số liệu nhẹ, không quét 10.000 đơn ngay khi mới vào.
  - **Kiểm thử (`tests/order-flow-and-stock.test.js`, `tests/inventory.test.js`, `qa/admin-navigation.spec.js`)**:
    - Bổ sung unit test cho toàn bộ vòng đời `reserved`, `new → shipping`, `completed → cancelled → restockOrder`, chặn `paymentStatus` trên đơn đã hủy, `?lowStock=1` và `receiptLines`.
- **File / khu vực liên quan**: `src/lib/order-flow.js`, `server/orders.js`, `server/inventory.js`, `server/order-mail.js`, `src/admin/OrdersAdmin.jsx`, `src/admin/TodayTasks.jsx`, `src/admin/Dashboard.jsx`, `src/admin/AdminApp.jsx`, `src/admin/builder/CheckoutSettings.jsx`, `src/admin/builder/FormBuilderPanels.jsx`, `src/lib/checkout-presentation.js`, `src/lib/cart-copy.js`, `src/lib/order-receipt.js`, `src/components/OrderFormFields.jsx`, `src/components/OrderSuccessView.jsx`, `src/components/OrderReceiptActions.jsx`, `src/components/ShopCart.jsx`, `tests/order-flow-and-stock.test.js`, `tests/inventory.test.js`, `qa/admin-navigation.spec.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **255/255** unit test đạt, `eslint .` 0 lỗi, `vite build` (chunk `AdminApp` còn `15.22 kB`) và ngân sách bundle đạt.
  - Playwright (`width-390`): **15/15** test đạt trên `qa/admin-navigation.spec.js`, `qa/form-builder.spec.js`, `qa/cart.spec.js`, `qa/shopping.spec.js` và `qa/editor-checkout.spec.js`.
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu hiện có; truy vấn `?lowStock=1` dùng single-field index mặc định trên `inventory.quantity`.

## 19/11/2026 — Thêm 3 mục riêng trong Visual Builder cho Form giỏ hàng, Form đặt hàng và Form đã đặt hàng với bộ chỉnh toàn diện

- **Lý do**: Chủ website yêu cầu tách **Form giỏ hàng** và **Form đặt hàng** thành các mục riêng ngay trong danh sách của **Visual Builder** để xem trước trực tiếp và chỉnh sửa được đầy đủ mọi thành phần, đồng thời bổ sung thêm mục **Form đã đặt hàng** (màn hình xác nhận sau khi đặt đơn) để tiện chỉnh sửa và xem trước.
- **Thay đổi chính**:
  - **3 mục mới trong Visual Builder (`src/lib/page-sections.js`, `src/admin/builder/VisualBuilder.jsx`, `src/admin/builder/StylePanels.jsx`, `src/admin/builder/FormBuilderPanels.jsx`, `src/admin/builder/element-options.js`, `src/admin/builder/home-model.js`, `src/admin/builder/save-sections.js`, `src/admin/builder/builder-updaters.js`)**:
    - Thêm 3 mục **Form giỏ hàng** (`cartform`), **Form đặt hàng** (`orderform`) và **Form đã đặt hàng** (`ordersuccess`) vào thanh danh sách mục của Visual Builder (không gắn công tắc ẩn/hiện trang chủ và không ảnh hưởng nút khôi phục của mục khác).
    - Hỗ trợ bấm chọn trực tiếp từng vùng ngay trên khung xem trước (Desktop/Mobile) hoặc chọn từ danh sách thành phần và lưu đúng phần cấu hình đã thay đổi vào `navStyles.cart` và `productDetailStyles.purchaseOptions`.
  - **Form giỏ hàng (`src/components/CartFormPreview.jsx`, `src/components/ShopCart.jsx`, `src/lib/cart-presentation.js`, `src/styles/shop-cart.css`)**:
    - Bổ sung bản xem trước toàn bộ khung giỏ hàng kèm bộ chỉnh đầy đủ: tiêu đề & nút đóng, khung hộp thoại (rộng/bo góc/đệm/nền/viền/đường kẻ/màu nhấn), dòng sản phẩm (bo góc ảnh, kiểu chữ tên/dung tích/giá), khung số lượng, nút **Xóa**, nút **Chi tiết**, dòng phí giao hàng & **Tạm tính**, và nút **Mua ngay** (nội dung, màu, viền, bo góc, chiều cao, font, cỡ chữ máy tính/điện thoại, độ đậm, căn chữ). Áp dụng trực tiếp lên giỏ hàng thật.
  - **Form đặt hàng (`src/components/OrderFormPreview.jsx`, `src/components/OrderFormFields.jsx`, `src/components/OrderForm.jsx`, `src/lib/checkout-presentation.js`, `src/styles/checkout.css`, `src/admin/builder/CheckoutSettings.jsx`, `src/components/ModalDialog.jsx`)**:
    - Bổ sung bản xem trước toàn bộ form đặt hàng trên canvas Visual Builder kèm bộ chỉnh đầy đủ: tiêu đề & nút đóng, khung form & thẻ mục (rộng/đệm/bo góc/nền/viền/màu nhấn), khối sản phẩm (lời hướng dẫn, nhãn dung tích/số lượng, khung & nhãn giá), toàn bộ nhãn và chữ gợi ý của **Thông tin người nhận**, **Địa chỉ giao hàng**, **Thanh toán & ghi chú**, kiểu ô nhập liệu, khối **Tóm tắt thanh toán & đồng ý**, và nút **Đặt hàng ngay** (chữ, màu nền/viền, bo góc, chiều cao, kiểu chữ bình thường & khi đang gửi). Áp dụng trực tiếp lên form đặt hàng thật.
  - **Form đã đặt hàng (`src/components/OrderSuccessView.jsx`, `src/components/OrderReceiptActions.jsx`, `src/components/OrderForm.jsx`, `src/lib/checkout-presentation.js`, `src/styles/checkout.css`)**:
    - Tách giao diện màn hình xác nhận sau khi đặt hàng thành component dùng chung `OrderSuccessContent` / `OrderSuccessPreview` cho cả trang thật và bản xem trước Visual Builder.
    - Cho chỉnh toàn bộ nội dung, màu sắc, khung viền, bo góc và kiểu chữ (font, cỡ chữ máy tính/điện thoại, màu, độ đậm, căn chữ) cho tiêu đề hộp thoại, khung mã đơn & lời cảm ơn, khối xác nhận nhanh (Zalo/Facebook) & lưu ảnh đơn, thẻ chi tiết đơn & thông tin người nhận, ghi chú email, link tra cứu đơn và nút Đóng.
  - **Kiểm thử (`tests/form-builder.test.js`, `qa/form-builder.spec.js`)**:
    - Bổ sung unit test cho cấu hình 3 mục mới và các hàm sinh style khung/nút/biên nhận, cùng kiểm thử Playwright xác minh xem trước trực tiếp, bấm chọn trên preview và lưu cấu hình cho cả 3 form.
- **File / khu vực liên quan**: `src/lib/page-sections.js`, `src/lib/cart-presentation.js`, `src/lib/checkout-presentation.js`, `src/components/ModalDialog.jsx`, `src/components/ShopCart.jsx`, `src/components/CartFormPreview.jsx`, `src/components/OrderForm.jsx`, `src/components/OrderFormFields.jsx`, `src/components/OrderFormPreview.jsx`, `src/components/OrderReceiptActions.jsx`, `src/components/OrderSuccessView.jsx`, `src/styles/shop-cart.css`, `src/styles/checkout.css`, `src/admin/builder/FormBuilderPanels.jsx`, `src/admin/builder/VisualBuilder.jsx`, `src/admin/builder/StylePanels.jsx`, `src/admin/builder/CheckoutSettings.jsx`, `src/admin/builder/element-options.js`, `src/admin/builder/home-model.js`, `src/admin/builder/save-sections.js`, `src/admin/builder/builder-updaters.js`, `tests/form-builder.test.js`, `qa/form-builder.spec.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **252/252** unit test đạt, `eslint .` 0 lỗi, `vite build` và ngân sách bundle đạt.
  - Playwright (`width-390`): **16/16** test đạt trên `qa/form-builder.spec.js`, `qa/cart-settings.spec.js`, `qa/visual-builder-focus.spec.js`, `qa/editor-checkout.spec.js` và `qa/cart.spec.js`.
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu hiện có; các tùy chỉnh mới lưu bổ sung vào các trường cấu hình giao diện sẵn có (`navStyles.cart` và `productDetailStyles.purchaseOptions`) trên tài liệu cấu hình trang chủ.

## 19/11/2026 — Chuyển toàn bộ phần chỉnh Form giỏ hàng, Form Mua ngay và Form đặt hàng vào Visual Builder, bỏ ở mục Cửa hàng cũ

- **Lý do**: Chủ website yêu cầu gom phần chỉnh sửa **Form giỏ hàng**, **Form Mua ngay** và **Form đặt hàng** trực tiếp vào **Visual Builder** (mục **Trang chủ**) để xem trước và lưu chung thuận tiện hơn, đồng thời bỏ 2 tab cũ (**Giỏ hàng** và **Form đặt hàng**) khỏi mục **Cửa hàng**.
- **Thay đổi chính**:
  - **Visual Builder (`src/admin/builder/NavbarPanels.jsx`, `src/admin/builder/ProductDetailPanels.jsx`, `src/admin/builder/StylePanels.jsx`, `src/admin/builder/CartSettings.jsx`, `src/admin/builder/registry.js`, `src/admin/builder/element-options.js`)**:
    - Hiển thị trực tiếp trình chỉnh **Form giỏ hàng & nút giỏ hàng** ngay trong mục **Navbar** (khi chọn nút giỏ hàng hoặc mở thiết lập chung của Navbar) thay vì nút chuyển sang Cửa hàng.
    - Hiển thị trực tiếp trình chỉnh **Form Mua ngay & Form đặt hàng** ngay trong mục **Chi tiết sản phẩm** (khi chọn khung mua hàng hoặc mở thiết lập chung của Chi tiết sản phẩm) thay vì nút chuyển sang Cửa hàng.
    - Tách rõ tên nhãn chỉnh bo góc và chiều cao cho nút **Mua ngay** trong giỏ hàng để không trùng nhãn với nút giỏ hàng trên thanh điều hướng.
  - **Cửa hàng (`src/admin/builder/StoreWorkspace.jsx`, `src/admin/builder/VisualBuilder.jsx`, `src/admin/HomeAdmin.jsx`, `src/admin/AdminApp.jsx`, `src/admin/StoreSettingsLink.jsx`, `src/admin/store-navigation.js`)**:
    - Gỡ bỏ hoàn toàn 2 tab cũ **Giỏ hàng** và **Form đặt hàng** khỏi mục **Cửa hàng**, chỉ giữ lại **Kênh mua và thanh toán** (mặc định) và **Tra cứu đơn**.
  - **Kiểm thử giao diện (`qa/cart-settings.spec.js`, `qa/editor-simplification.spec.js`, `qa/visual-builder-focus.spec.js`, `qa/admin-appearance.spec.js`)**:
    - Cập nhật kịch bản kiểm thử chỉnh trực tiếp Giỏ hàng, Form Mua ngay và Form đặt hàng trong Visual Builder và xác minh mục Cửa hàng chỉ còn 2 tab.
- **File / khu vực liên quan**: `src/admin/builder/NavbarPanels.jsx`, `src/admin/builder/ProductDetailPanels.jsx`, `src/admin/builder/StylePanels.jsx`, `src/admin/builder/CartSettings.jsx`, `src/admin/builder/StoreWorkspace.jsx`, `src/admin/builder/VisualBuilder.jsx`, `src/admin/builder/registry.js`, `src/admin/builder/element-options.js`, `src/admin/HomeAdmin.jsx`, `src/admin/AdminApp.jsx`, `src/admin/StoreSettingsLink.jsx`, `src/admin/store-navigation.js`, `qa/cart-settings.spec.js`, `qa/editor-simplification.spec.js`, `qa/visual-builder-focus.spec.js`, `qa/admin-appearance.spec.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **248/248** unit test đạt, `eslint .` 0 lỗi, `vite build` và ngân sách bundle đạt.
  - Playwright (`width-390`): **25/25** test đạt trên `qa/cart-settings.spec.js`, `qa/editor-simplification.spec.js`, `qa/visual-builder-focus.spec.js`, `qa/editor-checkout.spec.js` và `qa/admin-appearance.spec.js`.
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu.

## 19/11/2026 — Bỏ bước chặn phân quyền ở giao diện quản trị để tài khoản đăng nhập vào xem được đầy đủ

- **Lý do**: Bước kiểm tra phân quyền chi tiết ở giao diện quản trị khiến các tài khoản admin đã đăng nhập bị chặn hoặc bị ẩn mất các mục quản lý. Chủ website yêu cầu chỉ cần đăng nhập đúng tài khoản quản trị là vào xem được đầy đủ tất cả các mục.
- **Thay đổi chính**:
  - **Giao diện quản trị (`src/admin/AdminApp.jsx`)**: Bỏ bước chặn theo phản hồi kiểm tra quyền và bỏ cơ chế ẩn từng mục menu ở giao diện; ngay khi đăng nhập Firebase Auth thành công sẽ mở thẳng trang quản trị với đầy đủ toàn bộ 10 mục và các tab con trong màn hình Đơn hàng.
  - **Kiểm thử giao diện (`qa/admin-navigation.spec.js`)**: Cập nhật bỏ bài kiểm tra màn hình chặn phân quyền không còn sử dụng.
- **File / khu vực liên quan**: `src/admin/AdminApp.jsx`, `qa/admin-navigation.spec.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **248/248** unit test đạt, `eslint .` 0 lỗi, `vite build` và ngân sách bundle đạt.
  - Playwright (`width-320` và `width-390`): **2/2** test đạt trên `qa/admin-navigation.spec.js`.
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu.

## 19/11/2026 — Gộp đặt nhiều sản phẩm chung trong giỏ hàng, chỉnh giao diện nút Mua ngay trên máy tính và tối ưu mượt form đặt hàng

- **Lý do**: Trong giỏ hàng cần bỏ nút mua riêng trên từng dòng và chỉ giữ một nút **Mua ngay** chung ở chân giỏ để đặt nhiều sản phẩm trong cùng một đơn; trên màn hình máy tính, thanh giá kèm nút **Mua ngay** ở trang chi tiết sản phẩm bị kéo giãn rộng và lệch màu so với cột nút phía trên, đồng thời nút **Thêm vào giỏ** bị thiếu biểu tượng giỏ hàng; form đặt hàng có độ trễ khi cuộn và chọn địa chỉ.
- **Thay đổi chính**:
  - **Đặt chung nhiều sản phẩm trong giỏ hàng (Frontend & Backend)**:
    - Bỏ nút mua riêng trên từng dòng trong giỏ hàng (`src/components/ShopCart.jsx`, `src/styles/shop-cart.css`), giữ lại chỉnh số lượng, **Xóa** và **Chi tiết**; đặt một nút **Mua ngay** duy nhất ở chân giỏ để mở form đặt chung toàn bộ sản phẩm hợp lệ và còn hàng.
    - Mở rộng form đặt hàng, biên nhận, trang tra cứu đơn và trang quản trị đơn (`src/components/OrderForm.jsx`, `src/components/OrderFormFields.jsx`, `src/components/OrderTrackingDetails.jsx`, `src/admin/OrdersAdmin.jsx`) để hiển thị danh sách đầy đủ các sản phẩm trong đơn gộp và tự động xóa đúng các món đã đặt khỏi giỏ sau khi gửi thành công.
    - Mở rộng API tạo đơn, tồn kho, email đơn hàng và tra cứu đơn (`server/orders.js`, `server/inventory.js`, `server/order-mail.js`, `server/order-tracking.js`) để hỗ trợ đơn nhiều sản phẩm (kiểm tra giá/dung tích, giữ chỗ, trừ kho và hoàn giữ chỗ theo từng sản phẩm) đồng thời tương thích hoàn toàn với đơn một sản phẩm cũ.
  - **Giao diện trang chi tiết sản phẩm trên máy tính (`src/components/ProductDetail.jsx`, `src/styles/product-detail.css`)**:
    - Sửa tên biểu tượng để nút **Thêm vào giỏ** hiển thị đúng biểu tượng giỏ hàng bên trái.
    - Căn khung giá và nút **Mua ngay** trên màn hình máy tính gọn đúng chiều rộng cột nút phía trên, bỏ hiệu ứng kính mờ thừa và khôi phục màu hồng nổi bật cho nút **Mua ngay**.
  - **Tối ưu độ mượt cho form đặt hàng (`src/styles/checkout.css`, `src/components/AddressSelect.jsx`, `src/components/ModalDialog.jsx`)**:
    - Bỏ hiệu ứng làm mờ nền liên tục trên thanh tiêu đề và thanh nút bấm dính bên trong hộp thoại đặt hàng, đồng thời cô lập phạm vi bố cục của hộp thoại để giảm tải vẽ lại khi cuộn và nhập liệu.
    - Giới hạn số dòng địa chỉ hiển thị cùng lúc trong danh sách xổ xuống (tối đa 60 dòng kèm gợi ý gõ tên lọc nhanh) và tránh cập nhật lại kích thước khung nhìn khi giá trị không đổi.
  - **Chỉnh giao diện trong trang quản trị (`src/admin/builder/CartSettings.jsx`, `src/admin/builder/PurchaseOptionsSettings.jsx`, `src/components/ShopCart.jsx`, `src/styles/product-detail.css`)**:
    - Bổ sung mục **Nút Mua ngay trong giỏ hàng** trong phần cài đặt Giỏ hàng của Visual Builder (cho chỉnh chữ nút, màu nền, màu viền, bo góc, chiều cao, font chữ, cỡ chữ máy tính/điện thoại, màu chữ, độ đậm, căn chữ kèm xem trước trực tiếp và áp dụng ra giỏ hàng thật).
    - Đồng bộ bo góc và màu viền khung **Mua ngay** trên máy tính theo cấu hình admin, đồng thời hiển thị thêm tùy chỉnh màu nền, viền và kiểu chữ nút **Thêm vào giỏ** ngay trong mục **Màu và kiểu chữ các nút** của phần Chi tiết sản phẩm.
- **File / khu vực liên quan**: `src/components/ShopCart.jsx`, `src/styles/shop-cart.css`, `src/admin/builder/CartSettings.jsx`, `src/admin/builder/PurchaseOptionsSettings.jsx`, `src/components/OrderForm.jsx`, `src/components/OrderFormFields.jsx`, `src/components/OrderTrackingDetails.jsx`, `src/styles/order-tracking.css`, `src/admin/OrdersAdmin.jsx`, `src/components/ProductDetail.jsx`, `src/styles/product-detail.css`, `src/styles/checkout.css`, `src/components/AddressSelect.jsx`, `src/components/ModalDialog.jsx`, `server/orders.js`, `server/inventory.js`, `server/order-mail.js`, `server/order-tracking.js`, `tests/orders.test.js`, `qa/cart.spec.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **248/248** unit test đạt (bao gồm test mới cho đơn nhiều sản phẩm và kiểm kho), `eslint .` 0 lỗi, `vite build` và ngân sách bundle đạt.
  - Playwright (`width-320` và `width-390`): **26/26** test đạt trên `qa/cart.spec.js`, `qa/shopping.spec.js` và `qa/editor-checkout.spec.js`.
- **Ảnh hưởng database**: Bổ sung tùy chọn trường mảng `items` trên tài liệu đơn hàng trong collection `orders` khi khách đặt từ 2 sản phẩm trở lên; vẫn giữ trường `product` tóm tắt để tương thích ngược với các đơn và truy vấn cũ, không thay đổi rules hay index.

## 19/11/2026 — Tách riêng nút Chi tiết và Mua ngay trong giỏ hàng, đồng bộ giao diện nút Thêm vào giỏ trên trang sản phẩm

- **Lý do**: Trong giỏ hàng cần giữ nút **Chi tiết** đi tới trang chi tiết sản phẩm và bổ sung nút **Mua ngay** ngay trên từng dòng sản phẩm để đặt hàng trực tiếp; đồng thời nút **Thêm vào giỏ** trên trang chi tiết sản phẩm chưa đồng bộ kích thước, màu sắc và bố cục với nhóm nút mua hàng bên cạnh và cần cho chỉnh sửa trong trang quản trị.
- **Thay đổi chính**:
  - **Giỏ hàng (`src/components/ShopCart.jsx`, `src/lib/cart-copy.js`, `src/styles/shop-cart.css`)**:
    - Nút **Chi tiết** chuyển tới trang chi tiết sản phẩm bình thường, không tự bật form đặt hàng.
    - Bổ sung nút **Mua ngay** nổi bật trên từng dòng sản phẩm trong giỏ để mở thẳng form đặt hàng tại chỗ (chỉ hiển thị khi website đang bật nhận đơn, tự trừ đúng số lượng trong giỏ sau khi đặt thành công). Cho phép đổi chữ nút **Mua ngay** trong phần cài đặt Giỏ hàng của admin.
  - **Trang chi tiết sản phẩm và Visual Builder (`src/components/ProductDetail.jsx`, `src/styles/product-detail.css`, `src/admin/builder/registry.js`, `src/admin/builder/ProductDetailPanels.jsx`, `src/admin/builder/PurchaseOptionsSettings.jsx`)**:
    - Thiết kế lại nút **Thêm vào giỏ** cùng chiều rộng tối đa, chiều cao, bo góc, khoảng cách, sắc thái và bố cục biểu tượng đồng bộ hoàn toàn với nút **Tư vấn** và khối kênh mua hàng bên dưới.
    - Bổ sung tùy chỉnh trong Visual Builder cho nút **Thêm vào giỏ** (chữ nút, màu nền, màu viền, font chữ, cỡ chữ máy tính/điện thoại, độ đậm, căn chữ) có xem trước và lưu cấu hình.
- **File / khu vực liên quan**: `src/components/ShopCart.jsx`, `src/lib/cart-copy.js`, `src/styles/shop-cart.css`, `src/components/ProductDetail.jsx`, `src/styles/product-detail.css`, `src/admin/builder/registry.js`, `src/admin/builder/ProductDetailPanels.jsx`, `src/admin/builder/PurchaseOptionsSettings.jsx`, `qa/cart.spec.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **247/247** unit test đạt, `eslint .` 0 lỗi, `vite build` và ngân sách bundle đạt.
  - Playwright (`width-320` và `width-390`): **18/18** test đạt trên `qa/cart.spec.js` và `qa/editor-checkout.spec.js`.
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu.

## 19/11/2026 — Sửa lỗi toàn diện cho Web bán hàng, Trang quản trị và Hệ thống máy chủ

- **Lý do**: Rà soát và khắc phục các lỗi thao tác, phân quyền, đồng bộ dữ liệu, bảo mật và trải nghiệm người dùng trên cả 3 lớp (Web khách hàng, Trang quản trị và API/Rules).
- **Thay đổi chính**:
  - **Web khách hàng**:
    - Bổ sung nút "Thêm vào giỏ" trên trang chi tiết sản phẩm; khi bấm từ giỏ hàng sang trang sản phẩm sẽ mở sẵn form đặt hàng và ghi rõ ở chân giỏ là đặt theo từng sản phẩm.
    - Khắc phục lỗi mất chạm chọn Tỉnh/Phường trên iOS Safari; giữ nút "Đặt hàng ngay" bấm được để báo lỗi và cuộn tới trường còn thiếu; làm rõ tổng tiền chưa gồm phí giao hàng trước khi chọn địa chỉ; chỉ đóng hộp thoại khi cả lúc nhấn xuống lẫn thả chuột đều nằm ngoài khung.
    - Cải thiện giỏ hàng: không nháy thông báo không khả dụng khi danh sách sản phẩm đang tải, cho phép xóa trắng ô số lượng khi đang gõ, vô hiệu hóa chỉnh số lượng và loại sản phẩm hết hàng khỏi tổng tiền, không báo thêm thành công khi đã đạt giới hạn.
    - Sắp xếp theo giá giữ nguyên danh mục đang lọc và luôn hiển thị thanh chọn danh mục; thêm nút đóng trên menu di động; cho phép cuộn ảnh dọc khi phóng to ở mức 100%; tách bố cục tra cứu theo mã đơn và hiển thị lỗi tải thêm đơn ngay cạnh nút bấm; giữ nguyên thông báo quá thời gian ở trợ lý chat; dùng điều hướng nội bộ cho chân trang, bỏ liên kết rỗng và chữ mẫu thừa, thêm nút quay về trang chủ ở trang không tồn tại.
  - **Trang quản trị**:
    - Phân tách đúng quyền trong màn hình Đơn hàng: tài khoản chỉ có quyền đơn hàng không bị gọi API email marketing khi mở khung gửi thư riêng cho khách, đồng thời ẩn tab Thư tự động và tab Chữ trang tra cứu nếu không có quyền tương ứng.
    - Tự làm mới lịch sử email sau khi gửi lại thư xác nhận; xóa bộ lọc đơn gồm cả bộ lọc email; lọc theo khách hàng tự đặt lại bộ lọc email; hiện thông báo lỗi nếu đăng xuất thất bại.
    - Bổ sung cảnh báo rời trang khi chưa lưu và xác nhận trước khi tải lại ở Phí vận chuyển và Email; chống bấm xóa sản phẩm nhiều lần khi đang bận; chống trùng dòng khi tải thêm danh sách email.
    - Visual Builder: khôi phục mặc định xóa sạch giá trị cũ và đẩy được lên máy chủ, ẩn nút khôi phục ở hai mục không hỗ trợ, tính trạng thái chưa lưu chính xác sau khi Hoàn tác, giữ thanh lưu hiện khi có thay đổi ở tab cài đặt cửa hàng, và thêm nút "Thử lại" khi tải dữ liệu lỗi.
  - **Hệ thống máy chủ và Rules**:
    - Vô hiệu hóa tài khoản quản trị trong `adminUsers` lập tức chặn quyền ở cả API, Firestore Rules và Storage Rules (ưu tiên ghi đè cả custom claim và biến môi trường).
    - Khôi phục email chào mừng bị kẹt ở trạng thái đang gửi sau 5 phút và chống ghi đè trạng thái bằng kiểm tra phiên gửi trong giao dịch; chặn gửi email marketing ngay từ đầu nếu thiếu cấu hình hủy đăng ký; không ghi đè thời điểm hủy đăng ký khi gửi lặp lại.
    - Trừ số lượng giữ chỗ khi tính trạng thái còn/hết hàng; lọc đúng đơn đang chờ xử lý khi kiểm kho; sắp xếp danh sách tra cứu đơn theo thời gian mới nhất; dùng HMAC kèm khóa bí mật cho giới hạn tần suất; tách bộ đếm thống kê khỏi giao dịch để giảm xung đột; xóa cache lỗi ở API địa chỉ; xử lý lỗi parse JSON, giới hạn kích thước nội dung và lỗi xác thực dịch vụ mail gọn gàng.
- **File / khu vực liên quan**:
  - Web khách hàng: `src/components/ShopCart.jsx`, `src/components/ProductDetail.jsx`, `src/components/AddressSelect.jsx`, `src/components/OrderFormFields.jsx`, `src/components/ModalDialog.jsx`, `src/components/CatalogFilters.jsx`, `src/components/Collection.jsx`, `src/components/Navbar.jsx`, `src/components/OrderTracking.jsx`, `src/components/OrderTrackingSearch.jsx`, `src/components/Footer.jsx`, `src/components/About.jsx`, `src/hooks/useChatConversation.js`, `src/App.jsx`, `src/styles/product-detail.css`, `src/styles/order-tracking.css`.
  - Trang quản trị: `src/admin/AdminApp.jsx`, `src/admin/OrdersAdmin.jsx`, `src/admin/OrderEmails.jsx`, `src/admin/ShippingAdmin.jsx`, `src/admin/ProductsAdmin.jsx`, `src/admin/NewsletterAdmin.jsx`, `src/admin/builder/VisualBuilder.jsx`, `src/admin/builder/save-sections.js`.
  - Máy chủ & Rules: `server/admin-auth.js`, `server/newsletter.js`, `server/newsletter-admin.js`, `server/newsletter-content.js`, `server/microsoft-mail.js`, `server/unsubscribe.js`, `server/storefront-stock.js`, `server/inventory.js`, `server/order-tracking.js`, `server/analytics.js`, `server/addresses.js`, `firestore.rules`, `storage.rules`.
  - Kiểm thử: `tests/firestore-memory.js`, `tests/inventory.test.js`, `tests/mail-flows.test.js`, `tests/newsletter.test.js`, `qa/shopping.spec.js`, `qa/cart.spec.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **247/247** unit test đạt, `eslint .` 0 lỗi, `vite build` và kiểm tra ngân sách bundle đạt.
  - Playwright (`width-320` và `width-390`): **30/30** test đạt trên `qa/shopping.spec.js`, `qa/cart.spec.js`, `qa/editor-checkout.spec.js` và `qa/admin-navigation.spec.js`.
- **Ảnh hưởng database**:
  - Cập nhật `firestore.rules` và `storage.rules` để tài khoản quản trị có `enabled !== true` trong `adminUsers` bị từ chối quyền ngay cả khi còn claim hoặc cấu hình biến môi trường.
  - Truy vấn tra cứu đơn theo số điện thoại bổ sung sắp xếp theo `createdAt` giảm dần (cần đảm bảo composite index `phoneHash` + `createdAt desc` trên collection `orders` khi triển khai Firestore).

## 19/11/2026 — Giữ nguyên thông báo quá thời gian khi nội dung phản hồi tra cứu đơn bị treo

- **Lý do**: Nếu máy chủ đã trả phần đầu phản hồi nhưng nội dung bị treo quá 20 giây, bước đọc JSON trước đó nuốt lỗi hủy yêu cầu khiến người dùng thấy thông báo lỗi chung thay vì thông báo chờ quá lâu.
- **Thay đổi chính**:
  - **Chuyển lỗi hủy/quá thời gian về đúng nhánh xử lý (`src/components/OrderTracking.jsx`)**: Không nuốt lỗi hủy yêu cầu khi đọc nội dung phản hồi ở cả bước tra cứu danh sách lẫn bước mở chi tiết đơn, đảm bảo hiển thị đúng thông báo chờ quá lâu.
- **File / khu vực liên quan**: `src/components/OrderTracking.jsx`.
- **Kiểm tra đã chạy**:
  - `npm run lint`, `npm run build`: 0 lỗi, 0 cảnh báo.
  - Playwright (`width-320` và `width-390`): **8/8** test đạt trên `qa/shopping.spec.js`.
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu.

## 19/11/2026 — Thêm giới hạn 20 giây cho yêu cầu tải chi tiết đơn và tách dòng thông báo lỗi lưu trên thanh đáy mobile

- **Lý do**: (1) Yêu cầu tải chi tiết đơn hàng chưa có thời hạn chờ và cơ chế hủy nên có thể kẹt ở trạng thái đang tải và khóa các nút khác nếu mạng treo; (2) thông báo lỗi lưu trong Visual Builder nằm trong thanh đáy không xuống dòng khiến nút "Lưu tất cả" bị ép chật trên màn hình `320px`.
- **Thay đổi chính**:
  - **Giới hạn thời gian và hủy yêu cầu tải chi tiết (`src/components/OrderTracking.jsx`)**: Áp dụng cơ chế hủy yêu cầu và giới hạn chờ 20 giây tương tự form tra cứu; tự hủy khi rời trang, đổi chế độ, sửa ô nhập hoặc tra cứu mới, đồng thời hiển thị thông báo quá thời gian/lỗi mạng ngay tại dòng đơn và mở khóa các nút.
  - **Đưa thông báo lỗi lưu lên dòng riêng trên thanh đáy mobile (`src/admin/builder/VisualBuilder.css`)**: Cho thanh đáy tách riêng thông báo lỗi lên một hàng phía trên, giữ trạng thái lưu và nút "Lưu tất cả" trên một hàng gọn và dễ bấm ở `320px`.
- **File / khu vực liên quan**: `src/components/OrderTracking.jsx`, `src/admin/builder/VisualBuilder.css`.
- **Kiểm tra đã chạy**:
  - `npm run lint`, `npm run build`: 0 lỗi, 0 cảnh báo.
  - Playwright (`width-320` và `width-390`): **24/24** test đạt trên `qa/shopping.spec.js` và `qa/editor-checkout.spec.js`.
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu.

## 19/11/2026 — Tối ưu bố cục Visual Builder trên màn hình hẹp, báo tải/lỗi ngay tại dòng tra cứu đơn và tăng vùng chạm giỏ hàng

- **Lý do**: Khắc phục 3 điểm trải nghiệm mobile phát hiện qua kiểm tra giao diện: (1) Visual Builder ở 320px xếp dọc toàn bộ danh sách mục trước phần xem trước và thanh lưu cố định bị xuống 3 hàng do gộp cả nút Hoàn tác/Làm lại/Khôi phục mặc định; (2) màn hình tra cứu đơn hiển thị trạng thái tải và lỗi của nút "Xem chi tiết" ở form phía trên, dễ nằm ngoài vùng nhìn trên điện thoại; (3) nút tăng/giảm số lượng trong giỏ hàng nhỏ (~30×36px) gây khó chạm trên màn hình hẹp.
- **Thay đổi chính**:
  - **Thu gọn Visual Builder trên mobile (`src/admin/builder/VisualBuilder.jsx`, `src/admin/builder/VisualBuilder.css`)**: Chuyển danh sách mục trên màn hình `<= 800px` thành dải cuộn ngang một hàng gọn nhẹ; tách nhóm Hoàn tác / Làm lại / Khôi phục mặc định lên thanh công cụ trên và chỉ giữ trạng thái lưu cùng nút "Lưu tất cả" trên một hàng ở thanh đáy cố định.
  - **Phản hồi tải và lỗi ngay tại dòng đơn đang mở (`src/components/OrderTracking.jsx`, `src/styles/order-tracking.css`)**: Hiển thị trạng thái "Đang tải…" trực tiếp trên nút "Xem chi tiết" của dòng đang bấm và đặt thông báo lỗi tải chi tiết ngay trong thẻ dòng đơn tương ứng thay vì đẩy lên form phía trên.
  - **Tăng vùng chạm nút số lượng giỏ hàng (`src/styles/shop-cart.css`)**: Nâng kích thước nút tăng/giảm lên tối thiểu `44×44px` và cho nhóm điều khiển xuống dòng gọn gàng ở màn hình `<= 480px`.
- **File / khu vực liên quan**: `src/admin/builder/VisualBuilder.jsx`, `src/admin/builder/VisualBuilder.css`, `src/components/OrderTracking.jsx`, `src/styles/order-tracking.css`, `src/styles/shop-cart.css`.
- **Kiểm tra đã chạy**:
  - `npm run lint`, `npm run build`: 0 lỗi, 0 cảnh báo.
  - Playwright (`width-320` và `width-390`): **26/26** test đạt trên `qa/editor-checkout.spec.js`, `qa/shopping.spec.js` và `qa/cart.spec.js`; đã kiểm tra ảnh chụp Visual Builder ở `320px`.
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu.

## 19/11/2026 — Kiểm tra đủ 3 cờ quyền trong phản hồi đăng nhập admin để phân biệt phản hồi lỗi với tài khoản thiếu quyền

- **Lý do**: Nếu phản hồi kiểm tra quyền trả về đối tượng rỗng hoặc thiếu một trong ba quyền (đơn hàng, email, quản trị đầy đủ), giao diện trước đó có thể hiểu nhầm là tài khoản không có quyền hoặc chỉ hiện một phần menu.
- **Thay đổi chính**:
  - **Xác thực đủ 3 cờ quyền boolean (`src/admin/AdminApp.jsx`)**: Yêu cầu phản hồi kiểm tra quyền phải có đủ cả 3 trường boolean; nếu thiếu bất kỳ trường nào sẽ hiển thị màn hình "Thử lại" báo phản hồi chưa đầy đủ.
  - **Mở rộng kiểm thử (`qa/admin-navigation.spec.js`)**: Kiểm tra cả 3 tình huống phản hồi thiếu quyền, đối tượng quyền rỗng và đối tượng chỉ có một phần quyền.
- **File / khu vực liên quan**: `src/admin/AdminApp.jsx`, `qa/admin-navigation.spec.js`.
- **Kiểm tra đã chạy**:
  - `npm run lint`, `npm run build`: 0 lỗi, 0 cảnh báo.
  - Playwright (`width-390`): **2/2** test đạt trên `qa/admin-navigation.spec.js`.
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu.

## 19/11/2026 — Chuyển sang màn hình Thử lại khi phản hồi kiểm tra quyền admin thiếu danh sách quyền

- **Lý do**: Khi frontend và API lệch phiên bản dẫn tới phản hồi kiểm tra quyền thiếu trường danh sách quyền, giao diện admin trước đó tự mặc định quyền đầy đủ khiến nhân viên chỉ quản lý đơn có thể mở màn hình chỉnh sửa nội dung rồi mới gặp lỗi lúc lưu.
- **Thay đổi chính**:
  - **Fail-closed tại cổng vào quản trị (`src/admin/AdminApp.jsx`)**: Bỏ mặc định quyền đầy đủ; nếu phản hồi kiểm tra quyền thiếu thông tin quyền thì hiển thị màn hình "Thử lại" hiện có thay vì mở khung quản trị.
  - **Cập nhật kiểm thử giao diện (`qa/admin-navigation.spec.js`, `qa/admin-appearance.spec.js`)**: Cập nhật dữ liệu giả lập trả đầy đủ quyền và bổ sung kịch bản kiểm tra màn hình "Thử lại" khi thiếu quyền.
- **File / khu vực liên quan**: `src/admin/AdminApp.jsx`, `qa/admin-navigation.spec.js`, `qa/admin-appearance.spec.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **247/247** test Node đạt, `eslint .` 0 lỗi, `vite build` 0 cảnh báo, giới hạn bundle đạt (`425.767` bytes / `138.214` gzip bytes).
  - Playwright (`width-390`): **9/9** test đạt trên `qa/admin-appearance.spec.js` (7/7) và `qa/admin-navigation.spec.js` (2/2).
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu.

## 19/11/2026 — Chặn hiển thị mục ghi Firestore cho tài khoản thiếu quyền đầy đủ, đồng bộ quyền gửi thử email đơn và tắt vòng sáng khi tắt hiệu ứng nhấn

- **Lý do**: Khắc phục 3 điểm phát hiện sau đợt review: (1) tài khoản chỉ có quyền đơn hàng vẫn thấy các mục ghi trực tiếp Firestore (Sản phẩm, Trang chủ, Cửa hàng, Phí vận chuyển, Chat AI) rồi mới lỗi khi lưu; (2) admin đầy đủ được cấp quyền qua Firebase claim hoặc `adminUsers.enabled` bị từ chối 403 khi bấm Gửi thử email từ đơn hàng thật; (3) tắt hiệu ứng nhấn trong Visual Builder vẫn còn vòng sáng 420ms ở nút "Mua ngay".
- **Thay đổi chính**:
  - **Ẩn các mục ghi trực tiếp Firestore khi không có quyền quản trị đầy đủ (`src/admin/AdminApp.jsx`)**: Chỉ hiển thị Sản phẩm, Trang chủ, Cửa hàng, Phí vận chuyển và Chat AI khi tài khoản có quyền quản trị đầy đủ (`permissions.full`).
  - **Đồng bộ kiểm tra quyền đơn hàng khi gửi email thử từ đơn thật (`server/admin-auth.js`, `server/newsletter-admin.js`, `tests/newsletter.test.js`)**: Dùng chung phép kiểm tra quyền đơn hàng (chấp nhận cả custom claim, `adminUsers.enabled === true` và biến môi trường) thay vì chỉ kiểm tra danh sách UID trong biến môi trường; bổ sung test xác nhận.
  - **Tắt vòng sáng nút "Mua ngay" khi tắt hiệu ứng nhấn (`src/components/ProductDetail.jsx`)**: Bỏ qua vòng sáng 420ms khi tùy chọn hiệu ứng nhấn nút đang tắt trong Visual Builder.
- **File / khu vực liên quan**: `src/admin/AdminApp.jsx`, `server/admin-auth.js`, `server/newsletter-admin.js`, `src/components/ProductDetail.jsx`, `tests/newsletter.test.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **247/247** test Node đạt, `eslint .` 0 lỗi, `vite build` 0 cảnh báo, giới hạn bundle đạt (`425.767` bytes / `138.216` gzip bytes).
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu.

## 19/11/2026 — Siết điều kiện `adminUsers.enabled`, tách quyền đơn hàng/email, chặn thanh toán đơn hủy và sửa giỏ hàng/Zalo/reduced-motion

- **Lý do**: Khắc phục 6 điểm phát hiện sau đợt review kế tiếp: (1) API chỉ kiểm tra `adminUsers/{uid}` tồn tại thay vì `enabled === true` như `firestore.rules`; (2) gộp quyền `ORDER_ADMIN_UIDS` với `NEWSLETTER_ADMIN_UIDS` và chặn tài khoản chỉ có quyền email ngay tại `whoami`; (3) mua trực tiếp một sản phẩm hoặc mua một phần số lượng từ giỏ làm xóa cả dòng trong giỏ; (4) đơn đã hủy vẫn có thể nhận request đánh dấu `paid` từ tab admin cũ; (5) nhánh Zalo fallback báo đã lưu ảnh trước khi tải thành công; (6) vòng sáng nút "Mua ngay" vẫn chạy khi bật `prefers-reduced-motion: reduce`.
- **Thay đổi chính**:
  - **Đồng bộ `adminUsers.enabled === true` & phân tách quyền chức năng (`server/admin-auth.js`, `server/newsletter-admin.js`, `server/orders.js`, `src/admin/AdminApp.jsx`, `src/admin/useOrderNotifications.js`)**: Kiểm tra `doc.exists && doc.data()?.enabled === true` khớp `firestore.rules`. Tách `server/newsletter-admin.js` chỉ chấp nhận `NEWSLETTER_ADMIN_UIDS` (cùng full admin). Bổ sung `resolveAdminPermissions()` cho `GET /api/admin-orders?whoami=1` trả `permissions: { orders, newsletter, full }` để tài khoản chỉ có quyền email vẫn đăng nhập được và `AdminApp` chỉ hiện các mục được cấp quyền đồng thời không poll thông báo đơn hàng khi không có quyền `orders`.
  - **Chặn cập nhật thanh toán trên đơn đã hủy (`server/orders.js`)**: Trong transaction cập nhật đơn, từ chối mọi yêu cầu đổi `paymentStatus` với HTTP `409` nếu đơn đang ở trạng thái `cancelled`.
  - **Phân biệt mua trực tiếp với mua từ giỏ & trừ đúng số lượng (`src/components/ProductDetail.jsx`, `src/components/OrderForm.jsx`, `src/components/ShopCart.jsx`)**: Chỉ phát sự kiện `orora-cart-remove` khi khách đi từ giỏ (`fromCart = true`) và truyền đúng `quantity` đã đặt để `ShopCart` trừ đúng số lượng còn lại thay vì xóa cả dòng.
  - **Báo trạng thái chính xác ở nhánh Zalo fallback & tôn trọng `prefers-reduced-motion` (`src/components/OrderReceiptActions.jsx`, `src/components/ProductDetail.jsx`, `src/styles/product-detail.css`)**: Chỉ báo "Đã lưu ảnh đơn hàng" sau khi `downloadOrderReceipt` hoàn tất, và báo lỗi `role="alert"` nếu tải thất bại; tắt animation vòng sáng và chuyển động nút "Mua ngay" khi bật `prefers-reduced-motion: reduce`.
- **File / khu vực liên quan**: `server/admin-auth.js`, `server/newsletter-admin.js`, `server/orders.js`, `src/admin/AdminApp.jsx`, `src/admin/useOrderNotifications.js`, `src/components/ProductDetail.jsx`, `src/components/OrderForm.jsx`, `src/components/ShopCart.jsx`, `src/components/OrderReceiptActions.jsx`, `src/styles/product-detail.css`, `tests/orders.test.js`, `tests/order-activity.test.js`, `tests/newsletter.test.js`, `qa/cart.spec.js`, `qa/order-receipt.spec.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **247/247** test Node đạt (bao gồm test từ chối `adminUsers` có `enabled: false` / thiếu `enabled`, tách quyền `ORDER_ADMIN_UIDS` vs `NEWSLETTER_ADMIN_UIDS`, và chặn `paymentStatus: "paid"` trên đơn đã hủy), `eslint .` 0 lỗi, `vite build` 0 cảnh báo, vượt giới hạn bundle (`425.767` bytes / `138.219` gzip bytes).
  - Playwright (`width-390`): **6/6** test đạt trên `qa/order-receipt.spec.js`, `qa/cart.spec.js`, `qa/admin-navigation.spec.js` (bao gồm kịch bản tải ảnh Zalo lỗi và trừ một phần số lượng giỏ hàng).
- **Ảnh hưởng database**: Không thay đổi schema hay dữ liệu; điều kiện đọc `adminUsers/{uid}` phía API nay yêu cầu `enabled === true` đồng nhất hoàn toàn với `firestore.rules`.

## 19/11/2026 — Đồng bộ quyền admin, siết máy trạng thái đơn, bảo vệ tra cứu, gắn hủy đăng ký email và tối ưu Firestore/UX toàn trang

- **Lý do**: Khắc phục toàn bộ các điểm tồn đọng từ đợt review tổng thể BE + FE (admin và storefront): lệch quyền admin giữa API và Firestore rules, trạng thái đơn cho phép lùi/bỏ thanh toán sau khi trừ kho và thiếu xác nhận khi hủy/hoàn tất, gửi lại `requestId` bị tính rate limit, tra cứu đơn bằng mã không cần xác minh SĐT, thư marketing thiếu liên kết hủy đăng ký, giỏ hàng chưa đồng bộ giữa các tab / chưa tự xóa sản phẩm vừa đặt, và các truy vấn Firestore còn quét toàn bộ đơn chờ hoặc gọi lẻ từng document.
- **Thay đổi chính**:
  - **Đồng bộ quyền admin & cổng `whoami` (`server/admin-auth.js`, `server/orders.js`, `server/inventory.js`, `server/newsletter-admin.js`, `server/analytics.js`, `src/admin/AdminApp.jsx`, `src/admin/AdminLogin.jsx`)**: Gộp kiểm tra quyền admin vào `requireAdmin()` dùng chung cho cả 4 nhóm API (chấp nhận Firebase custom claim `admin === true`, danh sách env `ORDER_ADMIN_UIDS`/`NEWSLETTER_ADMIN_UIDS`, hoặc document `adminUsers/{uid}` trên Firestore). Bổ sung `GET /api/admin-orders?whoami=1`; `AdminApp` kiểm tra quyền trước khi mở khung quản trị và hiển thị thẻ báo thiếu quyền kèm UID/Thử lại/Đăng xuất nếu tài khoản chưa được cấp quyền; `AdminLogin` Việt hóa đầy đủ mã lỗi Firebase Auth.
  - **Máy trạng thái đơn hàng chặt chẽ & thao tác nhanh mail (`server/orders.js`, `server/order-mail.js`, `src/admin/OrdersAdmin.jsx`, `src/components/OrderForm.jsx`)**: Áp dụng bảng chuyển trạng thái `NEXT_ORDER_STATUSES` ở cả server và UI (chặn lùi trạng thái, chặn bỏ tick thanh toán sau khi đã xuất kho/hoàn tất/hủy); thêm hộp thoại xác nhận trước khi Hủy đơn hoặc Hoàn tất. Kiểm tra replay `orders/{requestId}` **trước** bước rate limit để khách bấm lại sau timeout nhận ngay `201` mà không tốn hạn mức. Cập nhật thông báo mail đang xử lý ở nền trên `OrderForm`, bổ sung `{{shippingFee}}` và `{{totalAmount}}` vào `DEFAULT_ORDER_MESSAGE`, thêm nút **Gửi lại mail / Gỡ kẹt mail** trực tiếp ở bảng đơn và tab email trong `OrdersAdmin`.
  - **Bảo mật tra cứu đơn hàng (`server/order-tracking.js`, `src/lib/order-tracking-copy.js`, `src/components/OrderTrackingSearch.jsx`, `src/components/OrderTracking.jsx`, `src/components/OrderForm.jsx`)**: Tra cứu bằng mã đơn bắt buộc kèm số điện thoại đặt hàng (hoặc 4 số cuối); tra cứu bằng SĐT chỉ trả tóm tắt gọn (không trả sẵn tên sản phẩm/dung tích/tạm tính/phí giao hàng) và tải chi tiết theo yêu cầu khi bấm **Xem chi tiết**. Thêm nhãn/placeholder chỉnh được trong admin (`codePhoneLabel`, `codePhonePlaceholder`) và tự truyền `phone` từ màn hình đặt hàng thành công.
  - **Liên kết hủy đăng ký & header `List-Unsubscribe` (`server/newsletter-content.js`, `server/newsletter-admin.js`, `server/microsoft-smtp.js`, `docs/EMAIL-SETUP.md`)**: Tự động nối liên kết hủy đăng ký đã ký (`/api/unsubscribe`) vào thư chào mừng và thư chiến dịch, đồng thời gắn header `List-Unsubscribe` / `List-Unsubscribe-Post` khi gửi qua SMTP.
  - **UX giỏ hàng, thanh dưới, biên lai & dọn mã thừa (`src/lib/cart-copy.js`, `src/components/ShopCart.jsx`, `src/components/MobileShopNav.jsx`, `src/lib/order-receipt.js`, `src/admin/builder/ImageUploadControl.jsx`, `qa/ui-efficiency.spec.js`)**: Đồng bộ giỏ hàng giữa các tab qua sự kiện `storage`, tự xóa sản phẩm vừa đặt khỏi giỏ qua sự kiện `orora-cart-remove`, ngắt `MutationObserver` ở `MobileShopNav` sau khi `.marquee`/`.hero` đã gắn, tăng độ nét ảnh biên lai theo `devicePixelRatio` (tối thiểu 2x), đổi import động trùng sang import tĩnh ở `ImageUploadControl` (xóa cảnh báo Vite `INEFFECTIVE_DYNAMIC_IMPORT`), và xóa 4 file thừa (`src/components/BackToTop.jsx`, `src/styles/back-to-top.css`, `src/data/content.js`, `src/assets/hero.png`).
  - **Tối ưu Firestore & điều hướng Admin (`server/inventory.js`, `server/orders.js`, `src/App.jsx`, `src/admin/AdminApp.jsx`, `src/admin/OrdersAdmin.jsx`, `src/admin/TodayTasks.jsx`)**: Duy trì bộ đếm `inventory/{productId}.reserved` O(1) (tự khởi tạo 1 lần từ đơn cũ nếu document chưa có trường `reserved`, tăng khi đặt đơn và giảm khi hủy/xuất kho) để tránh quét toàn bộ đơn chờ ở mỗi lần đặt; gộp đọc kho bằng `db.getAll` ở `GET /api/inventory`; bổ sung đếm tổng từng trạng thái bằng `.count()` tại `GET /api/admin-orders?summary=1` hiển thị trên thanh lọc `OrdersAdmin`; hỗ trợ route `/admin/*`, lưu tab admin qua URL hash (`#orders`, `#products`, ...), và tải đủ phân trang tồn kho ở `TodayTasks` (tối đa 10 trang).
- **File / khu vực liên quan**: `server/admin-auth.js`, `server/orders.js`, `server/inventory.js`, `server/order-mail.js`, `server/order-tracking.js`, `server/newsletter-content.js`, `server/newsletter-admin.js`, `server/microsoft-smtp.js`, `server/analytics.js`, `src/App.jsx`, `src/admin/AdminApp.jsx`, `src/admin/AdminLogin.jsx`, `src/admin/OrdersAdmin.jsx`, `src/admin/TodayTasks.jsx`, `src/admin/builder/ImageUploadControl.jsx`, `src/components/OrderForm.jsx`, `src/components/OrderTracking.jsx`, `src/components/OrderTrackingSearch.jsx`, `src/components/ShopCart.jsx`, `src/components/MobileShopNav.jsx`, `src/lib/cart-copy.js`, `src/lib/order-receipt.js`, `src/lib/order-tracking-copy.js`, `docs/EMAIL-SETUP.md`, các file test trong `tests/` và `qa/`; xóa `src/components/BackToTop.jsx`, `src/styles/back-to-top.css`, `src/data/content.js`, `src/assets/hero.png`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **246/246** test Node đạt, `eslint .` 0 lỗi, `vite build` 0 cảnh báo, giới hạn bundle đạt (`425.630` bytes / `138.159` gzip bytes).
  - Playwright (`width-390`): **31/31** test đạt trên 10 spec (`qa/order-receipt.spec.js`, `qa/ui-efficiency.spec.js`, `qa/shopping.spec.js`, `qa/cart.spec.js`, `qa/tracking-layout.spec.js`, `qa/tracking-navigation.spec.js`, `qa/admin-navigation.spec.js`, `qa/admin-appearance.spec.js`, `qa/admin-confirm.spec.js`, `qa/admin-consistency.spec.js`). Giới hạn: chưa kiểm thử trên Firestore/SMTP production thật.
- **Ảnh hưởng database**:
  - Bổ sung trường số nguyên tùy chọn `inventory/{productId}.reserved` (tương thích ngược: document cũ chưa có `reserved` được tự tính và ghi khi có đơn mới hoặc cập nhật tồn).
  - Các API quản trị nay đọc thêm `adminUsers/{uid}` làm nguồn cấp quyền đồng bộ với Firestore rules. Không thay đổi dữ liệu cũ hay xóa collection nào.

## 19/11/2026 — Thêm giới hạn tốc độ cho `/api/orders` & `/api/subscribe` và dựng sẵn ảnh đơn hàng để gọi Web Share đồng bộ

- **Lý do**: (1) Chặn spam tự động và ngăn lạm dụng gửi mail xác nhận / chào mừng rác tới email người khác trên `/api/orders` và `/api/subscribe`; (2) trên iOS Safari, việc `await` vẽ canvas PNG trước khi gọi `navigator.share` làm mất user gesture (`NotAllowedError`), cần dựng sẵn `Blob` ảnh đơn hàng ngay khi mở biên lai để gọi `navigator.share` đồng bộ trong sự kiện click.
- **Thay đổi chính**:
  - **Rate limit 2 lớp (IP + email) có fail-open (`server/request-limits.js`, `server/orders.js`, `server/newsletter.js`)**: Mở rộng `reserveRequestBudget` hỗ trợ `key` tùy chỉnh và `windowMs = 60000` (giữ tên trường `minute` cho tương thích ngược, mở rộng `expiresAt`), bổ sung `rateLimitSalt(env)` và `reserveBudgetOrAllow` (nếu Firestore kiểm tra hạn mức gặp lỗi thì vẫn cho qua để không chặn nhầm khách). Áp dụng trên `/api/orders` (IP: 8 đơn/phút; email nhận mail: 5 đơn/ngày) và `/api/subscribe` (IP: 5 lượt/phút; email: 3 lượt/giờ), trả HTTP `429` kèm header `Retry-After`.
  - **Dựng sẵn ảnh PNG & gọi Web Share đồng bộ (`src/lib/order-receipt.js`, `src/components/OrderReceiptActions.jsx`)**: Thay `shareOrderReceipt` bằng `shareOrderReceiptBlob(order, blob)` chạy đồng bộ trong click handler; dựng sẵn `blob` trong `useEffect` khi mở biên lai và gắn `data-receipt-ready` trên nút Zalo; khi `navigator.share` gặp lỗi (như `NotAllowedError`) sẽ báo rõ và chuyển sang tải ảnh dự phòng + mở Zalo ở lần bấm tiếp theo; giữ `role="status"` luôn hiện diện trên `.receipt-download-note`.
  - **Kiểm thử mở rộng (`tests/orders.test.js`, `tests/newsletter.test.js`, `qa/order-receipt.spec.js`)**: Thêm unit test giới hạn IP + email kèm `Retry-After` cho cả hai API và thêm kịch bản Playwright mô phỏng `NotAllowedError` khi chia sẻ.
- **File / khu vực liên quan**: `server/request-limits.js`, `server/orders.js`, `server/newsletter.js`, `src/lib/order-receipt.js`, `src/components/OrderReceiptActions.jsx`, `tests/orders.test.js`, `tests/newsletter.test.js`, `qa/order-receipt.spec.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **243/243** test Node đạt, `eslint .` 0 lỗi, `vite build` và giới hạn bundle đạt (`425.231` bytes / `138.126` gzip bytes).
  - `npx playwright test qa/order-receipt.spec.js --project=width-390`: **3/3** test đạt (chia sẻ file PNG + hủy `AbortError`, lỗi `NotAllowedError` chuyển fallback ở lần bấm 2, và fallback tải PNG khi không hỗ trợ `canShare`). Giới hạn: chưa thử trên iPhone vật lý.
- **Ảnh hưởng database**: Tái sử dụng collection `chatRateLimits` (cùng cấu trúc `minute`, `count`, `expiresAt`) với các khóa băm HMAC riêng theo scope `orders`, `orders-email`, `subscribe`, `subscribe-email`. Không thay đổi Firestore rules hay dữ liệu hiện có. Lưu ý vận hành: đặt biến `CHAT_RATE_LIMIT_SALT` riêng trên Vercel và bật TTL cho trường `chatRateLimits.expiresAt` trên Firestore.

## 19/11/2026 — Dùng Web Share API gửi ảnh đơn qua Zalo và đồng bộ màu hiệu ứng nút Mua ngay theo cấu hình admin

- **Lý do**: Khắc phục hai điểm phản biện sau đợt cập nhật trước: (1) trên iPhone/trình duyệt trong app, tải ảnh PNG song song với việc mở link Zalo dễ bị chặn hoặc ngắt kết nối và tự lưu thông tin người nhận mà khách chưa chủ động bấm; (2) hiệu ứng xung sáng khi nhấn nút Mua ngay đang dùng màu hồng viết cứng `rgba(184, 68, 109)` thay vì lấy theo màu nền nút admin đã chọn.
- **Thay đổi chính**:
  - **Chia sẻ ảnh đơn hàng qua Web Share API (`src/lib/order-receipt.js`, `src/components/OrderReceiptActions.jsx`)**: Tách `renderOrderReceiptBlob`, `canShareOrderReceipt`, `shareOrderReceipt`. Khi trình duyệt hỗ trợ `navigator.canShare({ files })`, bấm **Xác nhận qua Zalo** sẽ chặn chuyển trang tức thì và mở hộp chia sẻ gốc kèm file `ORORA-<mã>.png` để khách chọn Zalo gửi trực tiếp; nếu khách hủy (`AbortError`) sẽ không tự tải ảnh xuống máy. Khi trình duyệt không hỗ trợ chia sẻ file (ví dụ desktop), giữ phương án dự phòng tải ảnh PNG và mở link Zalo.
  - **Đồng bộ màu hiệu ứng xung & bóng đổ nút Mua ngay (`src/components/ProductDetail.jsx`, `src/styles/product-detail.css`)**: Truyền biến CSS `--quick-buy-cta-bg` và dùng `color-mix(in srgb, ...)` dựa trên `purchase.websiteBackground` (hoặc màu tính toán của nút) cho cả bóng đổ CSS lẫn animation xung sáng khi nhấn, bỏ màu hồng viết cứng.
  - **Kiểm thử mở rộng (`qa/order-receipt.spec.js`)**: Bổ sung kịch bản kiểm tra cả nhánh Web Share API kèm `File` PNG (xác nhận không tự download kể cả khi hủy `AbortError`) lẫn nhánh tải ảnh dự phòng.
- **File / khu vực liên quan**: `src/lib/order-receipt.js`, `src/components/OrderReceiptActions.jsx`, `src/components/ProductDetail.jsx`, `src/styles/product-detail.css`, `qa/order-receipt.spec.js`.
- **Kiểm tra đã chạy**:
  - `npm run check`: **241/241** test Node pass, `eslint .` 0 lỗi, `vite build` và giới hạn bundle đạt.
  - Playwright (`npx playwright test qa/order-receipt.spec.js qa/editor-checkout.spec.js`): đạt toàn bộ kịch bản active trên 4 viewport (`320px`, `390px`, `768px`, `1440px`). Giới hạn: chưa kiểm thử hộp chia sẻ hệ điều hành trên iPhone vật lý.
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu. Lưu ý vận hành: vẫn nên đặt biến môi trường `CHAT_RATE_LIMIT_SALT` riêng trên Vercel (`openssl rand -hex 32 | vercel env add CHAT_RATE_LIMIT_SALT production`) thay vì dựa vào fallback `FIREBASE_SERVICE_ACCOUNT_JSON`.

## 18/11/2026 — Khôi phục màu nút trước bản hồng phấn

- Khôi phục màu nút website, admin và giá trị màu mặc định trong Visual Builder theo bản 0035938.
- Kiểm tra: đối chiếu mã nguồn với bản 0035938, chỉ khác nhật ký. npm run check và 12 bài Playwright ở 390 px đều đạt.
- Database: giữ nguyên dữ liệu, schema và rules.

## 18/11/2026 — Làm nhạt màu nút cho giao diện kính lỏng

- Dùng nền hồng phấn và chữ hồng đậm cho các nút mặc định trên website, nút chính và nút xác nhận nguy hiểm trong admin. Giữ lớp bóng kính và các tùy chỉnh màu đã lưu.
- Kiểm tra: npm run check đạt và 45 bài Playwright đạt ở 390 px và 1440 px (một bài chỉ chạy mobile). Cặp màu chữ/nền đậm nhất của bảng màu mới có độ tương phản 6,85:1 trên website và 4,96:1 trong admin.
- Database: giữ nguyên dữ liệu, schema và rules.

## 18/11/2026 — Đồng bộ nút hồng trên website

- Dùng chung bảng màu nút hồng cho Hero, thẻ sản phẩm, đặt hàng, giỏ hàng, chat, đăng ký và tra cứu đơn trên desktop và mobile. Giữ lớp bóng kính và các màu tùy chỉnh trong Visual Builder.
- Ổn định kiểm tra Playwright cho nút chat bằng cách giữ hiệu ứng nhấn ở thời điểm kích hoạt, trước khi chờ hộp thoại đóng.
- Kiểm tra: npm run check đạt (241 bài test, lint, build và giới hạn bundle) và 16 bài Playwright checkout/chat ở 390 px đạt.
- Database: giữ nguyên dữ liệu, schema và rules.

## 18/11/2026 — Đổi nút đỏ sang hồng đồng bộ với kính lỏng

- Nút thao tác nguy hiểm và nút xác nhận admin dùng màu hồng của theme, hồng nhạt khi rê chuột trên nút viền và hồng đậm cho nút nền. Thông báo lỗi giữ biến riêng.
- Kiểm tra: 4 bài Playwright xác nhận admin tại 390px đạt.
- Database: giữ nguyên dữ liệu, schema và rules.

## 18/11/2026 — Bỏ khung thông tin cạnh nút mua

- Bỏ khung thanh toán, giao hàng, ước tính phí theo tỉnh và đổi trả cạnh nút mua trên trang chi tiết. Xóa component, CSS và hai trường chỉnh riêng của khung trong Visual Builder.
- Khách vẫn xem phí ở form đặt hàng và chính sách ở phần Cam kết.
- Kiểm tra: npm run check đạt và 8 bài Playwright checkout/builder tại 390px đạt.
- Database: giữ nguyên dữ liệu, schema và rules.

## 18/11/2026 — Đưa thanh Mua ngay lên trên nội dung chi tiết

- Thanh mua kính lỏng trên mobile được render trực tiếp dưới body, tránh bị ngữ cảnh xếp lớp nội dung và tab thông tin che khi cuộn. Desktop và preview giữ thanh mua trong khung sản phẩm.
- Giữ thiết kế, kiểu chữ, số lượng và hành vi mở checkout từ bản mới trên main.
- Kiểm tra: 241 test Node, lint/build đạt. Chromium Android và WebKit iOS giả lập kiểm tra nút nhận thao tác khi cuộn qua tab và mở checkout đúng số lượng. WebKit desktop kiểm tra thanh mua vẫn trong khung sản phẩm.
- Database: không đổi dữ liệu, schema hoặc rules.

## 18/11/2026 — Bỏ nút lên đầu, đồng bộ kính lỏng khối Mua ngay, tự lưu ảnh đơn khi qua Zalo và thiết kế lại form đặt hàng

- **Lý do**: Theo yêu cầu chủ website cần bỏ nút đẩy lên đầu trang (`BackToTop`), bỏ khung tạm tính và nút đặt hàng ngay rời rạc ở trang chi tiết sản phẩm, chuyển khối Mua ngay sang hiệu ứng kính lỏng trong suốt nhìn xuyên nền đằng sau và đồng bộ với thanh điều hướng dưới (`MobileShopNav`), thêm hiệu ứng phản hồi khi nhấn Mua ngay, tự động tải ảnh đơn hàng khi nhấn xác nhận qua Zalo để Zalo gợi ý gửi ảnh ngay, đồng thời thiết kế lại form nhận hàng gọn rõ và hợp lý hơn.
- **Thay đổi chính**:
  - **Bỏ nút lên đầu trang (`BackToTop`)**: Loại bỏ `<BackToTop />` khỏi `src/App.jsx`, cập nhật vị trí neo nút chat trong `src/components/ChatButton.jsx` để căn trực tiếp theo mép dưới màn hình, thanh điều hướng mobile (`.mobile-shop-nav`) và khối Mua ngay (`.product-mobile-buy`), đồng thời dọn các mục cấu hình nút lên đầu không còn dùng trong `src/admin/builder/SurfaceSettings.jsx`.
  - **Khối Mua ngay kính lỏng & bỏ Tạm tính / Đặt hàng ngay**: Bỏ `<PurchaseSubtotal />` và nút `Đặt hàng ngay` cũ trong `src/components/ProductDetail.jsx`, nâng cấp `.product-mobile-buy` thành thanh Mua ngay kính lỏng dùng chung biến chất liệu với `MobileShopNav` (`backdrop-filter: blur(...) saturate(165%)`, nền pha trong suốt `color-mix`, lớp khúc xạ `.product-mobile-buy-lens` có viền ánh sắc conic-gradient) để nhìn rõ nội dung phía sau và đồng bộ kích thước/bo góc với thanh dưới trên mobile. Thêm hiệu ứng nhún và vòng sáng lan tỏa khi nhấn nút **Mua ngay**.
  - **Tùy chỉnh trong Admin**: Cập nhật `src/admin/builder/PurchaseOptionsSettings.jsx` và `src/admin/builder/ProductDetailPanels.jsx` cho phép chỉnh chữ nút Mua ngay, độ đục kính (`quickBuyOpacity`), độ mờ nền (`quickBuyBlur`), bo góc, màu nền/viền kính và kiểu chữ hiển thị giá ngay trên Visual Builder.
  - **Tự động lưu ảnh đơn hàng khi ấn Xác nhận qua Zalo**: Cập nhật `src/components/OrderReceiptActions.jsx` tự động gọi `downloadOrderReceipt(order)` ngay khi khách nhấn nút **Xác nhận qua Zalo**, đồng thời hiển thị trạng thái báo đã lưu ảnh để khách chọn ảnh gửi ngay khi chuyển sang Zalo.
  - **Thiết kế lại form nhận hàng & màn hình xác nhận đơn**: Thiết kế lại `src/components/OrderFormFields.jsx`, `src/components/OrderForm.jsx` và `src/styles/checkout.css` theo bố cục thẻ nhóm trực quan trên một màn hình (`.checkout-product-card` có huy hiệu giá trực tiếp kèm chọn dung tích/số lượng, các thẻ `.checkout-card` cho Thông tin người nhận, Địa chỉ giao hàng, Thanh toán, khung tổng kết 2 dòng Phí giao hàng + Tổng thanh toán không lặp lại dòng Tạm tính, và thanh nút gửi dính đáy phủ kính mờ).
- **File / khu vực liên quan**: `src/App.jsx`, `src/components/ChatButton.jsx`, `src/admin/builder/SurfaceSettings.jsx`, `src/components/ProductDetail.jsx`, `src/styles/product-detail.css`, `src/styles/product-detail-mobile.css`, `src/admin/builder/PurchaseOptionsSettings.jsx`, `src/admin/builder/ProductDetailPanels.jsx`, `src/components/OrderReceiptActions.jsx`, `src/components/OrderFormFields.jsx`, `src/components/OrderForm.jsx`, `src/styles/checkout.css`, `qa/editor-checkout.spec.js`, `qa/shopping.spec.js`, `qa/order-receipt.spec.js`, `qa/chat-liquid.spec.js`, `qa/navbar-cart.spec.js`, `qa/mobile-catalog.spec.js`.
- **Kiểm tra đã chạy**:
  - `npm run check` đạt toàn bộ: **241/241** test Node pass, `eslint .` 0 lỗi, `vite build` thành công và vượt kiểm tra giới hạn bundle (`425.2 KB` / `138.1 KB` gzip).
  - Playwright UI (`npx playwright test qa/order-receipt.spec.js qa/shopping.spec.js qa/editor-checkout.spec.js qa/chat-liquid.spec.js qa/navbar-cart.spec.js qa/mobile-catalog.spec.js qa/product-detail-mobile.spec.js`): **79/79** kịch bản active pass trên cả 4 viewport (`320px`, `390px`, `768px`, `1440px`).
- **Ảnh hưởng database**: Không thay đổi schema, rules hay dữ liệu đơn hàng; các trường giao diện mới của khối Mua ngay kính lỏng (`quickBuyOpacity`, `quickBuyBlur`, `mobileBuyLabel`) nằm trong cấu hình `productDetailStyles.purchaseOptions` với giá trị mặc định tương thích ngược.

## 18/11/2026 — Sửa lớp giao diện mobile, tạm tính thanh mua và hiệu ứng đóng chat

- Thanh Mua ngay hiện tạm tính bằng giá dung tích đang chọn nhân số lượng, kèm số sản phẩm. Form nhận đúng lựa chọn đang hiển thị và vẫn giữ quy trình tính phí giao hàng.
- Nút Lên đầu trang nằm trên thanh mua, có tính chiều cao thực của thanh và navbar khi hiện. Bước địa chỉ trên mobile cho tóm tắt cuộn cùng form, danh sách tỉnh/phường mở trong luồng để tránh che ô nhập. Focus tiêu đề đặt ngay sau khi chuyển bước để tránh đóng picker do focus đến trễ.
- Hộp chọn kênh và chat AI thu về nút mở khi đóng. Nếu đóng trong lúc đang mở, hiệu ứng bắt đầu từ khung hiện tại. Trả focus về nút mở sau khi chạy và đóng ngay khi đã tắt animation hoặc bật giảm chuyển động.
- Database: không đổi dữ liệu, schema hoặc rules.
- Kiểm tra: 241 test Node, lint, build và giới hạn bundle đạt. 8 bài Playwright đạt. Kiểm tra tạm tính 3 sản phẩm, vị trí nút lên đầu trang, thao tác chọn địa chỉ và đóng chat trên Chromium Android/WebKit iOS giả lập.

## 18/11/2026 — Đồng bộ nút mua mobile, chừa chỗ cho chat và tải ảnh theo mức zoom

- Nút mua dính đáy và nút chính dùng chung kiểu chữ và nền từ Visual Builder. Cả hai chỉ xuất hiện trên trang thật khi website có phương thức thanh toán đang bật. Trạng thái hết hàng khóa cả hai.
- Đo chiều cao thanh mua và chừa khoảng trống cho chat dựa trên khung thực tế. Tính cả phần dành cho thanh điều hướng mobile khi Safari hiện thanh trở lại.
- Lightbox dùng biến thể Cloudinary 1600px lúc mở, nâng lên 2400px khi zoom từ 2× để giảm lượt tải ảnh lớn.
- Khóa bộ đếm tồn kho dùng HMAC với CHAT_RATE_LIMIT_SALT hoặc bí mật Firebase máy chủ. Thiếu cả hai trả 503 trước khi đọc kho. Giữ ngân sách 600/phút cho IP dùng chung và kiểm tra tồn ở bước đặt đơn.
- Vercel/Firestore: tài liệu ghi thao tác cấu hình biến và TTL expiresAt. Workspace không có phiên quản trị để cập nhật production. Không đổi schema, rules hoặc dữ liệu đơn/kho.
- Kiểm tra: 241 test Node, lint, build và bundle đạt. 6 bài trên Chromium Android/WebKit iOS giả lập đạt, gồm đo khoảng hở chat, so sánh style và ẩn nút khi tắt đặt đơn. Chạy thêm 2 bài xác nhận ảnh 1600/2400px đạt. Chưa thử điện thoại vật lý.

## 18/11/2026 — Gom lịch sử chỉnh sửa, giảm lượt đọc mail và thêm nút Mua ngay trên mobile

- Visual Builder gộp lần chỉnh liên tiếp trên cùng đường dẫn trường chữ trong khoảng 500ms. Đổi trường, chờ lâu hơn, hoàn tác, làm lại hoặc reset sẽ bắt đầu nhóm mới. Giữ tối đa 40 bước.
- Tổng quan và bộ lọc Mail lỗi dùng API tóm tắt bounce cho 20 đơn gần nhất, tối đa một kết quả đã đánh dấu bounced mỗi đơn và không tải nội dung thư. Lịch sử mail tải tối đa 50 lượt gửi mới nhất mỗi đơn. UI nói rõ chưa tự quét Outlook và bounce chỉ hiện sau khi kiểm tra.
- API tồn kho dùng ngân sách theo IP qua Firestore và HTTP 429 với Retry-After. Tối đa 600 đơn vị mỗi phút, mỗi truy vấn tính 1 cộng 2 cho từng ID duy nhất. Đổi tổ hợp hoặc thứ tự ID không đổi ngân sách. Tái dùng cách nhận diện IP của chat/tra cứu và gom ngưỡng Còn ít vào LOW_STOCK_THRESHOLD.
- Checkout báo rõ khi Enter ở bước địa chỉ mà chưa chọn đủ tỉnh/phường, giữ cách chọn bằng Enter của combobox. Các nhãn bước có mặc định cho cấu hình cũ hoặc nhãn trống.
- Lightbox tải biến thể nét hơn tối đa 2400px từ Cloudinary, hỗ trợ kéo chuột và focus bàn phím. Chi tiết có thanh Mua ngay trên mobile, canh trên navbar khi navbar hiện, ẩn khi mở dialog/chat và khóa khi hết hàng. Chạy lại riêng bài lightbox có kéo chuột và focus bàn phím, kết quả đạt. Admin chỉnh được tên nút.
- Database: không đổi schema/rules và không cập nhật dữ liệu đơn hoặc kho. Hạn mức ghi bộ đếm và mốc hết hạn vào collection chatRateLimits hiện có dưới khóa riêng của tồn kho. Chưa bật tích hợp Graph hoặc quét Outlook tự động.
- Kiểm tra: 240 test Node, lint, build và bundle đạt. Playwright 390px đạt 7 bài admin và 10 bài checkout/tra cứu/builder, gồm gom thao tác nhập, Enter, mở checkout từ thanh mua và khóa khi hết hàng. Chạy lại riêng bài lightbox có kéo chuột và focus bàn phím, kết quả đạt.

## 18/11/2026 — Cải thiện mua hàng trên di động và các việc cần xử lý trong admin

- Danh sách, chi tiết và giỏ dùng trạng thái tồn kho từ API chỉ đọc theo lô. Chỉ trả trạng thái cho sản phẩm đang bán, không trả số tồn hoặc dữ liệu nội bộ. Hết hàng khi kho kiểm đếm bằng 0, Còn ít từ 1 đến 5, chưa kiểm đếm không gắn nhãn. Máy chủ vẫn kiểm tra hàng đang giữ khi đặt đơn. API cache ngắn để giảm lượt đọc.
- Chi tiết có đường dẫn trang, ảnh lớn với điều khiển phóng, chụm ngón và kéo ảnh; giữ truy vấn bộ lọc và vị trí cuộn khi quay lại danh sách. Khối cạnh nút mua hiển thị phương thức thanh toán, thông tin giao và đổi trả cấu hình trong admin, ước tính phí theo tỉnh khi bật bảng phí.
- Checkout chia 3 bước, giữ lại ô đã nhập khi đi tới/lùi hoặc gửi lỗi, tóm tắt dính dưới. Đã nhận đơn ưu tiên mã và tóm tắt, nút Zalo nổi bật và thông tin người nhận có thể thu gọn. Tra cứu giữ tiến trình cũ và thêm câu hướng dẫn bước tiếp theo theo trạng thái, có thể chỉnh trong admin.
- Hoa rơi mặc định 0 cánh trên mobile, vẫn áp dụng số lượng đã cài. Tắt hiệu ứng con trỏ dưới 768px và tắt cả hai hiệu ứng khi trình duyệt báo tiết kiệm dữ liệu. Thu khoảng đệm Hero trên điện thoại để đưa CTA vào màn hình đầu với nội dung mẫu.
- Tổng quan có Cần xử lý hôm nay dựa trên trang đầu đơn, lịch sử email và tồn kho, có liên kết mở đơn/kiểm kho. Danh sách thêm lọc mail lỗi hoặc chưa gửi, Gọi/Sao chép số, tiêu đề dính trên desktop và chi tiết toàn màn hình với hành động dính dưới trên mobile.
- Visual Builder giữ lựa chọn thiết bị, thêm hoàn tác/làm lại bản nháp tối đa 40 thao tác và khôi phục những giá trị có mặc định theo mục sau xác nhận. Dùng nhãn Cơ bản/Nâng cao trong bộ chỉnh. Lịch sử hoàn tác được xóa sau khi lưu thành công.
- Kiểm tra: 238 test Node, lint, build và bundle đạt. 23 test UI tại 390px đạt, kiểm tra thêm khôi phục vị trí cuộn, undo/redo và CTA Hero đạt. 10 test checkout/tra cứu/lưu ảnh trên Chromium Android và WebKit iOS giả lập đạt. Chưa kiểm tra chụm ảnh trên điện thoại vật lý.
- Database: giữ nguyên schema, rules và dữ liệu production. API tồn kho chỉ đọc. Các kiểm thử dùng dữ liệu giả.

## 18/11/2026 — Đồng bộ nút nguy hiểm và cảnh báo thiếu ConfirmProvider

- Màu chữ và màu hover nút nguy hiểm lấy từ biến màu admin. Xác nhận Hoàn kho dùng nút đỏ và đặt focus vào Hủy.
- Khi gọi useConfirm ngoài provider, yêu cầu được hủy an toàn và console ghi cảnh báo trong môi trường phát triển.
- Kiểm tra: cả 4 bài trong qa/admin-confirm.spec.js đạt qua npm run test:ui tại 390px, gồm kiểm tra cảnh báo ngoài provider và cập nhật trạng thái mail.
- Database: giữ nguyên schema, rules và dữ liệu production.

## 18/11/2026 — Nhãn xác nhận theo thao tác và kiểm tra cập nhật mail trong admin

- Hộp xác nhận nhận tiêu đề, nhãn nút và mức nguy hiểm. Các bước xóa, bỏ bản nháp và gửi lại thư có nút đỏ, mở với focus ở Hủy. Ngoài provider, useConfirm trả về yêu cầu đã hủy.
- Playwright xác minh MailWriter tải lại đúng đơn sau phản hồi recoverOnly có trạng thái unchanged. Mô phỏng đơn chuyển từ Kẹt sang Đã nhận, kiểm tra thông báo và nhãn mới. Xác minh nút admin 44px, aria-current cho mục đang mở và viền focus ô chat.
- Kiểu chữ nút gợi ý chat dùng biến CSS, giữ cấu hình riêng trên mobile và giảm số khai báo !important trong chat-button.css từ 215 xuống 202.
- Kiểm tra: npm run check đạt với 237 test Node, lint, build và giới hạn bundle. 11 test UI tại 390px đạt và 8 test trên Chromium Android/WebKit iOS đạt.
- Database: giữ nguyên schema, rules và dữ liệu production. Các test dùng dữ liệu giả.

## 18/11/2026 — Focus rõ hơn, xác nhận admin dùng chung và phản hồi khi mail bị kẹt

- Chat trên màn hình đến 600px giữ ô nhập từ 16px kể cả khi cấu hình đặt nhỏ hơn, còn cỡ lớn hơn vẫn được áp dụng. Viền focus bàn phím rộng 2px. Chuyển kiểu chữ ô nhập và placeholder sang biến CSS có giá trị dự phòng, giảm 21 khai báo `!important` trong CSS chat.
- Nâng các nhãn và ghi chú nhỏ trong chat, admin, Hero và chi tiết sản phẩm lên 12px. Nút hành động admin có chiều cao tối thiểu 44px. Xác minh menu đã đánh dấu mục hiện tại bằng `aria-current="page"`. Thời gian chờ font Hero trước khi hiện chữ dự phòng giảm còn 1 giây.
- Thay cả 12 lời gọi `window.confirm` trong admin bằng hộp thoại dùng chung dựa trên ModalDialog. Hỗ trợ bàn phím, hủy bằng Escape và trả focus về nút đã mở.
- MailWriter hiển thị thao tác cập nhật trạng thái cho đơn gửi bị kẹt. Lượt này báo rõ khi đã chuyển sang Chưa rõ kết quả và chưa gửi email. Máy chủ chặn gửi ở lượt cập nhật dù trạng thái đơn đã đổi ở phiên khác.
- Database: giữ nguyên schema và rules. Luồng cập nhật mail dùng trường hiện có. Kiểm thử dùng dữ liệu giả, không gửi email thật.
- Kiểm tra: 237 test Node, lint, build và giới hạn bundle đạt. 9 test UI admin và focus ở 390px đạt, thêm 4 test trên Chromium Android và WebKit iOS đạt.

## 18/11/2026 — Siết ngưỡng retry mail đơn hàng và hiển thị đơn kẹt quá 5 phút trong admin

- **Lý do:** Đơn có `confirmationMail.state === "sending"` thiếu `updatedAt` có thể kẹt vĩnh viễn; ngưỡng retry 16 giây sát giới hạn 60 giây của Vercel Function; admin chưa có nhãn riêng cho trạng thái `sending` bị kẹt.
- **Xử lý mail máy chủ (`server/order-mail.js`, `docs/EMAIL-SETUP.md`, `tests/order-mail.test.js`):** Coi bản ghi `sending` thiếu `updatedAt` hoặc quá 5 phút là quá hạn và chuyển sang `unknown` (không tự gửi lại); làm rõ dấu ngoặc điều kiện chặn gửi lại khi chưa xác nhận; giảm ngưỡng retry lỗi kết nối SMTP từ 16 giây xuống 10 giây và chờ 750ms trước lượt thử lại; thêm bài test đơn `sending` không có timestamp.
- **Hiển thị trong admin (`src/lib/mail-state.js`, `src/admin/order-api.js`, `src/admin/OrdersAdmin.jsx`, `src/admin/MailWriter.jsx`, `src/admin/OrderMailHistory.jsx`):** Thêm `effectiveMailState` nhận diện trạng thái `stuck` (`Kẹt quá 5 phút, cần kiểm tra Outlook rồi gửi lại`), hiển thị trong bảng đơn hàng, chi tiết email đơn, bộ lọc/lịch sử email đơn và màn hình gửi thư, đồng thời mở khóa nút gửi lại trong `MailWriter` khi đơn bị kẹt.
- **Kiểm tra:** `npm run check` đạt: 236/236 bài test Node đạt, `eslint` 0 lỗi, `vite build` và `check-bundles` đạt (JS đầu trang + static imports gzip 137.262 byte, giới hạn 330.000 byte).
- **Database:** Không thay đổi schema, rules hoặc dữ liệu production; đơn `sending` thiếu timestamp hoặc quá 5 phút chỉ chuyển sang `unknown` khi có yêu cầu gửi mới.

## 18/11/2026 — Đồng bộ điều khiển admin, gộp CSS trường nhập và tách các file giao diện dài

- **Lý do:** Nhiều màn hình cài đặt và Visual Builder dùng riêng ô chọn màu, ô số, bộ chỉnh chữ và hai hệ class trường nhập (`admin-field`/`builder-field`), kèm nhiều file JSX viết dồn trên một dòng và file lớn khó sửa.
- **Bộ điều khiển dùng chung (`src/admin/controls/`):** Gom `ColorField` (bảng màu + ô nhập mã + nút trả về mặc định `↺`), `NumberField`, `ChoiceField` vào `src/admin/controls/fields.jsx` và `src/admin/controls/index.js`. Tái xuất từ `src/admin/builder/ui.jsx` và `src/admin/ProductSloganDesign.jsx` để giữ nguyên API/cấu hình, thay thế các ô `type="color"` và `type="number"` viết rời ở `ChatChannelSettings.jsx`, `OrderTrackingSettings.jsx`, `CollectionPanels.jsx`, `NavbarPanels.jsx`, `ProductContactSettings.jsx`, `ProductDetailPanels.jsx`, `PurchaseOptionsSettings.jsx`, `TickerPanels.jsx`.
- **Giao diện và CSS (`src/styles/admin-theme.css`, `src/styles/admin.css`, `src/admin/builder/VisualBuilder.css`):** Bổ sung biến màu/trạng thái trong `admin-theme.css`, gộp quy tắc hiển thị của `.admin-field` và `.builder-field` dùng chung biến theme, bỏ CSS trùng lặp giữa hai file và chuyển màu biểu đồ trong `AnalyticsDashboard.jsx` sang biến theme.
- **Tổ chức panel và tách file (`src/admin/builder/`):** Tách `StylePanels.jsx` theo bảng tra panel mục (`SECTION_SETTINGS_PANELS`) thay cho chuỗi điều kiện lồng nhau; tách `ProductDetailPanels.jsx` thành `ProductImagePanels.jsx` và `ProductRelatedPanels.jsx`, bỏ các inline style rời; tách bộ chọn dữ liệu và hàm cập nhật bản nháp khỏi `VisualBuilder.jsx` sang `builder-updaters.js`; định dạng lại các file JSX một dòng (`AnalyticsDashboard.jsx`, `ChatChannelSettings.jsx`, `OrderTrackingSettings.jsx`, `ProductSloganDesign.jsx`, `NavbarPanels.jsx`, `ProductContactSettings.jsx`, `PurchaseOptionsSettings.jsx`) để dễ đọc và chỉnh sửa.
- **Kiểm tra:** `npm run check` đạt: 235 bài test Node đạt, `eslint` 0 lỗi, `vite build` và `check-bundles` đạt (JS đầu trang + static imports gzip 137.263 byte, giới hạn 330.000 byte). Chạy 8 bộ Playwright admin/builder/editor (`admin-appearance`, `admin-consistency`, `admin-navigation`, `builder-spacing`, `builder-stability`, `editor-checkout`, `editor-simplification`, `visual-builder-focus`) trên các khổ 320/390/768/1440px: 101 bài đạt, 3 bài bỏ qua theo cấu hình viewport. Đây là kiểm thử trình duyệt giả lập với dữ liệu mẫu, không phải thiết bị thật.
- **Database:** Không thay đổi schema, khóa cấu hình, API, rules hay dữ liệu production; mọi bản nháp và leaf patch khi lưu giữ nguyên định dạng cũ.

## 17/11/2026 — Thiết kế khung xác nhận nhanh bằng icon

- Khung hành động sau đặt đơn chia thành hàng xác nhận nhanh qua icon Facebook/Zalo và hàng chữ Lưu ảnh đơn với nút icon tải xuống. Nút có vùng chạm 44px, tên truy cập/tooltip, trạng thái bận và focus bàn phím; giữ chức năng tải PNG và link liên hệ đã kiểm tra.
- Admin giữ nhãn nút, thêm màu nút tải/nền khung; preview dùng cùng component. Không thay đổi database, API hay dữ liệu production.
- Kiểm tra: 235 test Node, lint/build/bundle đạt; 2 test tải PNG/link/icon/không tràn ngang trên Chromium Android và WebKit iOS đạt. Chưa thử trên điện thoại vật lý.

## 17/11/2026 — Đơn thành công gọn hơn, liên hệ xác nhận và lưu ảnh đơn

- Thu nhỏ chữ/khoảng cách phần thông tin đơn sau đặt hàng. Thêm nút xác nhận qua Zalo/Facebook từ cấu hình liên hệ hiện có; link không hợp lệ hoặc chưa cấu hình không được hiển thị, không tự gửi tin nhắn.
- Nút Lưu ảnh đơn hàng tạo PNG ngay trong trình duyệt, gồm mã đơn, sản phẩm/dung tích/số lượng, người nhận/điện thoại/địa chỉ, phương thức thanh toán và các số tiền. Tiền chưa xác định ghi Xác nhận sau; ảnh ghi rõ đang chờ xác nhận, chưa xác nhận thanh toán. Không gửi dữ liệu ảnh tới dịch vụ ngoài, không thêm thư viện chụp DOM. Có trạng thái tạo ảnh/lỗi và hướng dẫn nơi tải về trên iPhone.
- Admin: Form đặt hàng → Sau khi đặt hàng thành công có chỉnh nhãn hướng dẫn/nút, cỡ chữ thông tin 12–16px và preview nút dùng chung component. Liên hệ lấy Zalo trong contactActions/số footer và Facebook cửa hàng/footer.
- Database: không đổi API, schema, rules hoặc dữ liệu production; các tùy chỉnh dùng cấu hình purchaseOptions hiện có khi admin chủ động lưu.
- Kiểm tra: 235 test Node, lint/build/bundle đạt; 5 test UI tại 390px đạt (checkout/editor và tải PNG), thêm 2 test tải PNG trên WebKit iOS/Chromium Android đạt. Kiểm tra chữ ký file PNG, tên file, ảnh dài đủ chứa địa chỉ nhiều dòng và link liên hệ. Chưa thử tải trên iPhone vật lý.

## 17/11/2026 — Retry kết nối mail và phục hồi lượt gửi bị gián đoạn

- Email đơn hàng thử lại tối đa một lần khi transport xác nhận lỗi kết nối trước khi gửi; chỉ retry nếu lượt đầu không quá 16 giây, dành thời gian ghi kết quả trong giới hạn function. Không retry lỗi xác thực, từ chối SMTP hay kết quả không rõ.
- Khi có yêu cầu gửi tiếp, sending quá 5 phút có timestamp hợp lệ được chuyển sang unknown ở đơn và sự kiện cũ, không gửi lại trong lượt phục hồi. Admin cần kiểm tra Microsoft và xác nhận gửi lại bằng yêu cầu mới. Không có cron quét nền; bản ghi cũ không timestamp vẫn bị chặn để tránh gửi trùng.
- MailWriter cảnh báo nguy cơ gửi trùng khi kết quả cũ chưa rõ. Kết quả lượt cũ không ghi đè trạng thái lượt mới.
- Database: dùng trường/trạng thái hiện có, không migration, không sửa rules/config production; chỉ cập nhật trạng thái gửi qua luồng xử lý đơn được yêu cầu. Không gửi mail thật trong kiểm thử. Cấu hình Exchange/quota cần kiểm tra riêng trên Microsoft.
- Kiểm tra: 235 test Node đạt, gồm retry thành công/giới hạn lượt, không retry kết quả mơ hồ, chặn sending còn hạn và phục hồi sending hết hạn; lint/build/bundle đạt. Test dùng DB trong bộ nhớ và mail giả, không gửi mail hoặc sửa dữ liệu production. Chưa chạy UI trình duyệt cho thay đổi MailWriter.

## 17/11/2026 — Dọn code thanh bên và ổn định khoảng đệm thanh dưới

- Xóa state, effect, JSX, hook kéo và CSS của thanh bên đã bỏ; bỏ tùy chọn preview Safari không còn tác dụng cùng các ngoại lệ nhấn/đóng giỏ dành riêng cho nút bên.
- Dùng chung nhận diện Safari giữa hook hướng cuộn và component; thống nhất loại trừ trình duyệt iOS khác và standalone.
- Giữ khoảng đệm cuối trang khi thanh dưới tạm ẩn, tránh đổi chiều cao nội dung theo hướng cuộn. Giữ nguyên các điều khiển màu/chữ/icon trong admin.
- Database: không đổi dữ liệu, schema, rules hoặc tự lưu cấu hình production; giữ các trường cấu hình cũ để không ảnh hưởng dữ liệu.
- Kiểm tra: 232 test Node, lint/build/bundle đạt (gzip 137.261 byte); 8 test UI thanh dưới và giỏ hàng tại 390px đạt. Bổ sung kiểm tra chiều cao tài liệu không đổi khi Safari ẩn thanh; cập nhật kỳ vọng khoảng đệm luôn được giữ. Chưa thử trên iPhone vật lý.

## 17/11/2026 — Bỏ thanh bên Safari, hiện thanh dưới theo hướng cuộn

- Theo yêu cầu mới, ngừng dùng menu bên trên trang thật và preview, kể cả cấu hình cũ đã chọn kiểu bên; bỏ bộ chỉnh thanh bên trong admin.
- Safari hiện thanh dưới khi cuộn xuống, ẩn khi cuộn lên/ở đầu trang; không chờ vượt hero và không phụ thuộc ước lượng chiều cao toolbar. Giữ bảo vệ bàn phím/zoom và thiết lập màu/chữ/icon của thanh dưới.
- Database: không thay đổi dữ liệu, schema, rules hoặc tự ghi cấu hình production.
- Kiểm tra: 232 test code đạt; lint không có lỗi (còn cảnh báo ref cleanup ở hook kéo cũ), build và giới hạn bundle đạt. 6 test UI thanh dưới tại 390px đạt, gồm hướng cuộn Safari và bàn phím/zoom. Bỏ hai spec menu bên đã ngừng dùng, cập nhật kỳ vọng Safari theo yêu cầu mới. Chưa thử iPhone vật lý.

## 17/11/2026 — Nút tròn nép cạnh Safari, menu gọn và tránh giỏ hàng

- **Yêu cầu:** Nút tròn kiểu nút trợ năng, nép cạnh khi thu gọn, kéo lên/xuống được; menu dọc nhỏ và tự thu khi bấm Giỏ hàng. Khi mở giỏ, nút chuyển xuống dưới khung để không bị che.
- **Giao diện và hành vi:** Menu rộng tối đa 148px, hàng có vùng chạm tối thiểu 44px. Tách mặt nút tròn khỏi vùng chạm; kéo dùng pointer capture và requestAnimationFrame, giới hạn trong viewport, chặn click sau kéo. Giỏ mở sẽ tự thu menu, dành khoảng trống phía dưới cho nút; nút chuyển thành Đóng giỏ hàng. Bỏ qua nút này trong xử lý bấm ngoài của giỏ để tránh đóng rồi bật lại. Android giữ thanh dưới hiện có. Tôn trọng giảm chuyển động và trạng thái bàn phím/zoom.
- **Admin:** Có bật/tắt nép cạnh và kéo nút, nhãn đóng giỏ, giữ chỉnh kích thước/vị trí/tốc độ/màu có sẵn. Preview dùng chung component, đồng bộ chiều rộng menu 148px. Gộp rule kích thước menu để tránh ghi đè CSS trùng.
- **Kiểm tra:** 232 bài Node đạt, lint/build/bundle đạt (gzip JS đầu trang 138.573 byte, dưới 330.000). Bộ 10 bài UI tại 390px đã đạt trước bước gộp CSS; Lượt cuối trên Chromium Android, WebKit iOS và WebKit desktop: 28 bài đạt, 8 bài bỏ qua đúng viewport; kiểm tra thêm giỏ đầy/menu ở 320px đạt. Có ảnh chụp nút thu gọn, menu và giỏ đầy với dữ liệu mẫu. Chưa thử trên iPhone vật lý.
- **Database:** Không sửa API, schema, rules hoặc dữ liệu/config production. Cấu hình mới chỉ lưu khi admin chủ động lưu; vị trí kéo giữ trong phiên trang, không tự ghi database. Test dùng fixture/dữ liệu mẫu, không tạo đơn thật.

# Nhật ký thay đổi ORORA

Ghi mọi lần sửa vào file này, mục mới nhất ở trên. Ngày ghi theo giờ Việt Nam; giữ lại lịch sử cũ. Mỗi mục nêu lý do, thay đổi, file liên quan, kiểm tra và ảnh hưởng đến database. Không ghi mật khẩu, token, khóa API hoặc dữ liệu khách hàng.

## 17/11/2026 — Giọt nước Safari bung menu dọc

- **Yêu cầu:** Đính chính hướng bung: danh sách phải dọc, thay cho bản ngang vừa làm.
- **Giao diện:** Safari droplet dùng một cột, mỗi mục một hàng có icon cạnh chữ, cuộn dọc native khi dài. Đổi chuyển động bung/thu sang trục dọc và vùng sáng theo từng hàng. Giữ một danh sách/sự kiện giỏ/route, thao tác Escape/bấm ngoài, bàn phím/zoom và các điều khiển admin đang có. Nhãn lựa chọn và hướng dẫn trong admin đổi thành Bung dọc, giữ nguyên giá trị config droplet để không phải lưu lại dữ liệu.
- **Khung:** Danh sách tách khỏi nút neo, giới hạn trong viewport theo safe area/dvh (có vh fallback). Dùng ResizeObserver hiện có đo chiều cao nội dung cả viền, nên tên dài/chữ lớn hoặc vị trí neo thấp không đẩy menu khỏi màn hình; không thêm vòng RAF liên tục. CSS ẩn rõ cả danh sách khi một form khác mở.
- **Kiểm tra:** 232 bài Node, lint/build/bundle đạt (entry/static JS gzip 137.878 byte, dưới giới hạn 330.000). 14 bài UI ở 320/390px đạt; ma trận cuối trên Chromium Android, WebKit iOS và WebKit desktop có 18 bài đạt, 6 bài mobile bỏ qua trên desktop. Bổ sung xác nhận từng hàng cùng tọa độ ngang/tăng tọa độ dọc, và khung không tràn viewport với 7 mục tên dài/chữ lớn/neo thấp; vẫn mở/đóng giỏ, điều hướng tra cứu, keyboard/zoom và lưu preview đúng leaf patch. Đã xem ảnh menu dọc. Đây là giả lập trình duyệt, không phải iPhone thật.
- **Database:** Không đổi API, schema, rules hay dữ liệu/config production. Không migration hoặc tự ghi cấu hình; dùng cấu hình hiện tại và luồng lưu admin cũ. Tests dùng fixture/chặn API.

## 17/11/2026 — Safari iPhone dùng giọt nước cạnh màn hình, bung menu ngang

- **Yêu cầu:** Thử thay thanh dưới trên Safari mobile bằng một giọt nước nhỏ ở cạnh màn hình, bấm bung các mục theo hàng ngang để tránh thanh công cụ Safari.
- **Điều hướng:** Safari iOS ở viewport mobile mặc định dùng giọt nước cạnh phải/giữa chiều cao, mở menu ngang bằng transform/opacity. Dùng đúng một danh sách và các link, số giỏ, sự kiện mở giỏ đang có; không nhân đôi nội dung. Bấm lại/bấm ngoài/Escape để thu gọn, link điều hướng đóng menu; giữ menu khi bấm giỏ để còn nút đóng giỏ. Menu đóng có inert/aria-hidden, nút có aria-expanded/controls và trả focus preventScroll khi Escape. Danh sách dài cuộn ngang native, không dùng cử chỉ liquid-swipe của thanh dưới.
- **Safari và viewport:** Chế độ cạnh không phụ thuộc ẩn/hiện thanh công cụ trình duyệt và không chờ dải chữ; vẫn ẩn khi gõ, bàn phím hoặc zoom, trở lại ở trạng thái thu gọn. Không dành khoảng đệm footer/thanh dưới khi dùng giọt nước. Android, Chrome iOS, Safari desktop và standalone giữ cơ chế cũ; có tùy chọn quay lại thanh dưới trên Safari. Có vị trí theo dvh, fallback vh, safe area cạnh phải và giới hạn vị trí; reduced-motion bỏ chuyển động bung/thu.
- **Admin:** Navbar → Thiết lập mục → Thanh điều hướng dưới — mobile có nhóm Safari iPhone: chọn kiểu, lệch cao/thấp, cỡ giọt 44–64px, thời gian bung 200–600ms, nhãn mở/thu gọn và xem thử kiểu Safari. Màu/kính/icon/font của menu dùng cùng cấu hình mobile hiện có. Preview và trang thật dùng MobileShopNav; lưu leaf patch trong navStyles.mobile, giữ height và trường không sửa.
- **Kiểm tra:** 232 bài Node, lint/build/bundle đạt (entry/static JS gzip 137.788 byte, dưới 330.000). 14 bài mới ở 320/390px và 6 bài hồi quy admin đạt. Lượt trình duyệt cart/tra cứu/giọt nước có 26 bài đạt, 7 bài bỏ qua đúng viewport; kiểm tra lại trên mã cuối có 16 bài giọt nước đạt, 5 bài mobile bỏ qua trên desktop. Bao gồm toolbar hiện vẫn thấy giọt, keyboard/zoom ẩn, route cuộn đầu trang, Escape/focus, bấm ngoài, giỏ đóng một lần, admin preview/cỡ/tốc độ và leaf patch. Đã xem ảnh bung menu WebKit iOS; đây là giả lập trình duyệt, chưa xác nhận trên iPhone thật. Các fixture kiểm tra thanh dưới cũ chọn rõ safariLayout=bar để tiếp tục kiểm tra nhánh này, tách với mặc định giọt nước mới. Test tra cứu chờ hoàn tất frame cuộn của route trước khi mô phỏng cuộn tiếp, tránh bấm trong lúc Safari đang thu thanh dưới.
- **Database:** Không đổi API, schema, rules hoặc dữ liệu/config production. Không tự ghi kiểu mới vào database; mặc định áp dụng ở lớp hiển thị và admin chỉ ghi khi chủ động lưu. UI dùng dữ liệu mẫu/chặn API, không tạo đơn/gửi email hoặc chat thật.

## 17/11/2026 — Chỉnh hoa rơi và icon cạnh nút trong admin

- **Yêu cầu:** Thêm chỉnh số lượng/tốc độ hoa rơi và mở chỉnh các icon cạnh nút đang bị cố định trong code.
- **Hoa rơi:** Petals đọc navStyles.surfaces.petals; giữ mặc định 10 cánh/tốc độ 1 khi chưa cấu hình. Admin có bật/tắt, số lượng desktop 0–40/mobile 0–30, tốc độ 0,25–3 lần, kích thước, độ đậm và bảng màu. Dùng hạt giống cố định, không tạo vị trí ngẫu nhiên khi đổi trường; CSS chọn số lượng theo viewport, tối đa 40 node. Có mẫu rơi trong khung riêng, không chặn thao tác, tự ẩn và dừng animation khi prefers-reduced-motion. Trang chủ chờ tải cấu hình trước khi bật để tránh lóe hoa dù đã tắt.
- **Icon:** Bộ chỉnh chung cho 15 vị trí Hero, Xem/giỏ sản phẩm, giỏ navbar, Tư vấn/Đặt hàng, Facebook/TikTok, menu và Tra cứu. Cho chọn icon/màu/kích thước, ẩn icon cạnh chữ hoặc trả về mặc định/màu chữ nút; nút chỉ có icon không bị để trống. Tách SVG gốc vào dữ liệu dùng chung, giữ logo thương hiệu, aria-label, link và hành vi bấm. Không nhận SVG/HTML tùy ý. Sửa flex/margin ở nút mua, giỏ và tra cứu để thay/ẩn/tăng cỡ icon không làm đổi bố cục chữ hay bóp nhỏ SVG.
- **Admin và preview:** Navbar → Thiết lập mục → Hiệu ứng, cánh hoa và icon nút, gồm Cánh hoa rơi — trang chủ và Icon cạnh nút bấm. Mẫu editor, iframe Builder và trang thật dùng chung component/config; ButtonIconProvider không thêm lớp DOM ngoài main. Lưu theo leaf patch, giữ trường tương lai và cài đặt kính không sửa. Dọn dòng log kiểm tra đang chờ còn sót trong mục trước.
- **Kiểm tra:** 232 bài Node, lint/build/bundle đạt (entry/static JS gzip 137.207 byte, dưới giới hạn 330.000); lint chạy lại sau khi bổ sung ảnh chụp đạt. 26 bài UI hoa/icon/thẻ/checkout/tra cứu ở 390/1440px đạt; chạy thêm 4 bài tại 320px đều đạt. Ma trận 42 bài trên Chromium Android, WebKit iOS và WebKit desktop đạt, gồm giữ hiệu ứng nhấn/mở chat đã sửa trước đó. Kiểm tra số lượng theo viewport, tốc độ và node ổn định, reduced-motion, đổi/ẩn icon giữ nhãn và sự kiện thêm giỏ, cỡ SVG không bị flex bóp nhỏ, logo mặc định, preview iframe và leaf patch không gửi trường không sửa. Đã xem ảnh thật phần điều khiển hoa/icon mobile. Đây là trình duyệt giả lập, không phải kiểm tra điện thoại thật.
- **Database:** Không đổi API, schema, rules hoặc dữ liệu/config production; cấu hình mới chỉ ghi khi admin chủ động lưu. Kiểm thử dùng dữ liệu mẫu, chặn API và không gửi đơn/chat/email hoặc upload thật.

## 17/11/2026 — Phản hồi nhấn toàn bộ nút và hiệu ứng mở form chat

- **Yêu cầu:** Bổ sung hiệu ứng khi nhấn toàn bộ nút website/admin và hiệu ứng bật form chat.
- **Nút:** Bỏ rule scale khi nhấn riêng của kính để bật/tắt có hiệu lực thống nhất. Dùng chung button-press.js và ButtonPressFeedback, lắng nghe click ở document để hỗ trợ cả chuột/chạm/bàn phím, nút thêm giỏ có stopPropagation và nút trong iframe Builder. Nhấn xuống nhẹ rồi trở về; chat nảy rõ hơn. Animate individual scale nên giữ transform hover/kéo giãn đang có; hủy lượt cũ khi nhấn liên tục, không cộng dồn. Bỏ qua nút disabled/inert, giữ chặn click khi kéo nút chat. Tự tắt khi prefers-reduced-motion; không thêm vòng đo/RAF liên tục.
- **Mở chat:** ChatChannelChooser và ChatPanel dùng chung useChatEntrance, khung nhỏ đi từ tâm nút chat tới vị trí hoàn chỉnh bằng một hoạt ảnh transform/opacity 420ms mặc định. Chạy trước khi vẽ, hủy khi đóng/unmount và không phát lại khi cập nhật hội thoại. Dùng tọa độ tương đối theo cạnh khung để giữ điểm xuất phát khi font Safari làm đổi chiều cao; giữ focus preventScroll và cơ chế viewport của panel. Chưa thay đổi hoạt ảnh đóng form chat.
- **Admin:** Navbar → Thiết lập mục → Hiệu ứng nút, kính và khung chat có bật/tắt nhấn nút, thời gian 120–500ms, độ nhún 2–10%, cùng bật/tắt mở form chat và thời gian 200–700ms. Có nút nhấn thử và mở thử form; preview và trang thật dùng chung code/config navStyles.surfaces. Lưu theo leaf patch, giữ blur/các thiết lập không liên quan; không có cấu hình nhấn nút trùng ở trang Chat AI.
- **Kiểm tra:** 230 bài Node, lint/build/bundle đạt trên mã cuối (entry/static JS gzip 135.115 byte, dưới giới hạn 330.000). 24 bài hồi quy admin/checkout và 14 bài hành vi ở 390/1440px đạt. Ma trận cuối có 21 bài đạt trên Chromium Android, WebKit iOS và WebKit desktop (giả lập trình duyệt, không phải điện thoại thật): click/Space/Enter, SVG và stopPropagation, nhấn liên tục không cộng hoạt ảnh, giữ transform kéo/hover, tắt hiệu ứng cả khi kính bật, reduced-motion, nguồn mở form/AI và đóng sớm, preview và lưu đúng leaf patch. Test Safari chờ animation.ready trước khi lấy mẫu frame; lỗi font làm lệch tâm nguồn đã được sửa bằng tọa độ tương đối. Không gọi dịch vụ chat thật.
- **Database:** Không đổi API, schema, rules hoặc dữ liệu/config production. Tùy chọn mới chỉ ghi khi admin chủ động lưu; kiểm thử dùng dữ liệu mẫu và chặn API, không tạo đơn/gửi chat hoặc ghi production.

## 17/11/2026 — Làm gọn admin, thanh lưu mobile và đồng bộ giao diện website

- **Yêu cầu:** Rà các điểm rối của admin/Cửa hàng/Builder, chuẩn hóa CSS và sửa các bất hợp lý ở footer, hero, thẻ sản phẩm mobile, thang chữ và form tra cứu. Tiếp tục bảo toàn dữ liệu đã lưu.
- **Admin:** Thay thêm màu/bo góc phổ biến bằng biến --ad-* trong admin.css, admin-theme.css và VisualBuilder.css; giữ màu theo ngữ nghĩa thành công/lỗi. Bỏ nền hồng toàn hàng của tùy chọn được chọn và khi hover, giữ nhãn đậm. Dùng input native role=switch cho cài đặt bật/tắt; danh sách chọn nhiều sản phẩm/email/phương thức thanh toán vẫn là checkbox. Có focus bàn phím, reduced-motion và forced-colors; CSS không áp vào preview khách hàng.
- **Builder mobile:** Tách nhóm hiện/ẩn với nhóm thiết bị/tỉ lệ; danh sách mục thành chip cuộn ngang. Chuyển đúng thanh Lưu tất cả đang có xuống đáy, kèm trạng thái/chấm chưa lưu, không thêm luồng lưu thứ hai. ResizeObserver đo chiều cao thanh lưu và dành khoảng trống tương ứng, kể cả safe area/thông báo lỗi; không dùng vòng đo liên tục. Tab có nút lưu riêng vẫn giữ luồng lưu riêng. Liên kết label Nội dung của Hero với input/textarea để thao tác truy cập được.
- **Website:** Việt hóa đúng nhãn tiếng Anh mặc định của footer và dòng bản quyền mẫu khi hiển thị, dùng chung helper với admin; giữ nội dung tùy chỉnh và giá trị rỗng. Nút phụ Hero có nền sáng đủ đặc/chữ và viền đậm hơn, kể cả chế độ kính; admin chỉnh nền/viền/bo góc và cảnh báo tương phản ước tính dưới 4,5:1 (không thay thế đo trên ảnh thật).
- **Thẻ và chữ:** Mobile mặc định đặt giá trái cùng hàng với giỏ, nút Xem đủ 44px ở hàng dưới cho thẻ hẹp; desktop giữ bố cục riêng. Thêm chỉnh bố cục/căn giá/cỡ giá mobile trong Thiết lập mục Sản phẩm, preview và trang thật cùng đọc productCardStyles.mobileActions; giữ cỡ/font tùy chỉnh cũ khi chưa ghi đè. Bổ sung thang CSS tiêu đề/phụ đề/chú thích; mặc định các tiêu đề dùng chung thang, thiết lập kiểu chữ đã lưu vẫn có ưu tiên. Số thứ tự và mô tả/nút nhỏ mặc định ít nhất 12px, số thứ tự dùng màu đậm hơn.
- **Tra cứu:** Tách CSS tra cứu khỏi product-detail.css sang order-tracking.css dùng chung cho tìm kiếm/chi tiết/preview. Gộp các lớp ghi đè lặp thành bố cục cơ sở và breakpoint theo chức năng, giữ biến cấu hình, nhãn/trạng thái thanh toán và một lớp nền trong modal. Giữ CSS kính toàn website ở mobile-glass.css.
- **Kiểm tra:** 230 bài Node, lint/build/bundle đạt (entry/static JS gzip 133.998 byte, dưới giới hạn 330.000). 84 bài UI admin/Builder/tra cứu/thẻ/menu và 44 bài hồi quy/thanh lưu/footer/cài đặt mobile/hiệu suất đạt ở 320/390/768/1440px; 4 bài bỏ qua đúng viewport. Đã xem ảnh thực tế thanh lưu, công tắc Cửa hàng, thẻ mobile và footer cuối trang. Kiểm tra chặn API xác nhận lưu một trường Hero không gửi footer đã chuẩn hóa hoặc trường cấu hình không liên quan. Thêm 59 bài đạt trên Chromium Android/WebKit iOS/WebKit desktop, 1 bài mobile bỏ qua trên desktop; đây là giả lập trình duyệt, không phải xác nhận trên điện thoại thật.
- **Database:** Không sửa API, schema, rules, migration hoặc dữ liệu/config production; không tự ghi bản dịch/footer hay thang chữ vào database. Cấu hình hiển thị mới chỉ lưu khi admin chủ động nhấn Lưu. Các bài UI dùng dữ liệu mẫu và chặn request, không gửi email/đơn hoặc upload thật.

## 17/11/2026 — Siết Storage, cập nhật audit an toàn, hoàn thiện Builder và cuộn Tra cứu iOS

- **Yêu cầu:** Xử lý báo cáo Storage/dependencies, hoàn thiện chỉnh khoảng cách 4 cạnh và dọn Builder/repo; giữ tiếp lỗi iOS bấm Tra cứu không lên đầu trang. Không có file orora-builder-polish.patch trong các patch hiện có; triển khai trực tiếp các thay đổi được mô tả trên bản main hiện tại, không chép đè bản cũ.
- **Storage:** storage.rules dùng cùng quyền admin claim hoặc adminUsers/{uid}.enabled như Firestore; chỉ admin tạo/sửa ảnh JPEG/PNG/WebP/GIF/AVIF, không rỗng và tối đa 10 MiB. Delete có điều kiện admin riêng. Public read giữ nguyên. Thêm cấu hình/test emulator demo-orora-security và job CI storage-rules (Java 21); kiểm tra quyền user thường/anonymous, admin claim/document, giới hạn/MIME, metadata HTML, delete và ngăn tự cấp quyền. Chi tiết và lệnh triển khai ở docs/SECURITY-2026-11-17.md.
- **Production:** Chủ website cung cấp project ororavn-e6b49. Đã chuẩn bị firebase.storage.json và npm run deploy:storage chỉ nhắm Storage của project này. Thử triển khai non-interactive dừng do Firebase CLI chưa đăng nhập (Failed to authenticate); chưa publish rules hay thử upload thật. Upload của ImageField dùng Cloudinary, không kiểm chứng Storage rules. Không sửa Firestore rules, schema, API hoặc dữ liệu production.
- **Dependencies:** Chạy npm audit fix không dùng --force, cập nhật lockfile trong giới hạn phiên bản hiện có. Audit runtime từ 15 (4 high/11 moderate) còn 12 (4 high/8 moderate). Các chuỗi @grpc/grpc-js/uuid của Firebase chưa hết cảnh báo; không ép major override hoặc nâng major SDK khi chưa kiểm tra tương thích. Firebase CLI và rules-unit-testing chỉ là devDependencies phục vụ kiểm thử rules.
- **Builder:** Dùng SpacingControls chung cho margin/padding đủ trên/phải/dưới/trái, cho margin âm và trả về Mặc định; giữ giá trị cũ khi tải, đổi phần và lưu leaf patch. About section/card image/kiểu chữ dùng cùng điều khiển; About đọc cả 8 thuộc tính ở trang thật. Sửa các wrapper tên khách/icon/nội dung ô để không làm mất giá trị cạnh ngang khi hiển thị lại. Cột mục rộng hơn, nút switch có Đang hiện/Đang ẩn và vẫn giữ aria-checked. Bỏ Story/Ritual/CountUp không còn dùng, gỡ Orora.zip khỏi HEAD và thêm ignore. Thay các màu/bo góc admin phổ biến bằng --ad-*; giữ cấu hình nội dung đã lưu.
- **iOS Tra cứu:** ScrollToTop dùng scroll instant khi đổi route, quản lý history.scrollRestoration để tránh Safari trả vị trí cũ, kiểm tra lại một frame sau khi mở khóa menu và xử lý bấm lại đúng route Tra cứu bằng location.key. Menu trả focus với preventScroll. Cuộn đến hash vẫn giữ hành vi cũ; không thêm vòng RAF liên tục.
- **Kiểm tra:** 228 bài Node, lint/build/bundle đạt (gzip entry/static JS 133.512 byte dưới 330.000). 5 nhóm kiểm thử rules emulator đạt; lỗi proxy localhost được xử lý chỉ trong môi trường chạy emulator, không nới rules. 39 bài UI đạt, 5 bỏ qua theo viewport; thêm 10 lượt Chromium Android/WebKit iOS/WebKit desktop đạt, 2 lượt desktop bỏ qua bài mobile. Có kiểm tra đủ 8 cạnh, giữ draft/leaf patch/preview, trạng thái switch, Builder vừa khung không tải/đo lặp, cuộn từ thanh dưới và menu mobile, bấm Tra cứu lần hai. Đây là giả lập trình duyệt, không phải xác nhận trên iPhone thật. Không gửi email hoặc thao tác dữ liệu thật trong test.

## 16/11/2026 — Đồng bộ toàn bộ điều khiển admin, tích hợp theme từ ZIP

- **Yêu cầu:** Rà giao diện tất cả mục admin, nhất là ô tick, ô nhập, nút bấm và các nhóm chỉnh; tích hợp orora-admin-theme.patch trong files (1).zip cùng ảnh tham chiếu. Patch được đối chiếu và ghép vào mã hiện tại, giữ lịch sử CHANGELOG đang có; không chép các kết quả kiểm tra của patch thành kết quả đã chạy ở repo này.
- **Theme dùng chung:** Thêm src/styles/admin-theme.css qua admin.css để cả đăng nhập, admin chính và Builder dùng cùng bộ biến --ad-*; các biến --a-* cũ trỏ về bộ này, gồm --a-ink. Áp dụng màu hồng/đỏ trầm, nút bo gọn và nút chính màu đặc, menu/tab chọn nền hồng nhạt, checkbox/radio tùy chỉnh theo patch; giữ HTML input thật để dùng được bàn phím. Có trạng thái focus, disabled, readonly, indeterminate và fallback native khi forced-colors.
- **Sửa CSS và bố cục:** Tách input chữ/select/textarea khỏi checkbox/radio/color/range/file để ô tick không bị kéo rộng hoặc mang padding ô chữ. Đồng bộ viền/bo góc/khoảng cách, nhãn Builder 13px, ô chọn có mũi tên; sửa background shorthand cũ làm mất mũi tên. Ô nhập 16px ở màn hình nhỏ hoặc thiết bị cảm ứng để tránh Safari tự zoom. Chỉnh khoảng cách form sản phẩm, thẻ/bảng/thông báo, nút đóng modal đơn và ba tab chi tiết đơn trên điện thoại; giữ bố cục responsive và luồng lưu/bản nhập.
- **Cách ly và dọn code:** Vùng xem trước giỏ, chọn dung tích, tra cứu, chọn kênh chat, form đặt hàng, FAQ và gợi ý theo nhu cầu có data-admin-preview để theme không đổi điều khiển khách hàng. Builder iframe giữ CSS website riêng. Đăng nhập có label/id và autocomplete đúng trường, không đổi xác thực. Bỏ các bản CSS select/input lặp, CSS chuyển Form cũ và Adminextra.css không còn import. Không thay đổi logic giỏ hàng/hoạt ảnh đã sửa trước đó.
- **Kiểm tra:** 228 bài Node đạt; ESLint, build và bundle đạt trên mã cuối; entry/static JS gzip 133.109 byte dưới giới hạn 330.000. Thêm qa/admin-appearance.spec.js dùng màn hình admin thật với dữ liệu mẫu, đi qua đủ 10 menu, các tab sản phẩm/thiết lập chung/chat/email/cửa hàng, modal đơn, đăng nhập; kiểm tra ô chọn không kéo rộng, bàn phím Space/focus, mũi tên dropdown, giữ draft, preview không bị đổi và không tràn ngang; ảnh chụp dùng testInfo.outputPath. Đã xem ảnh thực tế desktop/mobile. Đợt hồi quy rộng có 117 bài đạt, 3 bài bỏ qua theo kích thước màn hình; 4 assertion cũ đòi nút Lưu gradient được cập nhật theo nút màu đặc. Chạy lại 40 bài admin/checkout ở 320/390/768/1440 px đều đạt, gồm các assertion đã đổi. Thêm 18 lượt Chromium Android/WebKit iOS/desktop đạt; sau bước cách ly preview cuối, 4 lượt so sánh trực tiếp checkout/FAQ với CSS website và 9 lượt trình duyệt cho preview/cửa hàng/thiết lập chung đều đạt. Các cấu hình mobile là giả lập trình duyệt, không phải thiết bị thật.
- **Database:** Không đổi API, schema, rules, cấu hình hoặc dữ liệu production. Các test dùng dữ liệu mẫu và chặn request; không gửi email, tải ảnh thật hoặc ghi vào database thật.

## 16/11/2026 — Giỏ hàng đóng ngay khi đang mở không phình thêm một nhịp

- **Lỗi và tái hiện:** Đóng khi hoạt ảnh mở chưa xong có thể chạy ngược qua đoạn spring vượt kích thước đích, làm khung phình thêm trước khi thu. Test mới tại khoảng 70% thời lượng mở thất bại trên bản trước khi sửa: scale tăng từ khoảng 1,00416 lên 1,00519 khi đang đóng. Các kiểm tra cũ chỉ xác nhận điểm đầu/cuối và một animation nên không bắt được chiều tăng này.
- **Sửa:** ModalDialog chụp transform/opacity đang hiển thị, dùng chính animation hiện tại thu liên tục về nguồn với easing không nảy; thời lượng theo phần đã mở, tối thiểu 100ms. Không reset về khung lớn hay phát lại spring khi đóng; giữ nảy lúc mở và giữ frame cuối ẩn đến khi React gỡ. Nếu đóng trước frame mở đầu thì gỡ ngay. Vẫn bỏ qua sự kiện finish chiều mở đến muộn trên WebKit.
- **Dọn luồng dự phòng:** Sự kiện mở thiếu vị trí nguồn dùng nút giỏ đang hiện (hoặc tâm đáy viewport), cùng một luồng WAAPI; bỏ animation CSS đóng riêng bắt đầu từ scale 1 và timer gỡ dự phòng. Không thay đổi chế độ tắt chuyển động hoặc khả năng giữ thanh dưới khi giỏ mở. Cài đặt bật/tắt và thời lượng trong admin giữ nguyên.
- **Kiểm tra:** npm run check đạt 228 bài Node, lint, build và bundle (gzip 133.110 byte, dưới giới hạn 330.000). 20 bài giỏ hàng/chuyển động/toggle tại 390/1440 px đạt; kiểm tra các frame đóng tại 12%, 38%, 70% không đổi vị trí/kích thước ngay lúc chuyển chiều và scale chỉ giảm. Thêm 24 lượt chức năng/motion và 9 lượt liên tục frame trên Chromium Android/WebKit iOS/WebKit desktop đạt (giả lập, không phải thiết bị thật). 9 lượt frame chạy lại sau khi test chờ animation.ready để phép đo Safari không lệch do pause còn pending. ESLint bổ sung cho spec/runtime đạt.
- **Database:** Không sửa API, schema, rules, cấu hình đã lưu hoặc dữ liệu production; chỉ sửa chuyển động giao diện và test.

## 16/11/2026 — Gọn Visual Builder, bỏ Form cũ và gom cài đặt cửa hàng

- **Yêu cầu:** Giảm nhãn trùng, nhiều điều khiển cùng lúc và hai nơi chỉnh cùng nội dung; tìm đúng phần tử và giữ bản nhập khi chuyển mục.
- **Giao diện:** Nhãn có ngữ cảnh phần trang; tách từng tab mô tả/thông số/hướng dẫn và từng nút web/Facebook/TikTok. Có tìm phần tử theo từ khóa tiếng Việt và đường dẫn Trang chủ › phần › phần tử. Nội dung/màu hiện trước, font, biến đổi chữ, giãn dòng và khung nằm trong Nâng cao; giữ các giá trị kiểu chữ của form trước. Hero đọc các kiểu chữ đã chỉnh trong cấu hình.
- **Cửa hàng:** Thêm mục admin chung cho Giỏ hàng, Form đặt hàng, Kênh mua và thanh toán, Tra cứu đơn; các vị trí cũ dẫn đến đúng mục. Trang chủ và Cửa hàng dùng cùng một draft, chuyển mục không mất bản nhập. Giỏ/form dùng Lưu tất cả; kênh mua/tra cứu giữ nút lưu riêng, ẩn thanh lưu chung ở hai mục này để tránh nhầm. Các màn hình chưa dùng được tải trì hoãn.
- **Dọn code:** Bỏ 16 file của Form cũ sau khi đối chiếu khóa trong docs/admin-editor-coverage.md. Giữ tải ảnh lên cho Hero, Câu chuyện, Đánh giá qua ImageField dùng chung, chỉ tải bộ chọn khi mở. Tách defaults/model/payload khỏi VisualBuilder (1.735 xuống 882 dòng), gom 13 trạng thái nội dung vào useBuilderDraft; không nhân đôi draft cho Cửa hàng. Quy trình không còn hiển thị vẫn giữ nguyên dữ liệu đã lưu.
- **Kiểm tra:** npm run check đạt 228 bài Node, lint/build/bundle; entry và static imports gzip 132.967 byte, dưới 330.000. Bộ Chromium toàn bộ đạt 323 bài, 13 bài bỏ qua ở 320/390/768/1440 px trước bước rà cuối tải ảnh/ẩn thanh lưu. Sau bước rà cuối, 8 bài luồng mới ở 390/1440 px và 12 lượt Chromium Android/WebKit iOS/WebKit desktop đều đạt (giả lập trình duyệt, không phải thiết bị thật). Đã xem ảnh chụp mobile và chỉnh ô tìm nhanh đồng bộ bộ điều khiển. Các bài mới kiểm tra tìm kiếm, Nâng cao, sửa từng tab/nút, giữ draft và payload chỉ gồm trường sửa; kiểm tra riêng các luồng cũ giỏ hàng, lưu lỗi/chờ, navigation và chống tràn ngang.
- **Database:** Không sửa API, schema, rules hoặc dữ liệu production; giữ khóa cấu hình, cơ chế leaf patch và nội dung không được chỉnh. Không tải ảnh thật hay ghi dữ liệu production trong kiểm tra.

## 16/11/2026 — Sửa nút giỏ vừa đóng ngoài vừa mở lại popup

- **Nguyên nhân:** Sau khi giữ nút giỏ hiện khi popup mở, pointerup trên nút có thể gọi đóng bên ngoài rồi click lại gọi mở, đổi source và tạo hoạt ảnh mới. Khi tắt motion, popup có thể gỡ ngay ở pointerup rồi mở lại ở click.
- **Sửa:** ModalDialog hỗ trợ selector loại trừ khỏi xử lý bấm ngoài; chỉ ShopCart truyền [data-cart-target]. Nút giỏ desktop chuyển thành bật/tắt; thanh dưới gửi cờ toggle trong sự kiện mở để bấm lần hai đóng một lần, giữ nguyên ý nghĩa mở của các sự kiện không có cờ. Bấm ngoài ở vị trí khác vẫn đóng; nút X/Escape và hoạt ảnh thu về nguồn giữ nguyên. closeCart dùng callback ổn định, listener đọc đúng trạng thái open hiện tại.
- **Kiểm tra:** npm run check đạt 228 bài Node/lint/build/bundle. 14 kiểm tra giỏ/chuyển động ở 390/1440 px đạt. Thêm 6 lượt trên Chromium Android/WebKit iOS/desktop đạt, cả bật và tắt motion: mở bằng nút thật, bấm lại đóng, không tạo animation mở mới, mở lại được và bấm ngoài đóng được. ESLint cho spec/config bổ sung đạt.
- **Database:** Không đổi API, schema, rules hoặc dữ liệu production; cờ toggle chỉ nằm trong sự kiện giao diện, không lưu vào cấu hình hay đơn hàng.

## 16/11/2026 — Tăng tương phản admin và bỏ mock phụ thuộc tên file Vite

- **Yêu cầu:** Sửa các điểm nhỏ đã rà sau bản dọn admin: tương phản, chiều cao sidebar, mock test dễ vỡ và trình bày log.
- **Giao diện:** Tăng màu chữ nhóm/menu phụ từ rgba(58,21,38,0.6) lên 0.7; tiêu đề nhóm trên nền trắng đạt tương phản xấp xỉ 6.07:1. Sidebar thêm height:100dvh sau fallback 100vh; mobile vẫn height:auto và giữ cuộn/menu wrap đã có.
- **Test đăng nhập:** AdminApp lấy auth/onAuthStateChanged/signOut qua module lib/firebaseAuth hiện có, module re-export đúng các hàm SDK Firebase. Test mock module của dự án, bỏ đường dẫn nội bộ node_modules/.vite/deps/firebase_auth.js; thêm kiểm tra nút đăng xuất gọi hàm tương ứng. Không đổi cơ chế đăng nhập thật.
- **Nhật ký:** Thêm khoảng trắng cho các chỗ chữ/số và đơn vị dính nhau trong văn bản log, giữ nguyên các giá trị và đoạn code trong backtick.
- **Kiểm tra:** npm run check đạt 228 bài Node, ESLint, build và bundle; 16 kiểm tra admin ở 320/390/768/1440 px đạt, gồm giữ bản nhập, số đơn chờ, UID, đăng xuất và không tràn ngang.
- **Database:** Không đổi API, schema, rules hay dữ liệu production; không thực hiện các đề xuất lớn như bỏ Form cũ hoặc gom cài đặt cửa hàng trong lượt này.

## 16/11/2026 — Áp dụng bản dọn admin từ tài liệu và sửa responsive menu

- **Yêu cầu:** Chủ website yêu cầu thực hiện sau khi rà files.zip và Orora-thay-doi.md. Chỉ lấy patch admin, giữ các bản sửa giỏ và CI đang có; không chép đè toàn bộ ZIP cũ.
- **Menu và code:** Chia menu thành nhóm Tổng quan, Bán hàng, Giao diện và nội dung, Khách hàng; đổi nhãn Kiểm kho/Xuất danh sách email. Tách OrderBadge, dùng bảng panels thay các khối render lặp nhưng giữ các màn đã mở trong DOM và giữ key/state các luồng email/đơn hàng. UID đặt trong details để vẫn lấy được khi cần cấp quyền.
- **Tổng quan/Builder:** Thay thẻ đếm số tab bằng số đơn chờ từ useOrderNotifications sẵn có. Bỏ khóa philosophyStyle chết, đồng bộ mặc định philosophyLabel/philosophyBody/philosophyAccentCount/philosophyStyles với phần tải dữ liệu.
- **Responsive bổ sung:** Sidebar desktop cuộn riêng để không khuất UID/đăng xuất ở chiều cao 600 px. Kiểm tra phát hiện menu trong patch tràn ngang ở mobile; bổ sung minmax(0,1fr), giới hạn chiều rộng và wrap nhóm/tài khoản, mobile dùng chiều cao tự nhiên.
- **Kiểm tra:** npm run check đạt 228 bài Node, lint/build/bundle; sau chỉnh CSS cuối đã chạy lại lint, build và bundle, gzip 131934 bytes. 14 kiểm tra admin/navigation/inspector ở 390/1440 px đạt; thêm 2 ca tại 320/768 px đạt. Xác nhận 9 nút menu, số đơn chờ, giữ bản nhập qua đổi tab, UID/đăng xuất tới được trên màn hình thấp và không tràn ngang. Dùng tài khoản/dữ liệu giả trong fixture, không đăng nhập hay ghi dữ liệu thật.
- **Bảo toàn:** Giữ nguyên testInfo.outputPath của bản sửa CI 0e76cc0. Những đề xuất bỏ Form cũ, chuyển cài đặt cửa hàng, tách VisualBuilder lớn và xóa ZIP chưa được thực hiện trong lần áp dụng này.
- **Database:** Không đổi API, schema, Firebase rules, hooks dữ liệu hoặc dữ liệu production.

## 16/11/2026 — Sửa Quality checks lỗi đường dẫn ảnh trên GitHub Actions

- **Nguyên nhân:** Run #86 tại commit 9d75980 có check đạt, browser có 294 ca đạt/13 bỏ qua và một ca lỗi ENOENT khi ghi ảnh vào /workspace/work/tracking-detail-after.png. Đường dẫn cục bộ không tồn tại trên GitHub runner; không phải lỗi dữ liệu hoặc thao tác tra cứu.
- **Sửa:** qa/tracking-layout.spec.js dùng testInfo.outputPath('tracking-detail.png') để Playwright tạo thư mục kết quả riêng theo ca/project/runner. Giữ nguyên toàn bộ assertion, không bỏ ca kiểm tra hoặc tăng retry để che lỗi.
- **Kiểm tra:** CI=1 chạy lại ba ca tracking-layout tại 390 px đạt 3/3; ESLint đạt. Xác nhận ảnh thật được tạo trong test-results của ca kiểm tra. Workflow đầy đủ tự chạy lại sau push để xác nhận trên GitHub Actions.
- **Database:** Chỉ sửa bài kiểm tra và log; không đổi ứng dụng, API, schema hoặc dữ liệu production.

## 16/11/2026 — Giữ thanh dưới khi mở giỏ và tránh lóe khung khi đóng

- **Yêu cầu:** Giỏ bị chớp khi tắt; thanh điều hướng dưới phải còn khi mở giỏ.
- **Sửa:** Loại giỏ hàng khỏi selector ẩn thanh dưới/nút giỏ desktop khi dialog mở. Với giỏ modeless, thanh dưới nằm trên lớp nền popup, giữ điều kiện Safari/bàn phím hiện có; các dialog khác và chat vẫn có hành vi cũ. Khi animation thu về nguồn kết thúc, ẩn dialog đồng bộ trước khi React gỡ/cancel animation để tránh lóe lại khung đầy đủ.
- **Khu vực:** ModalDialog.jsx, mobile-shop-nav.css, shop-cart.css, qa/popup-motion.spec.js.
- **Kiểm tra:** npm run check đạt 228 bài Node, lint/build/bundle. 10 kiểm tra giỏ/chuyển động ở 390/1440 px và 8 kiểm tra WebKit iOS/desktop đạt; thêm xác nhận thanh dưới vẫn hiện trong lúc giỏ mở. Chưa đối chiếu trực tiếp trên thiết bị thật.
- **Database:** Không thay API, schema, rules hoặc dữ liệu production.

## 16/11/2026 — Tối ưu tải ảnh, cuộn và tương thích giao diện mobile/trình duyệt

- **Yêu cầu:** Rà giao diện/code lặp, độ mượt, hiệu suất và khả năng thích nghi Android/iOS/trình duyệt, giữ nguyên database.
- **Tải ảnh:** ProductSlideshow chỉ gắn nguồn cho ảnh hiện tại và ảnh kế tiếp khi hiển thị, giữ ảnh đã dùng để tái sử dụng cache. Không tải thêm ảnh khi ngoài màn hình hoặc reduced motion; thao tác chọn ảnh vẫn tải đúng ảnh. Mẫu 6 ảnh trong kiểm tra chỉ yêu cầu 2 ảnh đầu (1 khi reduced motion), thay vì gắn toàn bộ nguồn khi vừa xuất hiện.
- **Cuộn:** BackToTop gom sự kiện theo requestAnimationFrame, cập nhật vòng tiến độ trực tiếp và chỉ đổi trạng thái React khi hiện/ẩn; tính lại khi chiều cao trang thay đổi. ScrollText không đo vị trí ở ngoài màn hình, chỉ cập nhật những từ có trạng thái thay đổi, không cài hiệu ứng cuộn cho preview và đáp ứng thay đổi reduced motion. Kiểm tra 80 sự kiện cuộn không quá 2 lần đọc layout; đoạn chữ ngoài màn hình không có lần đo mới.
- **CSS/responsive:** Bỏ hơn 90 dòng responsive đã bị ghi đè/chồng nhau trong VisualBuilder.css. Bộ chỉnh dùng một bố cục xếp dọc ở <=1000 px, ba cột từ 1001 px, không còn xung đột 901–1000 px. Gộp kiểu navbar giỏ trùng; giữ lề 12 px cho popup giỏ mobile, cho nhóm nút xuống hàng khi thiếu chỗ, giữ ô số lượng 16 px để tránh Safari tự zoom. Đã xem ảnh 320/390 px; nhóm nút 320 px không còn ép nút chi tiết thành hai dòng/tràn.
- **Bàn phím và thanh dưới:** useSafariToolbar xử lý bàn phím/zoom cho mobile Android, iOS browser và standalone. Chỉ input nhập chữ/số, textarea, contenteditable hoặc viewport thu nhỏ mới là điều kiện bàn phím; radio/checkbox/range không ẩn thanh nhầm. Tích lũy hướng cuộn chậm, có fallback khi không hỗ trợ 100lvh, ngắt listener cuộn/viewport và probe ở desktop/preview. Ba regression Android/standalone/radio đã thất bại trước sửa và đạt sau sửa.
- **Modal/WebKit:** ModalDialog đo visualViewport trước khi đo spring, cập nhật theo resize/pan để form còn trong vùng nhìn thấy khi mở bàn phím; không khóa thao tác pinch zoom. Khi popup đã ổn định nhưng viewport đổi, tính lại keyframe trước khi thu về nút. Chặn sự kiện finish của lượt mở bị giao muộn làm đóng sớm. Đặt playbackRate âm và play trên cùng animation để tránh reverse() của WebKit nằm pending ở animation đã kết thúc; giữ cùng đường/vận tốc, reduced motion, bật/tắt/thời gian từ admin. Kiểm tra trước sửa form có đáy826.5 px dù vùng thấy kết thúc458 px; sau sửa nằm trong vùng và cuộn tới được nút tiếp tục.
- **Kiểm tra:** npm run check bản cuối đạt 228 bài Node, ESLint, build và bundle (gzip entry+static imports131919 bytes, dưới 330000). Ma trận giao diện đầy đủ320/390/768/1440 px đạt 292 ca, bỏ12 ca theo điều kiện màn hình. Sau các sửa WebKit cuối, nhóm popup/keyboard/responsive trên Chromium Android và WebKit iOS/desktop đạt 20 ca, bỏ4; kiểm tra bổ sung tại 320 px đạt 8 ca, bỏ1. Ma trận engine cuối đạt 66 ca trên Chromium Android/WebKit iOS/WebKit desktop, bỏ9 ca theo điều kiện màn hình.
- **Tái kiểm tra:** Thêm npm run test:ui:browsers / playwright.browsers.config.js cho Chromium Android, WebKit iOS/desktop và Firefox desktop. Fixture visualViewport dùng getter động, tránh giữ nhầm kích thước trước khi meta viewport có hiệu lực ở chế độ thiết bị thật.
- **Giới hạn:** Chromium/WebKit là engine thật trong môi trường Linux với mô phỏng thiết bị, không phải đo FPS/native toolbar trên máy Android/iPhone thật. Firefox đã thử nhưng môi trường không khởi động được profile, chưa xác minh Firefox. Không công bố điểm Lighthouse/Core Web Vitals hoặc cam kết mọi thiết bị.
- **Database:** Không sửa API, hooks dữ liệu, schema, rules, đơn hàng, giá, tồn kho hay cấu hình production. Không gửi đơn/ghi CMS production trong kiểm tra; fixture dùng dữ liệu minh họa. Không đổi dependency ứng dụng.

## 15/11/2026 — Bỏ điểm khựng hai nhịp khi popup giỏ phóng lên

- **Yêu cầu:** Popup còn khựng như nhảy hai lần; muốn khung nhỏ từ nút giỏ phía dưới phóng lên mượt, nảy nhẹ rồi ổn định.
- **Nguyên nhân đã xác minh:** Các đoạn easing cũ làm khung gần dừng tại mốc 62% (scale .94), sau đó tăng tốc lần nữa để tới scale 1.012. Kiểm tra trên animation thật tái hiện mức đổi vận tốc tại điểm nối 0.180099, vượt ngưỡng 0.1. Không có CSS scale chạy chồng trên đường mở từ nút giỏ.
- **Sửa:** Thay các đoạn easing nối rời bằng một đường spring giảm chấn duy nhất, lấy mẫu 91 keyframe transform/opacity chuẩn. Vị trí và kích thước dùng chung tiến độ; bắt đầu tại tâm nút, chỉ vượt nhẹ khoảng 1.35% một lần rồi về đúng vị trí/kích thước cuối. Không tạo vòng lặp React hoặc JS cập nhật mỗi frame, không phụ thuộc CSS linear(). Giữ reverse cùng animation khi đóng, kể cả đóng giữa lúc mở; giữ thời gian/bật tắt hiệu ứng từ admin và reduced motion.
- **Khu vực:** ModalDialog.jsx, lib/popup-motion.js và qa/popup-motion.spec.js.
- **Kiểm tra:** Regression chuyển động trước sửa thất bại đúng điểm nối; sau sửa đạt. npm run check đạt 228 bài Node, ESLint, build và bundle. 24 kiểm tra trình duyệt ở 320/390/1440 px đạt: vị trí nguồn, chỉ một animation, không tăng tốc lại ở điểm nối cũ, chỉ một lần overshoot, đóng ngược giữa/cuối chuyển động, reduced motion, chọn dung tích/số lượng và cấu hình admin. Đã rà phương trình spring để xác nhận chỉ một đỉnh nảy. Chưa đo trực tiếp FPS trên iPhone Safari thật.
- **Database:** Không sửa API, schema, rules, cấu hình lưu trữ hoặc dữ liệu production.

## 15/11/2026 — Làm mềm popup và thiết kế lại thông tin tra cứu đơn

- **Yêu cầu:** Popup giỏ nảy mượt/đẹp hơn; thông tin và UI track order đẹp, hợp lý.
- **Chuyển động:** Chia đường phóng từ nút thành các đoạn tăng kích thước liên tục, giảm overshoot từ 1.035 xuống 1.012, easing riêng cho từng đoạn và đoạn cuối hạ nhẹ về 1. Vẫn reverse chính chuyển động khi đóng; giữ thời gian chỉnh trong admin, reduced motion và bật/tắt hiệu ứng.
- **Chi tiết đơn:** Tách rõ tình trạng/ngày giờ, sản phẩm đã đặt, thông tin thanh toán và khung chi phí. Tên sản phẩm nổi bật, dung tích/số lượng có hàng riêng; nhãn thanh toán thể hiện đúng dữ liệu; tổng tiền có đường phân cách và điểm nhấn. Đơn hủy không hiện tiến trình giao, số tiền null vẫn báo chờ xác nhận, không tự suy đoán trạng thái hoặc số tiền.
- **Form và admin:** Khôi phục tiêu đề form đang có bộ chỉnh; bổ sung nhãn nội dung chi tiết vào tab Nội dung kết quả, thêm bộ chỉnh chữ tiêu đề nhóm/tên sản phẩm/tổng tiền. Tab Xem trước dùng chung component chi tiết với dữ liệu OW_DEMO được ghi rõ là minh họa; không tra cứu đơn thật. Trang thật đọc các cấu hình tương ứng, giữ các tùy chỉnh cũ.
- **Khu vực:** ModalDialog, OrderTracking/Details/Search, order-tracking-copy, OrderTrackingSettings, product-detail.css và qa/tracking-layout.spec.js.
- **Kiểm tra:** npm run check cuối đạt 228 bài Node, lint, build, bundle. 27 kiểm tra giỏ/checkout/tra cứu/admin ở 320/390/1440 px đạt; sau bổ sung bộ chỉnh chạy lại 15 kiểm tra bố cục và admin đạt, thêm 1 kiểm tra sửa nhãn rồi xem trước ở admin đạt. Đã xem ảnh chi tiết đơn ở 390 px. Kiểm tra tên dài không tràn, đơn hủy, hoàn tiền, số tiền chưa xác nhận và cấu hình chữ được áp dụng.
- **Database:** Không thay API, schema, rules hoặc dữ liệu đơn hàng/production. Các khóa nội dung mới chỉ là fallback giao diện và lựa chọn sẵn trong editor; không ghi cấu hình hay dữ liệu lên production khi làm/kiểm tra.

## 15/11/2026 — Giỏ nảy chậm khi mở, đóng chạy ngược về nút

- **Làm rõ:** Chủ website muốn mở nhỏ từ nút giỏ phía dưới nảy lên giữa, thu về cùng đường; không chỉ kéo dài hiệu ứng thu nhỏ.
- **Sửa:** Giữ animation mở có tọa độ nguồn và chạy reverse chính animation đó khi đóng, kể cả khi đóng giữa lúc mở. Chỉ unmount sau animation kết thúc thay timer 70% thời gian. Không chạy thêm CSS thu nhỏ giữa màn hình khi đã có nguồn. Giỏ có thời gian tối thiểu 650 ms (admin 650–1200 ms), cấu hình cũ thấp hơn được giới hạn lúc hiển thị, không ghi đè database. Nhánh mở bằng sự kiện không có tọa độ giữ fallback và timer riêng. Tôn trọng tắt hiệu ứng/reduced motion.
- **Khu vực:** ModalDialog, ShopCart, CartSettings, shop-cart.css và qa/cart.spec.js.
- **Kiểm tra:** npm run check đạt 228 bài Node, lint, build, bundle. Hai bài giỏ ở 390/1440 px đạt: bấm nút thực tế, kiểm tra animation đóng có playbackRate -1, dialog được gỡ sau chuyển động; chọn dung tích, số lượng và lưu giỏ vẫn đạt.
- **Database:** Không sửa API, schema, rules hoặc dữ liệu production.

## 15/11/2026 — Popup chậm hơn, sửa tra cứu đơn và thanh dưới Safari

- **Yêu cầu:** Popup nảy chậm hơn; form/chi tiết tra cứu đơn lệch, rối; thanh website chỉ hiện khi thanh Safari iPhone thu lại, kéo lên thì ẩn.
- **Popup:** Tăng mặc định 380 ms lên 650 ms, mở rộng mức chỉnh admin đến 1200 ms, giữ giá trị thời gian đã lưu nếu có; không ghi đè cấu hình production.
- **Tra cứu:** Khung chi tiết dùng một lớp nền; bỏ lớp glass lồng bên trong, thêm khoảng đệm rõ. Ngày giờ căn thành hàng; sản phẩm và cách thanh toán dài dùng dòng riêng trên mobile, tiến trình dọc thay hai hàng bị đứt, nhấn tổng tiền. Kế thừa màu và kiểu chữ kết quả đã chỉnh trong admin vào modal. Không thay API hay nội dung đơn.
- **Safari:** Hook useSafariToolbar đo visualViewport so với 100lvh và hướng cuộn, ẩn thanh web khi chrome trình duyệt mở, cuộn lên, ở đầu trang, zoom hoặc ô nhập được focus; chỉ hiện khi viewport mở rộng và không còn điều kiện ẩn. Áp dụng iOS Safari, bỏ qua preview/PWA và trình duyệt khác; giữ điều kiện qua ticker hiện có. Cập nhật inert/aria và khoảng chừa đáy theo trạng thái thanh. Gỡ toàn bộ listener/probe khi unmount.
- **Kiểm tra:** npm run check đạt 228 bài Node, lint/build/bundle. 13 kiểm tra checkout, giỏ, tra cứu và thanh dưới ở 390/1440 px đạt; thêm 8 kiểm tra bố cục và thanh dưới ở 320/390/1440 px đạt (bỏ ca Safari trên desktop). ESLint bổ sung đạt. Đã xem ảnh khung chi tiết ở 390 px, kiểm tra không tràn và không lồng lớp blur. Mô phỏng geometry và UA Safari đạt; chưa xác minh trực tiếp toolbar trên iPhone Safari thật vì trình duyệt không cung cấp sự kiện trạng thái toolbar.
- **Database:** Không thay schema, API, rules hoặc dữ liệu production; không lưu thay đổi cấu hình lên database trong quá trình làm.

## 15/11/2026 — Đúng popup giỏ ở thanh dưới

- **Làm rõ:** Chủ website nói popup giỏ từ thanh điều hướng dưới, không phải chỉ popup chọn dung tích trên card.
- **Sửa:** Thanh dưới truyền tọa độ nút giỏ vào sự kiện mở; ShopCart dùng tọa độ để phóng popup nhỏ từ nút ra giữa, nảy nhẹ. Nút desktop truyền tọa độ tương tự. Bỏ bố cục popup mobile sát đáy; giữ giữa màn hình. Tránh chạy đồng thời hiệu ứng CSS và hiệu ứng theo tọa độ. Giữ cấu hình bật/tắt, thời gian mở và reduced motion.
- **Kiểm tra:** npm run check đạt 228 bài Node/lint/build/bundle. Hai kiểm tra giỏ thực tế tại 390/1440 px đạt, bấm nút hiển thị, xác nhận popup nằm giữa và thao tác số lượng/lưu giỏ hoạt động. Fixture cho hiện thanh dưới trực tiếp để không phụ thuộc điều kiện cuộn qua ticker.
- **Database:** Không thay database, API, schema hoặc dữ liệu production.

## 15/11/2026 — Popup giỏ hàng phóng từ card, nảy nhẹ

- **Yêu cầu:** Popup nhỏ từ card rồi lớn dần ra giữa, cả desktop và mobile; bỏ trượt nguyên khung từ dưới lên.
- **Sửa:** Truyền vị trí/kích thước nút giỏ trên card vào popup chọn dung tích; đo vị trí dialog khi mở và animate translate/scale từ nút đến giữa, vượt nhẹ 1.035 rồi về 1. Popup giỏ hàng phóng nhỏ/lớn thay hiệu ứng trượt dọc. Giữ tùy chỉnh bật/tắt và thời gian mở hiện có trong admin, cập nhật nhãn phù hợp; tôn trọng reduced motion.
- **Khu vực:** ProductCard, ShopCart, CartSelectionDialog, ModalDialog, shop-cart.css và CartSettings.
- **Kiểm tra:** npm run check đạt: 228 bài Node, lint, build, bundle. 8 kiểm tra giỏ hàng/cấu hình ở 390 px và 1440 px đạt; chọn dung tích, số lượng, lưu cấu hình và giỏ hàng hoạt động.
- **Database:** Không đổi API, schema hay dữ liệu production; không thêm trường cấu hình lưu trữ.

## 15/11/2026 — Ổn định preview ở chế độ Vừa khung

- **Yêu cầu:** Visual Builder chớp/giật ở Vừa khung; chế độ 100% không gặp.
- **Sửa:** Đặt iframe tuyệt đối trong khung đã thu tỷ lệ, cắt phần tràn để kích thước thật không làm thay đổi vùng đo. Giữ chỗ thanh cuộn, tắt scroll anchoring ở vùng preview, làm tròn số đo và bỏ số đo 0 khi ẩn. Đồng bộ CSS theo từng stylesheet thay đổi, giữ nguyên các stylesheet còn lại thay vì gỡ/nạp lại toàn bộ.
- **Khu vực:** PreviewFrame.jsx, VisualBuilder.css, qa/builder-stability.spec.js.
- **Kiểm tra:** npm run check đạt (228 bài Node, lint, build, bundle). Kiểm tra trình duyệt 30 tổ hợp phần nội dung/kích thước đạt, không đổi tỷ lệ sau ổn định và không tải lại iframe. Regression cập nhật head giữ CSS đạt; trước sửa test ghi nhận 65 stylesheet bị gỡ. Chưa tái hiện trực tiếp trên trình duyệt của chủ website.
- **Database:** Không đổi database, API, schema hay dữ liệu; chỉ sửa giao diện xem trước admin.

## 15/11/2026 — Rà lại bộ chỉnh Visual Builder và đưa toàn bộ lên main

- **Yêu cầu:** Bộ chỉnh vẫn khó dùng; chủ website yêu cầu đưa toàn bộ các bản sửa lên `main`.
- **Phát hành:** Xác nhận các bản trước vẫn ở PR nháp #1, còn `main` là bản cũ. Sau khi kiểm tra GitHub Actions/Vercel của bản trước đều đạt, đưa toàn bộ lịch sử đã kiểm tra vào `main` bằng fast-forward, không viết lại lịch sử. Những ghi chú “chưa gộp main” ở các mục cũ phản ánh thời điểm của các lần làm việc trước.
- **Bộ chỉnh:** Thêm danh sách “Chọn thành phần cần sửa”, dùng cùng registry với các bộ chỉnh hiện có và hỗ trợ phần tử động như liên kết, số liệu, thẻ ưu điểm/đánh giá. Không còn phải tìm một vùng nhỏ trên preview để mở đúng bộ chỉnh. Có hướng dẫn phân biệt nội dung/giá lấy từ mục Sản phẩm và kiểu hiển thị chỉnh trong builder.
- **Nhóm thuộc tính:** Trong tab Đang chọn, các nhóm cấp đầu là accordion có tên; mặc định mở nhóm đầu và chỉ mở một nhóm chính. Không lồng thêm accordion vào những nhóm đã có sẵn. Các ô nhập vẫn được giữ trong DOM khi thu nhóm, nên không mất bản nhập. Nhóm thiết lập chung và các form ngoài inspector giữ hành vi cũ.
- **Xem trước:** Có chế độ “Vừa khung” / “100% — kích thước thật”. Khi chọn thành phần ở xa, iframe cuộn tới vùng tương ứng; không đổi kích thước viewport mô phỏng desktop/mobile hay nội dung cấu hình.
- **Lưu:** Hiện trạng thái chưa lưu/đang lưu/đã lưu rõ ràng; lỗi lưu không xóa bản nhập. Nếu sửa thêm trong lúc đang chờ phản hồi lưu, trạng thái vẫn báo còn thay đổi chưa lưu. Việc chọn phần tử hoặc đổi tỉ lệ xem không được coi là thay đổi nội dung website.
- **Kiểm tra:** 228 bài Node, ESLint, build và giới hạn bundle đạt. Nhóm 52 kiểm tra giao diện liên quan đạt ở 320/390/768/1440 px; sau tinh chỉnh cuối, chạy lại 12 thao tác mới và đạt 12/12. Kiểm tra chọn trực tiếp logo/giỏ/giá, chỉ một nhóm mở, giữ bản nhập khi đổi thành phần, payload chỉ chứa trường đã sửa, lưu lỗi/thay đổi phát sinh khi chờ lưu, preview 100% không tràn trang; xem lại ảnh chụp desktop/mobile. Đã sửa nhãn của bộ chọn thành phần để liên kết rõ với select.
- **Database:** Chỉ sửa giao diện admin và kiểm tra, không đổi API/server, hooks dữ liệu, schema, Firebase rules, giá, ảnh, tồn kho hoặc đơn hàng. Các bộ chọn, accordion, tỉ lệ xem và chỉ báo lưu là trạng thái phiên giao diện; không ghi thêm cấu hình/database production trong quá trình sửa hoặc kiểm tra.

## 15/11/2026 — Sắp xếp Visual Admin, đồng bộ dung tích và tối ưu form đặt hàng

- **Yêu cầu:** Visual Admin khó tìm/chỉnh, khung tạm tính dư dòng, dung tích chưa chọn sẵn theo giá ngoài danh sách, form đặt hàng có cảm giác chậm.
- **Visual Admin:** Thêm inspector hai tab “Đang chọn” / “Thiết lập mục”; chuyển các thiết lập chung của navbar, bộ sưu tập, chi tiết sản phẩm, Hero và đánh giá ra nhóm riêng. Nhóm chung chỉ dựng sau lần mở đầu; giữ trạng thái đã mở và bản nhập khi chuyển tab. Bấm lại thành phần trên preview trở về tab Đang chọn. Thêm tìm mục, mở rộng panel desktop, bố cục xếp dọc trên màn hình nhỏ, thu phần giãn chữ/lề/độ rộng vào nhóm nâng cao, nối nhãn với ô nhập navbar.
- **Giá và dung tích:** Chọn mặc định dung tích có giá hợp lệ thấp nhất, cùng quy tắc giá đang hiển thị ở danh sách; nếu chỉ báo giá thì dùng dung tích đầu. Lựa chọn dung tích/số lượng đi từ giỏ được ưu tiên. Không đổi `selectedVolumeOption` dùng để kiểm tra nghiệp vụ phía server. Hiện dung tích cạnh giá; tạm tính gọn hơn, chỉ hiện phép nhân đơn giá khi số lượng lớn hơn 1; vẫn có chỉnh đệm/bo góc, màu và chữ trong admin.
- **Form:** Gom thành các phần sản phẩm, người nhận, địa chỉ, thanh toán và tóm tắt; xếp một cột trên điện thoại, ghi chú mở thêm, nút gửi dễ tiếp cận khi cuộn. Tách `OrderFormFields` dùng chung trang thật / preview. Thêm chỉnh tiêu đề/nội dung nhóm, khung và kiểu chữ qua `purchaseOptions` hiện có.
- **Xử lý nhập liệu:** Cache danh sách địa chỉ đã chuẩn hóa trong bộ chọn, hoãn lọc danh sách để ưu tiên ô đang gõ, memo component và callback phù hợp; sửa tìm chữ Đ không dấu và Escape khi danh sách đã đóng. Form từ trang sản phẩm được portal ra ngoài vùng theo dõi hiệu ứng, tránh observer quét lại trang khi nhập địa chỉ. Nạp trước danh sách tỉnh qua cache GET hiện có khi người dùng đưa chuột/focus vào nút đặt hàng.
- **Kiểm tra:** 228 bài Node, ESLint, build và giới hạn bundle đạt. Chạy toàn bộ 208 trường hợp UI: 207 đạt, một bài mới bị chặn bởi thao tác click vào radio đã ẩn trong nhãn; đổi bài kiểm tra sang click nhãn nhìn thấy như người dùng. Chạy lại nhóm Visual Admin/giỏ/form ở 320/390/768/1440 px đạt 40/40, bao gồm trường hợp từng báo lỗi. Kiểm tra thêm nút Lưu khi hover. Đã xem ảnh chụp desktop/mobile; kiểm tra DOM xác nhận gõ tên/tìm địa chỉ trong form không gây mutation ở vùng trang chi tiết. Không coi kiểm tra mock là phép đo độ trễ mạng/server production.
- **Database và nghiệp vụ:** Không ghi database production; không đổi API/server, hooks đọc dữ liệu, Firebase rules, cấu trúc sản phẩm/đơn hàng, giá, tồn kho, phí vận chuyển hoặc dữ liệu ảnh. Request gửi đơn, chống gửi lặp, chờ xác nhận, xử lý lỗi và tính tiền phía server được giữ nguyên. Các kiểm tra đặt hàng dùng mock; cấu hình giao diện chỉ lưu qua luồng admin hiện có khi chủ website bấm Lưu.

## 15/11/2026 — Thu gọn popup chọn dung tích và thêm bộ chỉnh giỏ navbar

- **Yêu cầu:** Popup chọn dung tích quá rộng so với nội dung; giỏ hàng trên navbar chưa có mục tùy chỉnh riêng.
- **Thay đổi:** Tạo `CartSelectionDialog` dùng chung giữa trang thật và admin; popup mặc định rộng 360 px, chiều cao ôm nội dung, giới hạn theo màn hình. Chuyển CSS chọn dung tích/số lượng sang `purchase-selection.css` để có kiểu đúng ngay lần mở đầu từ trang chủ, không phụ thuộc tải trang chi tiết sản phẩm trước đó.
- **Admin:** Thêm `CartSettings` vào Navbar, tách khỏi mục điều hướng mobile; nhấn nút giỏ trong preview để chọn chỉnh. Cho sửa nhãn, icon/số lượng, kích thước, đệm, bo góc, viền, nền và kiểu chữ của nút. Popup chọn dung tích có chỉnh nội dung, chiều rộng desktop/mobile, khoảng cách, màu, bo góc và kiểu chữ; dùng cùng component để xem trước và hiển thị thật.
- **Tương thích:** Giữ các tùy chọn giỏ hàng cũ và kiểu chữ cũ làm giá trị kế thừa; các kiểu mới là trường tùy chọn dưới `navStyles.cart`. Khi lưu, bộ lưu từng phần hiện có chỉ gửi các trường được chỉnh.
- **Kiểm tra:** 226 bài Node, ESLint, build và giới hạn bundle đạt. Đã xác minh 56 trường hợp UI liên quan ở 320/390/768/1440 px: lượt rộng đạt 55/56 trước khi sửa giới hạn chiều rộng mặc định của dialog; sau sửa, chạy lại toàn bộ 12 bài mới và đạt 12/12. Bao gồm chọn dung tích/số lượng, lưu giỏ, chỉnh/xem trước, nhấn giỏ trong iframe, payload chỉ chứa trường đã sửa và trang thật đọc lại tùy chỉnh. Checkout và tra cứu dùng mock, không gửi dữ liệu production.
- **Database:** Không ghi cấu hình hoặc dữ liệu production trong lúc sửa/test, không đổi API, hooks dữ liệu, schema nghiệp vụ hay Firebase rules. Tùy chỉnh chỉ được lưu qua luồng admin hiện có khi chủ website bấm Lưu. Không sửa dữ liệu dung tích, giá, tồn kho, đơn hàng hoặc ảnh.

## 15/11/2026 — Thêm nhật ký chung

- **Yêu cầu:** Lưu lịch sử sửa trong repo để lần sau dễ tiếp tục.
- **Thay đổi:** Tạo `CHANGELOG.md`, thêm quy định cập nhật vào `AGENTS.md` và liên kết từ `README.md`.
- **Kiểm tra:** Đọc lại nội dung, kiểm tra đường dẫn và `git diff --check`. Chỉ sửa tài liệu nên không chạy lại kiểm tra ứng dụng.
- **Database:** Không thay đổi dữ liệu, cấu trúc, quy tắc hoặc luồng đọc/ghi.

## 15/11/2026 — Sửa danh tính commit cho Vercel

- **Vấn đề:** Vercel chặn triển khai vì email tác giả commit không khớp tài khoản GitHub.
- **Thay đổi:** Đặt danh tính Git cục bộ của repo theo tài khoản `BiTi1903`, dùng email GitHub noreply đã được nhận diện trong lịch sử; cập nhật thông tin tác giả commit cuối trên nhánh sửa lỗi. Không đổi nội dung code.
- **Kiểm tra:** GitHub API nhận diện tác giả là `BiTi1903`; nội dung trước/sau giống nhau. Cả hai dự án Vercel chuyển sang đang triển khai tại thời điểm kiểm tra, chưa phải xác nhận triển khai hoàn tất.
- **Database:** Không thay đổi hoặc thực hiện thao tác dữ liệu.

## 15/11/2026 — Rà giao diện và dọn code thừa

- **Vấn đề:** Carousel có thể vượt vùng slide khi bấm Sau liên tục, nhận nhầm cuộn dọc hoặc cử chỉ bị hủy thành yêu cầu chuyển sản phẩm; có CSS và tham số không còn dùng.
- **Thay đổi:** Sửa carousel trong `src/components/Collection.jsx`; gộp CSS giỏ hàng bị ghi đè; bỏ CSS thả tim/badge không dùng, media query admin lặp, props ảnh phụ không được ProductCard đọc, JSX đã comment và SVG mẫu React/Vite.
- **Kiểm tra:** 226 bài Node, ESLint, build và giới hạn bundle đạt. Xác minh 180 trường hợp giao diện qua lượt đầy đủ và các lượt chạy lại: lượt riêng đầy đủ đạt 176/180; sau khi xử lý lỗi môi trường kiểm tra, bài preload đạt 4/4 viewport và nhóm 768 px đạt 45/45. Bổ sung kiểm tra hồi quy carousel; cập nhật kỳ vọng kiểm tra tra cứu theo các biến CSS đã có.
- **Bộ kiểm tra:** Bỏ đường dẫn screenshot chỉ tồn tại cục bộ; dùng `baseURL` được cấu hình thay cho cổng viết cứng trong bài preload.
- **Database:** Giữ nguyên `api/`, `server/`, `src/hooks/`, `src/lib/`, Firestore/Storage rules, cấu hình triển khai và dữ liệu ảnh đã lưu. Kiểm tra dùng dữ liệu giả lập, không gửi đơn hàng/email thật.
- **Tham khảo:** [Báo cáo rà soát](docs/UI-CODE-AUDIT-2026-11-15.md), [PR #1](https://github.com/BiTi1903/Orora/pull/1). Đưa thay đổi lên nhánh riêng, chưa gộp vào `main` trong lần làm việc này.

Các lần rà trước khi lập nhật ký được mô tả trong `docs/`; không dựng lại chi tiết chưa xác minh.
