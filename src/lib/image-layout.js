export function mobileImageVars(layout = {}, classic = false) {
  const height = Math.max(0, Number(layout.mobileHeight) || 0);
  const ratio = /^\d+(?:\.\d+)?\s*\/\s*\d+(?:\.\d+)?$/.test(layout.mobileAspectRatio || "") ? layout.mobileAspectRatio : "1 / 1";
  const radius = Math.max(0, Number(layout.mobileRadius ?? (classic ? layout.radius ?? 16 : 8)) || 0);
  const fit = ["cover", "contain", "fill"].includes(layout.mobileObjectFit) ? layout.mobileObjectFit : layout.objectFit || "cover";
  return {
    "--mobile-image-width": `${Math.min(100, Math.max(70, Number(layout.mobileWidthPercent) || 96))}%`,
    "--mobile-image-height": height > 0 ? `${height}px` : "auto",
    "--mobile-image-aspect": height > 0 ? "auto" : ratio,
    "--mobile-image-border": `${Math.max(0, Number(layout.mobileBorderWidth) || 0)}px`,
    "--mobile-image-radius": `${radius}px`,
    "--mobile-image-fit": fit,
  };
}

function finiteNumber(value) {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

export function imageFrameMetrics(layout = {}, { minWidthPercent = 10 } = {}) {
  const widthPercent = Math.min(100, Math.max(minWidthPercent, finiteNumber(layout.widthPercent) || 100));
  const mL = finiteNumber(layout.marginLeft);
  const mR = finiteNumber(layout.marginRight);
  const mT = finiteNumber(layout.marginTop);
  const mB = finiteNumber(layout.marginBottom);
  const fixedHeight = layout.height != null && finiteNumber(layout.height) > 0 ? finiteNumber(layout.height) : null;
  const widthExpr = mL || mR ? `calc(${widthPercent}% - ${mL + mR}px)` : `${widthPercent}%`;
  return { widthPercent, mL, mR, mT, mB, fixedHeight, widthExpr };
}

export function imageFrameBorderStyle(layout = {}) {
  return {
    borderRadius: layout.radius != null ? `${finiteNumber(layout.radius)}px` : undefined,
    borderWidth: layout.borderWidth != null ? `${finiteNumber(layout.borderWidth)}px` : undefined,
    borderColor: layout.borderColor || undefined,
    borderStyle: layout.borderWidth != null && finiteNumber(layout.borderWidth) > 0 ? "solid" : undefined,
  };
}
