import {storefrontLayout} from './storefront-layout';
import {brandTypography} from './brand-typography';
import {brandColorVariables} from './brand-colors';
import { bounded } from "./bounded.js";
const FLAGS = ['header', 'chat', 'top', 'tabs', 'close', 'buttons', 'frames', 'rims'];
// Hiệu ứng cao cấp (bật mặc định, tắt được trong Admin): vệt sáng ảnh, chuyển ảnh sang trang chi tiết, ánh nhũ nút Đặt hàng.
const PREMIUM_FLAGS = {sheen: 'premium-sheen', viewTransition: 'view-transition', ctaShimmer: 'cta-shimmer', secondaryShimmer: 'secondary-shimmer', pageTransition: 'page-transition', topProgress: 'top-progress'};
// Kiểu chuyển trang (Admin › Chuyển trang): mờ dần, nổi lên, trượt ngang.
export const PAGE_TRANSITION_STYLES = [['rise', 'Nổi nhẹ lên'], ['fade', 'Mờ dần'], ['slide', 'Trượt ngang']];
export const pageTransitionStyle = (settings = {}) => PAGE_TRANSITION_STYLES.some(([key]) => key === settings.pageTransitionStyle) ? settings.pageTransitionStyle : 'rise';
export const HOME_SPACE_DEFAULTS = Object.freeze({desktop: 56, mobile: 36, dividerColor: '#f0d5e1'});
// Use the same finish in the storefront and the isolated builder preview.
export function applyGlassSurfaces(root, settings = {}) {
  for (const name of FLAGS) root.toggleAttribute(`data-glass-${name}`, settings[name] !== false);
  for (const [key, attr] of Object.entries(PREMIUM_FLAGS)) root.toggleAttribute(`data-${attr}`, settings[key] !== false);
  const rim = bounded(settings.rimOpacity, .8, 0, 1);
  root.setAttribute('data-orora-layout',storefrontLayout(settings));
  root.setAttribute('data-page-transition-style', pageTransitionStyle(settings));
  root.toggleAttribute('data-skeleton-static', settings.skeletonShimmer === false);
  root.setAttribute('data-storefront-finish', '');
  const variables = {
    '--shop-effect-duration': `${bounded(settings.effectDuration,280,0,800)}ms`,
    '--shop-button-radius': `${bounded(settings.buttonRadius, 26, 0, 48)}px`,
    '--shop-button-shadow': String(bounded(settings.buttonShadow, 10, 0, 40) / 100),
    '--shop-button-lift': `${-bounded(settings.buttonLift, 3, 0, 8)}px`,
    '--shop-photo-shadow': String(bounded(settings.photoShadow, 8, 0, 40) / 100),
    '--shop-card-lift': `${-bounded(settings.cardLift, 3, 0, 10)}px`,
    '--shop-photo-scale': String(1 + bounded(settings.photoZoom, 2.5, 0, 12) / 100),
    '--form-error-color': settings.formErrorColor || '#81294d',
    '--home-scroll-pan': `${bounded(settings.scrollPan,2,0,4)}%`,
    '--home-scroll-scale': String(1 + bounded(settings.scrollPan,2,0,4) / 50),
    '--home-scroll-rise': `${bounded(settings.scrollPan,2,0,4) * 8}px`,
    '--shop-entry-distance': String(bounded(settings.entryDistance, 18, 0, 48)),
    '--surface-rim-opacity': String(rim),
    '--surface-rim-strength': `${rim * 100}%`,
    '--surface-blur': `${bounded(settings.blur, 18, 0, 30)}px`,
    '--surface-frame-blur': `${bounded(settings.frameBlur, 6, 0, 10)}px`,
    '--surface-opacity': `${bounded(settings.opacity, 78, 45, 100)}%`,
    '--card-tilt-max': `${bounded(settings.tiltStrength, 4, 0, 10)}deg`,
    '--card-sheen': String(bounded(settings.sheenStrength, 35, 0, 70) / 100),
    '--cta-shimmer-cycle': `${bounded(settings.shimmerInterval, 6, 3, 15)}s`,
    '--cta-shimmer-strength': String(bounded(settings.shimmerStrength, 45, 10, 80) / 100),
    '--page-transition-duration': `${bounded(settings.pageTransitionDuration, 320, 150, 700)}ms`,
    '--top-progress-height': `${bounded(settings.topProgressHeight, 3, 2, 6)}px`,
    '--skeleton-speed': `${bounded(settings.skeletonSpeed, 1.5, .8, 3)}s`,
    '--skeleton-radius': `${bounded(settings.skeletonRadius, 14, 0, 28)}px`,
  };
  // Khoảng cách đều giữa các mục trang chủ và đường kẻ phân cách (Admin › Giao diện chung).
  variables['--home-space'] = `${bounded(settings.homeSpace, HOME_SPACE_DEFAULTS.desktop, 16, 160)}px`;
  variables['--home-space-mobile'] = `${bounded(settings.homeSpaceMobile, HOME_SPACE_DEFAULTS.mobile, 12, 120)}px`;
  variables['--home-divider-color'] = settings.homeDividerColor || HOME_SPACE_DEFAULTS.dividerColor;
  root.toggleAttribute('data-home-dividers', settings.homeDivider !== false);
  if (settings.topProgressColor) variables['--top-progress-color'] = settings.topProgressColor;
  if (settings.skeletonBase) variables['--skeleton-base'] = settings.skeletonBase;
  if (settings.skeletonShine) variables['--skeleton-shine'] = settings.skeletonShine;
  // Font chữ toàn site: chữ không có font riêng trong CSS cũng theo 2 họ chữ thương hiệu đã chọn.
  const type = brandTypography(settings);
  if (type.mode === 'brand') {
    variables['--font-display'] = `${type.display}, Georgia, "Times New Roman", serif`;
    variables['--font-body'] = `${type.body}, "Segoe UI", Arial, sans-serif`;
  }
  // Màu chung toàn site: chỉ ghi đè khi admin đã chọn.
  Object.assign(variables, brandColorVariables(settings));
  for (const [key, value] of Object.entries(variables)) root.style.setProperty(key, value);
  return () => {
    root.removeAttribute('data-storefront-finish');
    root.removeAttribute('data-orora-layout');
    root.removeAttribute('data-page-transition-style');
    root.removeAttribute('data-skeleton-static');
    root.removeAttribute('data-home-dividers');
    for (const name of FLAGS) root.removeAttribute(`data-glass-${name}`);
    for (const attr of Object.values(PREMIUM_FLAGS)) root.removeAttribute(`data-${attr}`);
    for (const key of Object.keys(variables)) root.style.removeProperty(key);
  };
}

// React callback ref: measure only the tab bar mounted in this document or preview.
export function watchGlassTabs(nav) {
  if (!nav) return;
  const view = nav.ownerDocument.defaultView;
  let frame = 0;
  const measure = () => {
    frame = 0;
    const active = nav.querySelector('[aria-selected="true"], [aria-current="location"]');
    if (!active) return;
    for (const [key,value] of Object.entries({x:active.offsetLeft,y:active.offsetTop,w:active.offsetWidth,h:active.offsetHeight})) {
      nav.style.setProperty(`--tab-${key}`, `${value}px`);
    }
  };
  const schedule = () => { if (!frame) frame = view.requestAnimationFrame(measure); };
  const resize = new view.ResizeObserver(schedule);
  resize.observe(nav);
  const changes = new view.MutationObserver(schedule);
  changes.observe(nav,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-selected','aria-current']});
  view.addEventListener('resize',schedule);
  measure();
  return () => {
    changes.disconnect();
    resize.disconnect();
    view.removeEventListener('resize',schedule);
    view.cancelAnimationFrame(frame);
  };
}
