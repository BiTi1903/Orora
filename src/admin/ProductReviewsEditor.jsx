import { useConfirm } from "./confirm-context";

export default function ProductReviewsEditor({ reviews, onChange, disabled }) {
  const confirm = useConfirm();
  const patch = (id, value) =>
    onChange(reviews.map((item) => (item.id === id ? { ...item, ...value } : item)));
  const remove = async (review) => {
    if (
      (review.name?.trim() || review.text?.trim()) &&
      !(await confirm("Xóa đánh giá minh họa này? Thay đổi chỉ áp dụng khi bạn lưu sản phẩm.", {
        title: "Xóa đánh giá",
        confirmLabel: "Xóa",
        danger: true,
      }))
    )
      return;
    onChange(reviews.filter((item) => item.id !== review.id));
  };
  return (
    <section className="product-editor-block" aria-label="Đánh giá minh họa">
      <div>
        <h3>Đánh giá minh họa</h3>
        <p className="admin-muted">
          Nội dung tự thêm được gắn nhãn Minh họa trên website, không được tính là đánh giá khách mua thật.
        </p>
      </div>
      {reviews.map((review, index) => (
        <div className="product-content-section" key={review.id}>
          <div className="product-editor-heading">
            <strong>Đánh giá {index + 1}</strong>
            <button
              type="button"
              className="admin-btn danger"
              disabled={disabled}
              aria-label={`Xóa đánh giá ${index + 1}`}
              onClick={() => remove(review)}
            >
              Xóa đánh giá
            </button>
          </div>
          <div className="admin-field">
            <label htmlFor={`review-name-${review.id}`}>Tên hiển thị {index + 1}</label>
            <input
              id={`review-name-${review.id}`}
              value={review.name}
              required={review.published === true}
              disabled={disabled}
              maxLength={100}
              onChange={(event) => patch(review.id, { name: event.target.value })}
            />
          </div>
          <div className="admin-field">
            <label htmlFor={`review-stars-${review.id}`}>Số sao {index + 1}</label>
            <select
              id={`review-stars-${review.id}`}
              value={review.rating}
              disabled={disabled}
              onChange={(event) => patch(review.id, { rating: Number(event.target.value) })}
            >
              {[5, 4, 3, 2, 1].map((number) => (
                <option key={number} value={number}>
                  {number} sao · minh họa
                </option>
              ))}
            </select>
          </div>
          <div className="admin-field">
            <label htmlFor={`review-text-${review.id}`}>Nội dung đánh giá {index + 1}</label>
            <textarea
              id={`review-text-${review.id}`}
              rows={4}
              disabled={disabled}
              required={review.published === true}
              value={review.text}
              maxLength={2000}
              onChange={(event) => patch(review.id, { text: event.target.value })}
            />
          </div>
          <label className="admin-check">
            <input
              type="checkbox"
              role="switch"
              disabled={disabled}
              checked={review.published === true}
              onChange={(event) => patch(review.id, { published: event.target.checked })}
            />
            Hiển thị trên website với nhãn Minh họa
          </label>
        </div>
      ))}
      <button
        type="button"
        className="admin-btn"
        disabled={disabled}
        onClick={() =>
          onChange([...reviews, { id: crypto.randomUUID(), name: "", text: "", rating: 5, published: false }])
        }
      >
        + Thêm đánh giá minh họa
      </button>
    </section>
  );
}
