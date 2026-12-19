// Original night-neighborhood artwork. Each frame keeps its own silhouette;
// the same transparent atlas is used by the 2D scenes and 3D billboards.
export const WORLD_PALETTE = Object.freeze({ sky: '#141a2b', wine: '#3d2548', forest: '#264b40', amber: '#edbc78', rose: '#d47b99' });
export const WORLD_PROP_FRAMES = Object.freeze({
  tree: { x: 19, y: 13, w: 405, h: 423 },
  lamp: { x: 579, y: 10, w: 228, h: 426 },
  bench: { x: 915, y: 205, w: 392, h: 230 },
  flowers: { x: 1382, y: 115, w: 357, h: 321 },
  cafe: { x: 19, y: 485, w: 405, h: 389 },
  arch: { x: 461, y: 456, w: 413, h: 418 },
  crate: { x: 959, y: 592, w: 305, h: 282 },
  cypress: { x: 1382, y: 476, w: 338, h: 398 }
});
let loading;
export function loadWorldProps() {
  if (!loading) loading = new Promise(resolve => {
    const image = new Image();
    let settled = false;
    const done = ok => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      image.onload = null;
      image.onerror = null;
      const safeImage = ok ? image : document.createElement('canvas');
      resolve({ image: safeImage, frames: ok ? WORLD_PROP_FRAMES : {} });
    };
    const timeout = setTimeout(() => done(false), 5000);
    image.onload = () => done(true);
    image.onerror = () => done(false);
    image.src = new URL('../assets/night-world-props.png', import.meta.url).href;
  });
  return loading;
}
export function worldPropFrame(atlas, key) {
  const frame = atlas?.frames?.[key];
  return frame ? { image: atlas.image, frame, pivot: { x: .5, y: 1 }, key: `night-world/${key}` } : null;
}
/** Bottom-center anchor; width follows the original prop unless overridden. */
export function drawWorldProp(ctx, atlas, key, x, y, height, { width, opacity = 1, flip = false } = {}) {
  const frame = atlas?.frames?.[key];
  if (!frame || !(height > 0)) return false;
  const drawWidth = width ?? height * frame.w / frame.h;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha *= opacity;
  ctx.translate(Math.round(x), Math.round(y));
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(atlas.image, frame.x, frame.y, frame.w, frame.h, -drawWidth / 2, -height, drawWidth, height);
  ctx.restore();
  return true;
}
