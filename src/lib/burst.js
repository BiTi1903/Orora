// Bung vài cánh hoa/lấp lánh nhỏ tại một vị trí (thêm vào giỏ, đạt miễn phí giao hàng). Tự bỏ qua khi máy giảm chuyển động.
export function burstAt(rect, {count = 10, colors = ['#f7b8d0', '#e2678f', '#fde2ec', '#f3c98b'], spread = 70, petals = true} = {}) {
  if (typeof document === 'undefined' || !rect) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cx = rect.x + rect.width / 2, cy = rect.y + rect.height / 2;
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('span');
    piece.className = petals ? 'orora-burst-piece is-petal' : 'orora-burst-piece';
    piece.setAttribute('aria-hidden', 'true');
    const size = petals ? 7 + Math.random() * 6 : 4 + Math.random() * 3;
    Object.assign(piece.style, {left: `${cx - size / 2}px`, top: `${cy - size / 2}px`, width: `${size}px`, height: `${size * (petals ? 1.35 : 1)}px`, background: colors[i % colors.length]});
    document.body.append(piece);
    const angle = (Math.PI * 2 * i) / count + Math.random() * .5;
    const dist = spread * (.55 + Math.random() * .45);
    const dx = Math.cos(angle) * dist, dy = Math.sin(angle) * dist - spread * .25;
    piece.animate([
      {transform: 'translate(0,0) rotate(0deg) scale(.6)', opacity: 1},
      {transform: `translate(${dx}px,${dy}px) rotate(${(Math.random() - .5) * 320}deg) scale(1)`, opacity: 1, offset: .6},
      {transform: `translate(${dx * 1.1}px,${dy + spread * .5}px) rotate(${(Math.random() - .5) * 420}deg) scale(.8)`, opacity: 0},
    ], {duration: 900 + Math.random() * 400, easing: 'cubic-bezier(.2,.7,.3,1)'}).finished.catch(() => {}).finally(() => piece.remove());
  }
}
