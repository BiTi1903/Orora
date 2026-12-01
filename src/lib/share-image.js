import {cdnSrc} from './image-cdn.js';
export const SHARE_IMAGE_PATH = '/api/share-image?v=hero-1';

// Share the same hero chosen in admin. JPEG is widely supported by link crawlers.
export function heroShareImage(home = {}, origin = 'https://ororavn.com') {
 for (const value of [home.heroImage, home.heroImageMobile, home.heroMobileImage, '/hero.jpg']) {
  if (typeof value !== 'string' || !value.trim()) continue;
  try {
   const url = new URL(value.trim(), origin);
   if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) continue;
   // Public, versioned ORORA uploads have a matching JPEG rendition on the storefront domain.
   if (url.origin === "https://res.cloudinary.com" && !url.search) {
     const upload = /^\/scnlgcq3\/image\/upload\/(?:(?:[fwqh]_[\w:.-]+|c_limit)(?:,(?:[fwqh]_[\w:.-]+|c_limit))*\/)?(v[0-9]+)\/([a-zA-Z0-9_/-]+)\.(?:png|jpe?g|webp|avif)$/i.exec(url.pathname);
     if (upload) return new URL(`/share-images/${upload[1]}/${upload[2]}.jpg`, origin).href;
   }
   return cdnSrc(url.href, {w:1200, q:'auto:good'}).replace('/upload/f_auto,', '/upload/f_jpg,');
  } catch { /* Try the next configured hero or the local fallback. */ }
 }
}
