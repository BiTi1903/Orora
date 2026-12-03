import useHomeContent from "../hooks/useHomeContent";
import {reviewCardStyle} from "../lib/review-card-style";
import {publishedProductReviews} from "../lib/product-content";

export default function ProductReviews({product, preview = false, verifiedOnly = false, styles = {}, textProps = () => ({}), sectionProps = {}}) {
  const home = useHomeContent();
  const published = verifiedOnly ? [] : publishedProductReviews(product);
  // Đánh giá thật từ khách đã mua (đã duyệt) luôn đứng trước, tách khỏi nội dung minh họa.
  const realVerified = Array.isArray(product?.verifiedReviews) ? product.verifiedReviews : [];
  // Trong Builder: luôn có 1 thẻ "đã mua" mẫu để chọn và chỉnh nhãn, điểm trung bình, phản hồi.
  const verified = realVerified.length || !preview ? realVerified : [{id: "verified-preview", name: "Anh N.", rating: 5, text: "Đánh giá mẫu từ khách đã mua (chỉ hiện trong bản xem trước).", variantLabel: "180 ml", reply: "Cảm ơn bạn đã tin dùng ORORA!"}];
  const summary = product?.reviewSummary?.count > 0 ? product.reviewSummary : preview ? {count: 1, average: 5} : null;
  const label = (styleKey, fallback) => styles[styleKey]?.text?.trim() || fallback;
  const verifiedBadge = textProps("pdReviewVerifiedBadge", "reviewVerifiedBadge");
  const summaryProps = textProps("pdReviewSummary", "reviewSummary");
  const replyProps = textProps("pdReviewReply", "reviewReply");
  const variantProps = textProps("pdReviewVariant", "reviewVariant");
  const reviews = preview && !published.length && !realVerified.length
    ? [{id: "preview", name: "Khách hàng mẫu", rating: 5, text: "Nội dung mẫu để xem trước kiểu chữ và khung đánh giá."}]
    : published;
  const title = styles.reviewTitle?.text?.trim() || "Đánh giá sản phẩm";
  const sectionStyle = styles.reviewSection ? reviewCardStyle(styles.reviewSection) : {};
  const {className, ...selection} = sectionProps;
  const eyebrow = textProps("pdReviewEyebrow", "reviewEyebrow");
  const empty = textProps("pdReviewEmpty", "reviewEmpty");
  const disclosure = textProps("pdReviewDisclosure", "reviewDisclosure");
  const stars = textProps("pdReviewStars", "reviewStars");
  const badge = textProps("pdReviewBadge", "reviewBadge");

  return <section {...selection} id="product-reviews" className={`product-reviews ${className || ""}`} aria-label={title}
    style={{...sectionStyle, opacity: preview && styles.visibility?.reviews === false ? 0.45 : undefined}}>
    <div className="product-reviews-heading">
      <div>
        <span {...eyebrow} className={`product-eyebrow ${eyebrow.className || ""}`}>
          {styles.reviewEyebrow?.text ?? "CHIA SẺ TRẢI NGHIỆM"}
        </span>
        <h2 {...textProps("pdReviewTitle", "reviewTitle")}>{title}</h2>
      </div>
      {summary ? <div className="product-review-summary" aria-label={`${summary.average}/5 sao từ ${summary.count} đánh giá`}>
        <strong>{summary.average.toLocaleString("vi-VN")}</strong>
        <span className="product-review-stars" aria-hidden="true">{"★".repeat(Math.round(summary.average))}<span>{"☆".repeat(5 - Math.round(summary.average))}</span></span>
        <small {...summaryProps}>{summary.count} {label("reviewSummary", "đánh giá đã mua hàng")}</small>
      </div> : null}
      {reviews.length > 0 && !realVerified.length && <span {...badge} className={`product-demo-badge ${badge.className || ""}`}>Nội dung minh họa</span>}
    </div>
    {verified.length > 0 && <div className="product-reviews-grid product-reviews-verified">{verified.map((review) => (
      <article style={reviewCardStyle({...home.testimonialsStyles?.card, ...styles.reviewCard})} className="product-review-card is-verified" key={review.id}>
        <div className="product-review-top">
          <strong {...textProps("pdReviewName", "reviewName")}>{review.name}</strong>
          <span {...verifiedBadge} className={`product-verified-badge ${verifiedBadge.className || ""}`}>{label("reviewVerifiedBadge", "✓ Đã mua hàng")}</span>
        </div>
        <div {...stars} className={`product-review-stars ${stars.className || ""}`} role="img" aria-label={`${review.rating}/5 sao`}>
          {"★".repeat(review.rating)}<span aria-hidden="true">{"☆".repeat(5 - review.rating)}</span>
        </div>
        <p {...textProps("pdReviewBody", "reviewBody")}>{review.text}</p>
        {review.variantLabel && <small {...variantProps} className={`product-review-meta ${variantProps.className || ""}`}>{label("reviewVariant", "Phân loại:")} {review.variantLabel}</small>}
        {review.reply && <div {...replyProps} className={`product-review-reply ${replyProps.className || ""}`}><strong>{label("reviewReply", "Phản hồi từ ORORA")}</strong><p>{review.reply}</p></div>}
      </article>
    ))}</div>}
    {!reviews.length ? (verified.length ? null : <p {...empty} className={`product-review-empty ${empty.className || ""}`}>
      {styles.reviewEmpty?.text?.trim() || "Chưa có đánh giá từ khách hàng."}
    </p>) : <>
      <p {...disclosure} className={`product-review-disclosure ${disclosure.className || ""}`}>
        Các đánh giá dưới đây là nội dung minh họa, không phải phản hồi đã xác minh từ người mua.
      </p>
      <div className="product-reviews-grid">{reviews.map((review, index) => (
        <article style={reviewCardStyle({...home.testimonialsStyles?.card, ...styles.reviewCard})}
          className="product-review-card" key={review.id || index}>
          <div className="product-review-top">
            <strong {...textProps("pdReviewName", "reviewName")}>{review.name}</strong>
            <span {...badge} className={`product-demo-badge ${badge.className || ""}`}>Minh họa</span>
          </div>
          <div {...stars} className={`product-review-stars ${stars.className || ""}`} role="img" aria-label={`${review.rating}/5 sao · minh họa`}>
            {"★".repeat(review.rating)}<span aria-hidden="true">{"☆".repeat(5 - review.rating)}</span>
          </div>
          <p {...textProps("pdReviewBody", "reviewBody")}>{review.text}</p>
        </article>
      ))}</div>
    </>}
  </section>;
}
