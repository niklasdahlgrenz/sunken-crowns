// Fills holes in a picture from the colours around them: what a tree or an arm hid before it moves aside.

/** A picture of premultiplied floats, four per pixel, plus the weight of each pixel (0 = unknown). */
function halve({ width, height, color, weight }) {
  const w = Math.max(1, Math.ceil(width / 2));
  const h = Math.max(1, Math.ceil(height / 2));
  const next = { width: w, height: h, color: new Float32Array(w * h * 4), weight: new Float32Array(w * h) };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const share = weight[y * width + x];
      if (share === 0) continue;
      const to = (y >> 1) * w + (x >> 1);
      next.weight[to] += share;
      for (let c = 0; c < 4; c++) next.color[to * 4 + c] += color[(y * width + x) * 4 + c] * share;
    }
  }
  for (let i = 0; i < w * h; i++) {
    if (next.weight[i] === 0) continue;
    for (let c = 0; c < 4; c++) next.color[i * 4 + c] /= next.weight[i];
    next.weight[i] = Math.min(1, next.weight[i]);
  }
  return next;
}

/** Gives the unknown pixels of `fine` the smoothly enlarged colours of `coarse`. */
function fillFrom(fine, coarse) {
  const { width, height, color, weight } = fine;
  const at = (x, y) => (Math.min(coarse.height - 1, y) * coarse.width + Math.min(coarse.width - 1, x)) * 4;
  for (let y = 0; y < height; y++) {
    const cy = Math.max(0, y / 2 - 0.25);
    const y0 = Math.floor(cy);
    const fy = cy - y0;
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const known = weight[i];
      if (known >= 1) continue;
      const cx = Math.max(0, x / 2 - 0.25);
      const x0 = Math.floor(cx);
      const fx = cx - x0;
      const [a, b, c, d] = [at(x0, y0), at(x0 + 1, y0), at(x0, y0 + 1), at(x0 + 1, y0 + 1)];
      for (let k = 0; k < 4; k++) {
        const top = coarse.color[a + k] * (1 - fx) + coarse.color[b + k] * fx;
        const bottom = coarse.color[c + k] * (1 - fx) + coarse.color[d + k] * fx;
        color[i * 4 + k] = color[i * 4 + k] * known + (top * (1 - fy) + bottom * fy) * (1 - known);
      }
      weight[i] = 1;
    }
  }
}

/** Replaces every pixel of `image` (ImageData) for which `isHole(index)` holds by what surrounds the hole. */
export function fillHoles(image, isHole) {
  const { width, height, data } = image;
  const base = { width, height, color: new Float32Array(width * height * 4), weight: new Float32Array(width * height) };
  for (let i = 0; i < width * height; i++) {
    if (isHole(i)) continue;
    const alpha = data[i * 4 + 3] / 255;
    base.weight[i] = 1;
    for (let c = 0; c < 3; c++) base.color[i * 4 + c] = data[i * 4 + c] * alpha;
    base.color[i * 4 + 3] = alpha;
  }
  const levels = [base];
  while (levels.at(-1).width > 1 || levels.at(-1).height > 1) levels.push(halve(levels.at(-1)));
  for (let k = levels.length - 2; k >= 0; k--) fillFrom(levels[k], levels[k + 1]);
  for (let i = 0; i < width * height; i++) {
    if (!isHole(i)) continue;
    const alpha = base.color[i * 4 + 3];
    for (let c = 0; c < 3; c++) data[i * 4 + c] = alpha > 0.01 ? base.color[i * 4 + c] / alpha : 0;
    data[i * 4 + 3] = alpha > 0.5 ? 255 : 0;
  }
}

export function createCanvas(width, height = width) {
  const [w, h] = [width, height].map((size) => Math.max(1, Math.round(size)));
  if (typeof document === 'undefined') return new OffscreenCanvas(w, h); // in a worker
  return Object.assign(document.createElement('canvas'), { width: w, height: h });
}

/** How much of each pixel (0..1) lies inside polygons given in percent; `blur` softens the edge, in pixels. */
export function rasterize(polygons, width, height, blur = 0) {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (blur > 0) ctx.filter = `blur(${blur}px)`;
  ctx.fillStyle = '#fff';
  for (const polygon of polygons) {
    ctx.beginPath();
    for (const [x, y] of polygon) ctx.lineTo((x / 100) * width, (y / 100) * height);
    ctx.fill();
  }
  const { data } = ctx.getImageData(0, 0, width, height);
  const mask = new Float32Array(width * height);
  for (let i = 0; i < mask.length; i++) mask[i] = data[i * 4 + 3] / 255;
  return mask;
}
