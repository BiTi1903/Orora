import useLoadingProgress from "../hooks/useLoadingProgress";

// Khung chờ khi đang tải danh sách sản phẩm: ảnh, tên, giá và nút như thẻ thật, ánh sáng chạy qua.
// Màu, tốc độ và bật/tắt ánh sáng chỉnh trong Admin › Thiết kế toàn trang › Khung chờ khi tải sản phẩm.
export default function ProductSkeleton({count=3,phoneColumns=2,label='Đang tải sản phẩm',className=''}){
 useLoadingProgress();
 return <div className={`catalog-loading product-skeleton${phoneColumns===1?' is-phone-single':''} ${className}`.trim()} role="status" aria-label={label} aria-busy="true">
  <SkeletonCards count={count}/>
 </div>;
}

export function SkeletonCards({count}) {
  return Array.from({length:count},(_,index)=><div key={index} className="product-skeleton-card" aria-hidden="true">
   <div className="loading-placeholder product-skeleton-image"/>
   <div className="loading-placeholder loading-line product-skeleton-title"/>
   <div className="loading-placeholder loading-line product-skeleton-price"/>
   <div className="loading-placeholder product-skeleton-button"/>
  </div>);
}
