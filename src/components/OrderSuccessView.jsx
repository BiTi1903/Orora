import {canRequestTransfer} from "../lib/payment-display";
import {paymentApps} from "../lib/payment-apps";
import { sectionIsEnabled } from "../lib/page-sections";
import {resolveBank,transferPayload} from '../lib/vietqr';
import {useState,useEffect,useRef} from 'react';
import {Link} from 'react-router-dom';
import OrderReceiptActions from './OrderReceiptActions';
import {PAYMENT_LABELS,formatVnd} from '../lib/commerce';
import {checkoutLeaveStyle,CHECKOUT_RECEIPT_COPY,receiptCopyKey,receiptModalStyle} from '../lib/checkout-presentation';
import {toCss} from '../lib/typography';
import { useStorefrontTranslate } from '../lib/i18n';
import '../styles/checkout.css';
import { builderMark } from '../lib/builder-selection';

const SAMPLE_ORDER={
 code:'OR-20261119-01',
 message:'Cảm ơn bạn đã đặt hàng tại ORORA. Chúng tôi sẽ liên hệ xác nhận trong thời gian sớm nhất.',
 productName:'Deodorant Mist - Bodyplex',
 variantLabel:'40 mL',
 quantity:1,
 items:[
  {id:'sample-1',name:'Deodorant Mist - Bodyplex',variantLabel:'40 mL',quantity:1},
  {id:'sample-2',name:'White Gel - Bodyplex',variantLabel:'100 g',quantity:1},
 ],
 paymentMethod:'bank_transfer',
 subtotal:758000,
 shippingFee:25000,
 totalAmount:783000,
 mailStatus:'accepted',
 recipient:{
  name:'Nguyễn Minh Anh',
  phone:'0901234567',
  email:'minhanh@example.com',
  address:'123 Nguyễn Huệ, Phường Bến Nghé, TP. Hồ Chí Minh',
  note:'Giao giờ hành chính giúp mình nhé.',
 },
};

export function OrderSuccessContent({order,home={},appearance={},onClose,preview=false,selectedElement,onSelect,leaveGuardRef}){
 const tr = useStorefrontTranslate({ preview });
 const [copiedKey,setCopiedKey]=useState('');
 const [payerApp,setPayerApp]=useState('');
 const [wallet,setWallet]=useState(false);
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const [directory,setDirectory]=useState(null);
 useEffect(()=>{
  if(preview || order.totalAmount===0 || order.paymentMethod!=='bank_transfer')return;
  const controller=new AbortController();
  fetch(`https://api.vietqr.io/v2/${ios?'ios':'android'}-app-deeplinks`,{signal:controller.signal,referrerPolicy:'no-referrer'})
   .then(response=>response.ok?response.json():null)
   .then(data=>{
    const list=data?.apps?.filter(app=>/^[a-z0-9-]+$/i.test(app.appId)&&typeof app.appName==='string')
     .map(app=>({id:app.appId,name:app.appName,autofill:Number(app.autofill)===1,bankName:app.bankName,logo:app.appLogo}));
    if(list?.length&&!controller.signal.aborted)setDirectory(list);
   }).catch(()=>{});
  return ()=>controller.abort();
 },[ios,preview,order.totalAmount,order.paymentMethod]);
 const apps=directory || paymentApps.filter(app=>!ios||app.ios);
 const [bankSearch,setBankSearch]=useState('');
 const normalize=value=>value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replaceAll('đ','d');
 const matches=apps.filter(app=>normalize([app.name,app.bankName,app.id].join(' ')).includes(normalize(bankSearch.trim())));
 const selectedApp=apps.find(app=>app.id===payerApp);
 const [qr,setQr]=useState(null);
 const [copyError,setCopyError]=useState("");
 const [cancelState,setCancelState]=useState({busy:false,done:order.status==='cancelled',error:''});
 const [review,setReview]=useState(order.paymentReview||null);
 const [livePaymentStatus,setLivePaymentStatus]=useState(order.paymentStatus||'unpaid');
 const [mailStatus,setMailStatus]=useState(order.mailStatus);
 const refunded=livePaymentStatus==='refunded';
 const transferable=canRequestTransfer({...order,status:cancelState.done?'cancelled':order.status,paymentStatus:livePaymentStatus,paymentReview:review});
 const copyValue=async(key,val)=>{
  if(preview||!val)return;
  try {
   await navigator.clipboard.writeText(String(val));
   setCopyError("");setCopiedKey(key);
   window.setTimeout(()=>setCopiedKey(cur=>cur===key?'':cur),2200);
  } catch {setCopyError("Chưa sao chép được. Hãy chọn nội dung và sao chép thủ công.");}
 };
 const copy={...CHECKOUT_RECEIPT_COPY};
 const text=(key)=>{const k=receiptCopyKey(key,order.paymentMethod);return tr(appearance[k]?.trim()||copy[k]);};
 const mark=builderMark(preview,selectedElement,onSelect);
 const textStyle=toCss(appearance.receiptTextStyle,{responsive:true});
 const codeLabelStyle=toCss(appearance.receiptCodeLabelStyle,{responsive:true});
 const codeStyle=toCss(appearance.receiptCodeStyle,{responsive:true});
 const messageStyle=toCss(appearance.receiptMessageStyle,{responsive:true});
 const cardHeadingStyle=toCss(appearance.receiptCardHeadingStyle,{responsive:true});
 const bodyStyle=toCss(appearance.receiptBodyStyle,{responsive:true});
 const recipientBodyStyle=toCss(appearance.receiptRecipientStyle||appearance.receiptBodyStyle,{responsive:true});
 const bankTextStyle=toCss(appearance.receiptBankTextStyle,{responsive:true});
 const nextStepsStyle=toCss(appearance.receiptNextStepsStyle,{responsive:true});
 const emailNoteStyle=toCss(appearance.receiptEmailNoteStyle,{responsive:true});
 const totalStyle=toCss(appearance.receiptTotalStyle,{responsive:true});
 const trackingStyle=toCss(appearance.receiptTrackingStyle,{responsive:true});
 const closeStyle=toCss(appearance.receiptCloseStyle,{responsive:true});
 const displayMessage=tr(appearance[receiptCopyKey('receiptMessage',order.paymentMethod)]?.trim()||order.message||SAMPLE_ORDER.message);
 const [link,setLink]=useState(null);
 const linkState=link?.paymentLinkState || order.paymentLinkState;
 const payos=preview?null:(link?.payos || (order.payos?.qrCode?order.payos:null));
 const transferNote=payos?.description||order.transferNote||(appearance.bankTransferNote||copy.bankTransferNote).replace(/\{\{code\}\}/g,order.code);
 const bank=resolveBank(payos?.bin||appearance.bankCode||appearance.bankName);
 const bankDisplayName=payos?(bank?.name||appearance.bankName||''):(appearance.bankName||'');
 const bankAccountNumber=payos?.accountNumber||appearance.bankAccountNumber||'';
 const bankAccountName=payos?.accountName||appearance.bankAccountName||'';
 const transferAmount=payos?.amount||order.totalAmount||0;
 const payload=!preview&&!transferable?"":payos?.qrCode||((linkState!=="pending"&&(preview||order.paymentMethod==="bank_transfer"))?transferPayload(bank,appearance.bankAccountNumber,order.totalAmount,transferNote):"");
 useEffect(()=>{
  let active=true;
  if(payload)import("qrcode").then(({default:encoder})=>encoder.toDataURL(payload,{width:280,margin:2})).then(url=>{if(active)setQr({payload,url});}).catch(()=>{if(active)setQr(null);});
  return ()=>{active=false;};
 },[payload]);
 useEffect(()=>{
  if(preview||order.totalAmount===0||order.paymentMethod!=='bank_transfer'||!order.requestId||cancelState.done||livePaymentStatus==='refunded')return;
  let active=true, attempts=0, timeout;
  const controller=new AbortController();
  const poll=async()=>{
   if(!active||timeout||document.hidden)return;
   const request=new AbortController();
   const abort=()=>request.abort();
   controller.signal.addEventListener('abort',abort,{once:true});
   timeout=window.setTimeout(abort,12000);
   try {
    const res=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},signal:request.signal,body:JSON.stringify({action:'checkPaymentStatus',requestId:order.requestId})});
    if(!res.ok)return;
    const data=await res.json();
    if(!active)return;
    if(data.mailStatus)setMailStatus(data.mailStatus);
    if(data.paymentStatus==='refunded'){
     setLivePaymentStatus('refunded');setReview(null);
     return;
    }
    if(data.status==='cancelled'){
     setCancelState({busy:false,done:true,error:''});
     return;
    }
    if(data.paymentStatus==='paid'){
     setLivePaymentStatus('paid');
     setReview(null);
     return;
    }
    if(Object.hasOwn(data,'paymentReview'))setReview(data.paymentReview);
    if(linkState==='pending'&&data.paymentLinkState&&data.paymentLinkState!=='pending')setLink(data);
   } catch { /* retry on the next visible interval */ }
   finally {
    window.clearTimeout(timeout);
    timeout=undefined;
    controller.signal.removeEventListener('abort',abort);
   }
  };
  const onReturn=()=>{if(document.visibilityState==='visible')poll();};
  const quick1=linkState==='pending'?window.setTimeout(poll,700):null;
  const quick2=linkState==='pending'?window.setTimeout(poll,1800):null;
  // After ten minutes reduce network traffic. Returning to the tab always checks immediately.
  const timer=window.setInterval(()=>{
   if(document.hidden||livePaymentStatus==='paid')return;
   if(attempts++<150||attempts%8===0)return poll();
  },4000);
  document.addEventListener('visibilitychange',onReturn);
  window.addEventListener('focus',onReturn);
  return ()=>{active=false;controller.abort();if(quick1)window.clearTimeout(quick1);if(quick2)window.clearTimeout(quick2);window.clearInterval(timer);document.removeEventListener('visibilitychange',onReturn);window.removeEventListener('focus',onReturn);};
 },[preview,order.totalAmount,order.paymentMethod,order.requestId,livePaymentStatus,linkState,cancelState.done]);
 const recipientBank=payos?resolveBank(payos.bin):bank;
 const recipientAccount=payos?payos.accountNumber:bankAccountNumber;
 const amount=payos?payos.amount:transferAmount;
 const memo=payos?payos.description:transferNote;
 const canOpenBank=recipientBank && /^[a-zA-Z0-9]{6,24}$/.test(recipientAccount || '') && Number.isSafeInteger(amount) && amount>0 && memo;
 const bankParams=canOpenBank && payerApp ? new URLSearchParams({
  app:payerApp, ba:`${recipientAccount}@${recipientBank.code.toLowerCase()}`,
  am:String(amount), tn:memo, url:window.location.origin
 }) : null;
 const qrUrl=qr?.payload===payload?qr.url:"";
 const free=order.totalAmount===0;
 const isPaid=!free&&!preview&&livePaymentStatus==='paid';
 const hasBankInfo=Boolean(payos||appearance.bankName||appearance.bankAccountNumber||appearance.bankAccountName);
 // Khách bấm đóng khi đơn chuyển khoản chưa thanh toán: nhắc trước, cho chọn tiếp tục / đã chuyển / hủy đơn (hoàn kho).
 const [leaving,setLeaving]=useState(false);

 const leaveRef=useRef(null);
 const awaitingTransfer=!preview&&transferable&&Number(order.totalAmount)>0&&Boolean(order.requestId);
 const minutes=Number.isInteger(Number(appearance.unpaidCancelMinutes))&&Number(appearance.unpaidCancelMinutes)>=15?Number(appearance.unpaidCancelMinutes):60;
 const autoCancelNote=(payos?.orderCode||preview)&&appearance.unpaidAutoCancel!==false?text('receiptAutoCancelNote').replace(/\{\{minutes\}\}/g,String(minutes)):'';
 useEffect(()=>{
  if(!leaveGuardRef)return;
  leaveGuardRef.current=()=>{if(!awaitingTransfer)return false;setLeaving(true);return true;};
  return()=>{leaveGuardRef.current=null;};
 },[leaveGuardRef,awaitingTransfer]);
 useEffect(()=>{
   if (!leaving) return;
   if (!awaitingTransfer) return;
   leaveRef.current?.querySelector('button')?.focus();
 },[leaving, awaitingTransfer]);
 useEffect(()=>{
  if(!awaitingTransfer)return;
  const warn=event=>{event.preventDefault();event.returnValue='';};
  window.addEventListener('beforeunload',warn);
  return()=>window.removeEventListener('beforeunload',warn);
 },[awaitingTransfer]);
 const cancelOrder=async()=>{
  setCancelState({busy:true,done:false,error:''});
  try{
   const res=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'cancelUnpaidOrder',requestId:order.requestId})});
   const data=await res.json().catch(()=>({}));
   if(res.ok&&['processing','underpaid'].includes(data.state)){
    setReview(data.state);setLeaving(false);setCancelState({busy:false,done:false,error:''});return;
   }
   if(res.ok&&data.state==='paid'&&data.paymentStatus==='paid'){setLivePaymentStatus('paid');setLeaving(false);setCancelState({busy:false,done:false,error:''});return;}
   if(!res.ok||data.state!=='cancelled')throw new Error(data.message||'Chưa hủy được đơn. Vui lòng thử lại.');
   setCancelState({busy:false,done:true,error:''});setLeaving(false);
  }catch(error){setCancelState({busy:false,done:false,error:tr(error.message)});}
 };
 const leaveStyle=checkoutLeaveStyle(appearance);
 const leavePanel=(preview||(leaving&&awaitingTransfer))&&<div ref={leaveRef} {...(preview?mark('osLeave','order-leave-panel'):{className:'order-leave-panel'})} role={preview?undefined:'alertdialog'} aria-modal={preview?undefined:'false'} aria-labelledby="order-leave-title" style={leaveStyle}>
  <strong id="order-leave-title">{text('leaveTitle')}</strong>
  <p>{text('leaveBody').replace(/\{\{code\}\}/g,order.code||'')}</p>
  {autoCancelNote&&<p className="order-leave-note">{autoCancelNote}</p>}
  {cancelState.error&&<p className="order-error" role="alert">{cancelState.error}</p>}
  <div className="order-leave-actions">
   <button type="button" className="order-leave-primary" onClick={preview?undefined:()=>setLeaving(false)}>{text('leaveContinue')}</button>
   <button type="button" className="order-leave-cancel" disabled={cancelState.busy} aria-busy={cancelState.busy} onClick={preview?undefined:cancelOrder}>{cancelState.busy?tr('Đang hủy…'):text('leaveCancel')}</button>
  </div>
 </div>;
 const mailNote=tr(mailStatus==='failed'
  ?'Đơn đã được nhận nhưng chưa gửi được email xác nhận. Bạn có thể liên hệ ORORA với mã đơn bên trên.'
  :mailStatus==='accepted'||preview
   ?appearance.receiptEmailNote?.trim()||'Vui lòng kiểm tra email xác nhận và mục thư rác.'
   :mailStatus==='awaiting_payment'&&!isPaid
    ?'Email xác nhận thanh toán & chuẩn bị giao hàng sẽ được gửi ngay khi hệ thống nhận được chuyển khoản.'
    :'Bạn có thể tra cứu đơn hàng bằng mã đơn ở trên.');

 return (
  <section className="order-received" aria-label={tr("Thông tin đơn đã nhận")} style={textStyle}>
   {!preview&&leavePanel}
   {refunded&&<p role="status" className="order-leave-panel is-done">{tr('Đã hoàn tiền')}</p>}
   {cancelState.done&&<div className="order-leave-panel is-done" role="status"><p>{text('leaveCancelled')}</p></div>}
   <div className="order-received-banner">
    {!refunded&&!cancelState.done&&!review&&<div className="order-received-check" aria-hidden="true">
     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
    </div>}
    <div {...mark('osCode','order-received-code-wrap')}>
     <span className="order-received-code-label" style={codeLabelStyle}>{text('receiptCodeLabel')}</span>
     <div className="order-received-code-row">
      <strong className="order-received-code" style={codeStyle}>{order.code}</strong>
      {!preview&&<button type="button" className="order-copy-pill" onClick={()=>copyValue('code',order.code)}>{tr(copiedKey==='code'?'✓ Đã chép':'Sao chép')}</button>}
     </div>
    </div>
    {!refunded&&!cancelState.done&&!review&&!isPaid&&<p {...mark('osMessage','order-received-msg')} style={messageStyle}>{free?tr('Không cần thanh toán'):linkState==='manual'?text('receiptManual'):displayMessage}</p>}
   </div>
   {!refunded&&!cancelState.done&&!review&&text('receiptNextStepsBody')&&(
    <div {...mark('osNextSteps','order-received-details checkout-card')}>
     <h3 style={cardHeadingStyle}>{text('receiptNextStepsHeading')}</h3>
     <ol className="order-progress-steps" aria-label={tr("Tiến trình đơn hàng")}>
      <li className="is-done"><span>1</span><strong>{tr('Đã tiếp nhận')}</strong></li>
      <li className={isPaid?'is-done':undefined}><span>2</span><strong>{tr(isPaid?'Đã thanh toán':'Xác nhận & đóng gói')}</strong></li>
      <li><span>3</span><strong>{tr('Giao tận nơi')}</strong></li>
     </ol>
     {!isPaid&&!free&&<p className="order-help" style={nextStepsStyle}>{text('receiptNextStepsBody')}</p>}
    </div>
   )}
   {!free&&order.paymentMethod==='bank_transfer'&&!cancelState.done&&!refunded&&(
    <div {...mark('osBank','order-received-details checkout-card order-bank-card')} style={bankTextStyle}>
     <h3 style={cardHeadingStyle}>{text('bankHeading')}</h3>
     {autoCancelNote&&!review&&!isPaid&&!cancelState.done&&<p className="order-auto-cancel-note">{autoCancelNote}</p>}
     {preview&&selectedElement==='osBank'&&['receiptUnderpaid','receiptProcessing','receiptManual','receiptPaidTitle','receiptPaidBody'].map(key=><p key={key} className="order-help">{text(key)}</p>)}
     {review&&!isPaid?<p role="status" className="order-leave-panel" style={leaveStyle}>{text(review==='underpaid'?'receiptUnderpaid':'receiptProcessing')}</p>:isPaid?(
      <div className="order-paid-confirmed" role="status">
       <strong>✓ {text('receiptPaidTitle')}</strong>
       <span>{text('receiptPaidBody').replace('{{amount}}',transferAmount>0?formatVnd(transferAmount):'').replace('{{code}}',order.code)}</span>
      </div>
     ):linkState==='pending'?<p role="status">{tr('Đang chuẩn bị mã QR cho đơn hàng…')}</p>:hasBankInfo?(
      <>
       {preview && !payload && <p>Chọn ngân hàng và nhập số tài khoản hợp lệ để xem mã QR mẫu.</p>}
       {copyError&&<p role="status">{tr(copyError)}</p>}
       {qrUrl&&(
        <div className="order-vietqr">
         <img src={qrUrl} alt={tr("Mã QR chuyển khoản VietQR")} loading="lazy" decoding="async"/>
         <span>{tr(payos?'Chỉ chuyển khoản 1 lần — hệ thống tự xác nhận ngay khi tiền về.':'Quét mã để chuyển khoản. ORORA sẽ kiểm tra và xác nhận thủ công.')}</span>
         {payos&&(
          <div className="order-payos-status" role="status">
           <span className="order-payos-dot" aria-hidden="true"/>
           {tr('Đang chờ xác nhận chuyển khoản tự động…')}
          </div>
         )}
         {!preview&&(
          <div className="payment-app-panel">
           <div className="payment-app-modes" role="group" aria-label={tr("Thanh toán bằng ứng dụng")}>
            <button type="button" aria-pressed={!wallet} onClick={()=>setWallet(false)}>{tr("Ngân hàng")}</button>
            <button type="button" aria-pressed={wallet} onClick={()=>setWallet(true)}>MoMo</button>
           </div>
           {wallet ? <>
            <p>{tr("Tải ảnh mã QR, mở MoMo rồi chọn ảnh trong mục Quét mã.")}</p>
            <a className="payment-app-primary" href="momo://">{tr(appearance.openMomoLabel || "Mở MoMo")}</a>
           </> : canOpenBank ? <>
            <input type="search" className="bank-search" aria-label={tr("Tìm ngân hàng")} placeholder={tr("Tìm tên ngân hàng hoặc ứng dụng")} value={bankSearch} onChange={e=>setBankSearch(e.target.value)}/>
            <div className="bank-choice-grid" role="group" aria-label={tr("Chọn ứng dụng ngân hàng của bạn")}>
             {matches.map(app=><button type="button" className="bank-choice" key={app.id} aria-pressed={app.id===payerApp} onClick={()=>setPayerApp(app.id)}>
              <img alt="" loading="lazy" src={paymentApps.some(saved=>saved.id===app.id)?`/bank-apps/${app.id}.webp`:app.logo}/>
              <span>{app.name}</span>
             </button>)}
             {!matches.length && <p role="status">{tr("Không tìm thấy ngân hàng phù hợp.")}</p>}
            </div>
            {selectedApp && <p>{tr(selectedApp.autofill?'Kiểm tra người nhận và số tiền trước khi xác nhận.':'Tải mã QR rồi chọn ảnh trong ứng dụng để điền thông tin đơn.')}</p>}
            {selectedApp && bankParams && <a className="payment-app-primary" href={payerApp==='mb'?`mbbank://applink?targetPage=QRPay&qrContent=${encodeURIComponent(payload)}`:`https://dl.vietqr.io/pay?${bankParams}`}>{tr(appearance.openBankLabel) || tr('Mở {{bank}}').replace('{{bank}}',selectedApp.name)}</a>}
           </> : <p>{tr("Quét mã trên màn hình hoặc tải ảnh để mở trong ứng dụng.")}</p>}
           <a className="payment-app-download" href={qrUrl} download={`ORORA-QR-${order.code}.png`}>{tr("Tải ảnh mã QR")}</a>
          </div>
         )}
        </div>
       )}
       <dl>
        {bankDisplayName&&<div><dt>{tr("Ngân hàng")}</dt><dd>{bankDisplayName}</dd></div>}
        {bankAccountNumber&&<div><dt>{tr("Số tài khoản")}</dt><dd className="order-copy-dd"><span>{bankAccountNumber}</span>{!preview&&<button type="button" className="order-copy-pill" onClick={()=>copyValue('bank',bankAccountNumber)}>{tr(copiedKey==='bank'?'✓ Đã chép':'Sao chép')}</button>}</dd></div>}
        {bankAccountName&&<div><dt>{tr("Chủ tài khoản")}</dt><dd>{bankAccountName}</dd></div>}
        {transferAmount>0&&<div><dt>{tr("Số tiền")}</dt><dd className="order-copy-dd"><span>{formatVnd(transferAmount)}</span>{!preview&&<button type="button" className="order-copy-pill" onClick={()=>copyValue('amount',String(transferAmount))}>{tr(copiedKey==='amount'?'✓ Đã chép':'Sao chép')}</button>}</dd></div>}
        <div><dt>{tr("Nội dung chuyển khoản")}</dt><dd className="order-copy-dd"><span>{transferNote}</span>{!preview&&<button type="button" className="order-copy-pill" onClick={()=>copyValue('note',transferNote)}>{tr(copiedKey==='note'?'✓ Đã chép':'Sao chép')}</button>}</dd></div>
       </dl>
      </>
     ):(
      <p className="order-help" style={bankTextStyle}>{tr('ORORA sẽ gửi thông tin tài khoản ngân hàng ngay khi xác nhận đơn hàng của bạn. Nội dung chuyển khoản:')} <strong>{order.code}</strong>.</p>
     )}
    </div>
   )}
   <div {...mark('osDetails','order-received-details checkout-card')}>
    <h3 style={cardHeadingStyle}>{text('receiptDetailsHeading')}</h3>
    <dl style={bodyStyle}>
     {Array.isArray(order.items)&&order.items.length>1
      ?<div className="order-received-items-row"><dt>{text('receiptProductLabel')} ({order.items.length})</dt><dd><ul className="order-received-items">{order.items.map((item,idx)=><li key={`${item.id||item.productId||idx}:${item.variantId||''}`}>{item.name}{item.variantLabel?` (${item.variantLabel})`:''} × {item.quantity}</li>)}</ul></dd></div>
      :<div><dt>{text('receiptProductLabel')}</dt><dd>{order.productName}{order.variantLabel?` (${order.variantLabel})`:''} × {order.quantity}</dd></div>}
     <div><dt>{text('receiptPaymentLabel')}</dt><dd>{free?tr("Không cần thanh toán"):tr(PAYMENT_LABELS[order.paymentMethod]||order.paymentMethod)}</dd></div>
     <div><dt>{text('receiptSubtotalLabel')}</dt><dd>{order.subtotal==null?tr('ORORA sẽ báo giá khi xác nhận'):formatVnd(order.subtotal)}</dd></div>
     {order.discount>0&&<div><dt>{tr('Ưu đãi')}{order.promotionCode?` (${order.promotionCode})`:''}</dt><dd>−{formatVnd(order.discount)}</dd></div>}
     <div><dt>{text('receiptShippingLabel')}</dt><dd>{order.shippingFee==null?tr('Xác nhận sau'):formatVnd(order.shippingFee)}</dd></div>
     <div className="order-received-total" style={totalStyle}><dt>{text('receiptTotalLabel')}</dt><dd>{order.totalAmount==null?tr('ORORA sẽ xác nhận tổng tiền'):formatVnd(order.totalAmount)}</dd></div>
    </dl>
   </div>
   <details {...mark('osRecipient','order-received-details checkout-card')} open>
    <summary style={cardHeadingStyle}>{text('receiptRecipientHeading')}</summary>
    <dl style={recipientBodyStyle}>
     {[['Họ và tên',order.recipient.name],['Số điện thoại',order.recipient.phone],['Email',order.recipient.email],['Địa chỉ nhận hàng',order.recipient.address],['Ghi chú',order.recipient.note]].filter(([,value])=>value).map(([label,value])=><div key={label}><dt>{tr(label)}</dt><dd>{value}</dd></div>)}
    </dl>
   </details>
   {!refunded&&!cancelState.done&&!review&&<OrderReceiptActions order={{...order,paymentStatus:livePaymentStatus}} home={home} appearance={appearance} preview={preview} selectedElement={selectedElement} onSelect={onSelect}/>}
   {!refunded&&!cancelState.done&&!review&&<p {...mark('osEmailNote','order-help order-email-note')} style={emailNoteStyle}>{mailNote}</p>}
   <div className="order-received-footer">
    {preview
     ?<a href="#tra-cuu-don-hang" style={trackingStyle} {...mark('osTracking','order-tracking-link')}>{text('receiptTrackingLabel')}</a>
     :sectionIsEnabled(home,"ordertracking") && <Link replace={!awaitingTransfer} className="order-tracking-link" to={`/tra-cuu-don-hang?code=${encodeURIComponent(order.code)}`} state={{code:order.code,phone:order.recipient.phone}} style={trackingStyle} target={awaitingTransfer ? "_blank" : undefined} rel={awaitingTransfer ? "noopener noreferrer" : undefined}
       onClick={awaitingTransfer ? undefined : onClose}>{text('receiptTrackingLabel')}</Link>}
    <button type="button" className="order-received-close-btn" style={closeStyle} {...(preview?mark('osCloseBtn','order-received-close-btn'):{onClick:()=>{if(!leaveGuardRef?.current?.())onClose?.();}})}>{text('receiptCloseLabel')}</button>
   </div>
   {preview&&leavePanel}
  </section>
 );
}

const PREVIEW_TRANSFER_MESSAGE='Cảm ơn bạn đã đặt hàng tại ORORA. Vui lòng chuyển khoản theo thông tin bên dưới, ORORA sẽ tự xác nhận khi nhận được tiền.';
export default function OrderSuccessPreview({appearance={},selectedElement,onSelect}){
 const [payment,setPayment]=useState('bank_transfer');
 const sampleOrder=payment==='cod'?{...SAMPLE_ORDER,paymentMethod:'cod'}:{...SAMPLE_ORDER,message:PREVIEW_TRANSFER_MESSAGE};
 const title=appearance.receiptTitle?.trim()||CHECKOUT_RECEIPT_COPY.receiptTitle;
 const mark=builderMark(true,selectedElement,onSelect);
 return (
  <section
   aria-label="Xem trước Form đã đặt hàng"
   className="orora-modal order-success-modal is-preview"
   style={receiptModalStyle(appearance)}
  >
   <div className="orora-modal-heading">
    <h2 {...mark('osTitle')} style={toCss(appearance.receiptTitleStyle,{responsive:true})}>{title}</h2>
    <button type="button" aria-label="Đóng cửa sổ" {...mark('osCloseIcon')}>×</button>
   </div>
   <div className="order-preview-payment" role="group" aria-label="Xem thử theo cách thanh toán">
    {[['bank_transfer','Đơn chuyển khoản'],['cod','Đơn COD']].map(([key,label])=><button key={key} type="button" aria-pressed={payment===key} onClick={()=>setPayment(key)}>{label}</button>)}
   </div>
   <div className="orora-modal-content">
    <OrderSuccessContent
     key={payment}
     preview
     order={sampleOrder}
     home={{footerPhone:'0900000000',footerFacebook:'https://www.facebook.com/orora'}}
     appearance={appearance}
     selectedElement={selectedElement}
     onSelect={onSelect}
    />
   </div>
  </section>
 );
}
