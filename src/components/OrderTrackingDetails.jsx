import {canRequestTransfer} from "../lib/payment-display";
import { CHECKOUT_RECEIPT_COPY } from "../lib/checkout-presentation";
import { useEffect, useState } from "react";
import "../styles/order-tracking.css";
import { ORDER_STATUSES } from '../lib/order-tracking';
import { formatVnd, PAYMENT_LABELS } from '../lib/commerce';
import {trackingCopy,trackingStyle} from '../lib/order-tracking-copy';
import { useLocale, useStorefrontTranslate } from '../lib/i18n';
import { resolveBank, transferPayload } from '../lib/vietqr';
import { vnDateTime } from '../lib/vn-date';
const date = value => vnDateTime(value, 'Chưa cập nhật');
const steps = ['new','confirmed','shipping','completed'];
export default function OrderTrackingDetails({ order, copy: suppliedCopy, styles={}, home={} }) {
 const locale = useLocale();
 const isAdmin = typeof window !== 'undefined' && window.location?.pathname?.startsWith('/admin');
 const tr = useStorefrontTranslate({ preview: isAdmin });
 const [copiedKey, setCopiedKey] = useState('');
 const [qr, setQr] = useState(null);
 const copyText = (key, val) => {
  if (!val) return;
  navigator.clipboard?.writeText(String(val)).then(() => {
   setCopiedKey(key);
   window.setTimeout(() => setCopiedKey(cur => cur === key ? '' : cur), 2000);
  }).catch(() => {});
 };
 const nextKey={new:'nextNew',confirmed:'nextConfirmed',shipping:'nextShipping',completed:'nextCompleted'}[order.status];
 const copy=trackingCopy(suppliedCopy, locale);
 const css=key=>trackingStyle(styles,key);
 const money=value=>value==null?copy.pendingTotalLabel:formatVnd(value);
 const paid=order.paymentStatus==='paid',refunded=order.paymentStatus==='refunded';
 const reviewKey = order.paymentReview === 'underpaid' ? 'receiptUnderpaid' : 'receiptProcessing';
 const unpaidTransfer = canRequestTransfer(order);
 const appearance = home?.productDetailStyles?.purchaseOptions || {};
 const payos = order.payos?.qrCode ? order.payos : null;
 const bank = resolveBank(payos?.bin || appearance.bankCode || appearance.bankName);
 const bankName = payos ? (bank?.name || appearance.bankName || '') : (appearance.bankName || bank?.name || '');
 const accountNumber = payos?.accountNumber || appearance.bankAccountNumber || '';
 const accountName = payos?.accountName || appearance.bankAccountName || '';
 const transferAmount = payos?.amount ?? order.totalAmount ?? 0;
 const transferNote = payos?.description || order.transferNote || (appearance.bankTransferNote || 'Thanh toán đơn {{code}}').replace(/\{\{code\}\}/g, order.code || '');
 const qrPayload = unpaidTransfer ? (payos?.qrCode || (transferAmount > 0 ? transferPayload(bank, accountNumber, transferAmount, transferNote) : '')) : '';
 useEffect(() => {
  let active = true;
  if (qrPayload) {
   import('qrcode')
    .then(({ default: encoder }) => encoder.toDataURL(qrPayload, { width: 220, margin: 2 }))
    .then(url => { if (active) setQr({ payload: qrPayload, url }); })
    .catch(() => { if (active) setQr(null); });
  }
  return () => { active = false; };
 }, [qrPayload]);
 const qrUrl = qr?.payload === qrPayload ? qr.url : '';
 const hasBankDetails = unpaidTransfer && Boolean(payos || (bankName && accountNumber));
 const row=(label,value,className)=><div key={label} className={className}><dt>{label}</dt><dd style={className==='is-wide tracking-product-name'?css('detailProduct'):className==='is-total'?css('detailTotal'):undefined}>{value}</dd></div>;
 return <div className="order-tracking-result" aria-label={tr("Kết quả tra cứu đơn {{code}}").replace("{{code}}",order.code)}>
  <section className="tracking-status-section" aria-label={copy.progressTitle}>
   <div className="order-tracking-result-heading">
    <strong className="tracking-status-pill" data-status={order.status || 'unknown'}>{tr(ORDER_STATUSES[order.status]||'Đang cập nhật')}</strong>
    <span className="tracking-order-code-wrap">
     <span className="tracking-order-code">{order.code}</span>
     <button type="button" className="tracking-copy-pill" onClick={() => copyText('code', order.code)}>{tr(copiedKey === 'code' ? '✓ Đã chép' : 'Sao chép')}</button>
    </span>
   </div>
   <div className="order-tracking-dates"><p><span>{copy.createdLabel}</span><time>{tr(date(order.createdAt))}</time></p><p><span>{copy.updatedLabel}</span><time>{tr(date(order.updatedAt))}</time></p></div>
   {steps.includes(order.status)&&<ol className="order-tracking-steps" aria-label={tr("Tiến trình đơn hàng")}>{steps.map((step,index)=>{const activeIdx=steps.indexOf(order.status);const reached=index<=activeIdx;const done=index<activeIdx;return <li key={step} className={`${reached?'is-reached':''}${done?' is-done':''}${step===order.status?' is-current':''}`.trim()} aria-current={step===order.status?'step':undefined}><span className="tracking-step-num" aria-hidden="true">{done?'✓':index+1}</span><span className="tracking-step-label">{tr(ORDER_STATUSES[step])}</span></li>;})}</ol>}
   {nextKey&&<p className="tracking-next-step"><strong>{tr('Bước tiếp theo')}</strong><span>{copy[nextKey]}</span></p>}
   {order.status==='cancelled'&&<p className="order-tracking-error">{copy.cancelledHelp}</p>}
  </section>
  {hasBankDetails && (
   <section className="tracking-detail-section tracking-paynow-section">
    <h3 style={css("detailHeading")}>{copy.payNowHeading}</h3>
    <div className="tracking-paynow-grid">
     {qrUrl && (
      <div className="tracking-paynow-qr">
       <img src={qrUrl} alt={tr("Mã QR thanh toán đơn {{code}}").replace("{{code}}",order.code)} loading="lazy" decoding="async" />
       <a className="tracking-copy-pill" href={qrUrl} download={`ORORA-QR-${order.code}.png`}>{tr('Tải mã QR')}</a>
      </div>
     )}
     <dl className="tracking-paynow-info">
      {bankName && <div><dt>{tr('Ngân hàng')}</dt><dd>{bankName}</dd></div>}
      {accountNumber && <div><dt>{tr('Số tài khoản')}</dt><dd className="tracking-copy-dd"><span>{accountNumber}</span><button type="button" className="tracking-copy-pill" onClick={() => copyText('account', accountNumber)}>{tr(copiedKey === 'account' ? '✓ Đã chép' : 'Sao chép')}</button></dd></div>}
      {accountName && <div><dt>{tr('Chủ tài khoản')}</dt><dd>{accountName}</dd></div>}
      {transferAmount > 0 && <div><dt>{tr('Số tiền')}</dt><dd className="tracking-copy-dd"><span>{formatVnd(transferAmount)}</span><button type="button" className="tracking-copy-pill" onClick={() => copyText('amount', String(transferAmount))}>{tr(copiedKey === 'amount' ? '✓ Đã chép' : 'Sao chép')}</button></dd></div>}
      <div><dt>{tr('Nội dung CK')}</dt><dd className="tracking-copy-dd"><span>{transferNote}</span><button type="button" className="tracking-copy-pill" onClick={() => copyText('note', transferNote)}>{tr(copiedKey === 'note' ? '✓ Đã chép' : 'Sao chép')}</button></dd></div>
     </dl>
    </div>
    {payos?.checkoutUrl && <a className="tracking-paynow-cta" href={payos.checkoutUrl} target="_blank" rel="noopener noreferrer">{tr('Mở cổng thanh toán PayOS')}</a>}
   </section>
  )}
  <section className="tracking-detail-section tracking-product-section"><h3 style={css("detailHeading")}>{copy.productSectionTitle}</h3><dl>
   {Array.isArray(order.items)&&order.items.length>1 ? (
    <>
     <div className="is-wide tracking-product-name"><dt>{copy.productLabel}</dt><dd style={css('detailProduct')}><ul className="tracking-items-list">{order.items.map((item,idx)=><li key={`${item.id||idx}:${item.variantId||''}`}>{item.name}{item.variantLabel?` (${item.variantLabel})`:''} × {item.quantity}</li>)}</ul></dd></div>
     {row(copy.quantityLabel,order.quantity??tr('Chưa cập nhật'))}
    </>
   ) : (
    <>
     {row(copy.productLabel,order.productName,'is-wide tracking-product-name')}
     {order.variantLabel&&row(copy.volumeLabel,order.variantLabel)}
     {row(copy.quantityLabel,order.quantity??tr('Chưa cập nhật'))}
    </>
   )}
  </dl></section>
  <section className="tracking-detail-section"><h3 style={css("detailHeading")}>{copy.paymentSectionTitle}</h3><dl>
   {order.totalAmount !== 0 && row(copy.methodLabel,tr(PAYMENT_LABELS[order.paymentMethod]||'Chưa cập nhật'),'is-wide')}
   {order.paymentReview&&row(copy.paymentLabel,tr(appearance[reviewKey] || CHECKOUT_RECEIPT_COPY[reviewKey]))}
   {!order.paymentReview&&row(copy.paymentLabel,<span className={`tracking-payment-badge${paid?' is-paid':''}`}>{order.totalAmount===0?tr("Không cần thanh toán"):paid?copy.paidLabel:refunded?copy.refundedLabel:copy.unpaidLabel}</span>)}
   {order.trackingCode && row(copy.trackingCodeLabel, <span className="tracking-copy-dd"><strong>{order.trackingCode}</strong><button type="button" className="tracking-copy-pill" onClick={() => copyText('tracking', order.trackingCode)}>{tr(copiedKey === 'tracking' ? '✓ Đã chép' : 'Sao chép')}</button></span>, 'is-wide')}
  </dl></section>
  <section className="tracking-detail-section tracking-cost-section"><h3 style={css("detailHeading")}>{copy.costSectionTitle}</h3><dl>
   {row(copy.subtotalLabel,money(order.subtotal))}
   {order.discount > 0 && row(`${copy.discountLabel}${order.promotionCode ? ` (${order.promotionCode})` : ''}`, `−${formatVnd(order.discount)}`)}
   {row(copy.shippingLabel,money(order.shippingFee))}
   {row(copy.totalLabel,money(order.totalAmount),'is-total')}
  </dl></section>
  <p className="order-tracking-help">{copy.statusHelp}</p>
 </div>;
}
