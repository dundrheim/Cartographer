// One bitmap per layer. Hover and zoom change only visibility and transforms.
function surface(w, h) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(w);
  canvas.height = Math.ceil(h);
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width / 2, canvas.height / 2);
  return ctx;
}

function icon(s, image, tint) {
  const d = s.size, r = d / 2;
  const side = Math.ceil(d * Math.SQRT2 + 4 * s.shadow + 2 * s.outline + 4);
  const ctx = surface(side, side);
  const art = surface(d, d);
  const k = Math.min(d / image.width, d / image.height) * (s.shape === "Transparent" ? 1 : 0.72);
  const w = image.width * k, h = image.height * k;
  art.drawImage(image, -w/2, -h/2, w, h);
  if (tint && tint !== "#ffffff") {
    art.globalCompositeOperation = "multiply";
    art.fillStyle = tint;
    art.fillRect(-r, -r, d, d);
    art.globalCompositeOperation = "destination-in";
    art.drawImage(image, -w/2, -h/2, w, h);
  }
  ctx.rotate(s.rotation * Math.PI / 180);
  ctx.shadowBlur = s.shadow;
  ctx.shadowColor = s.shade;
  if (s.shape !== "Transparent") {
    ctx.beginPath();
    ctx.roundRect(-r, -r, d, d, s.shape === "Circle" ? r : s.shape === "Square" ? 0 : d * 0.2);
    ctx.fillStyle = s.fill;
    ctx.globalAlpha = s.fillOpacity / 100;
    ctx.fill();
    ctx.globalAlpha = 1;
    if (s.outline) {
      ctx.strokeStyle = s.edge;
      ctx.lineWidth = s.outline;
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
  } else if (s.outline) {
    const mask = surface(d, d);
    mask.drawImage(art.canvas, -r, -r);
    mask.globalCompositeOperation = "source-in";
    mask.fillStyle = s.edge;
    mask.fillRect(-r, -r, d, d);
    for (let i = 0; i < 24; i++) {
      const angle = i * Math.PI / 12;
      ctx.drawImage(mask.canvas, -r + s.outline * Math.cos(angle), -r + s.outline * Math.sin(angle));
      ctx.shadowBlur = 0;
    }
  }
  ctx.drawImage(art.canvas, -r, -r);
  return {canvas: ctx.canvas, x: 0, y: 0, alpha: s.opacity / 100};
}

function label(data, text) {
  const {style: s, fontSize, fontFamily, textAnchor} = data;
  const font = s.weight + " " + fontSize + "px " + JSON.stringify(fontFamily || "Signika") + ", sans-serif";
  const measure = surface(1, 1);
  measure.font = font;
  const w = Math.min(3600, Math.ceil(measure.measureText(text).width)) + 16 + s.stroke;
  const h = Math.ceil(fontSize * 1.4) + 8 + s.stroke;
  const pad = 2 * s.blur + 2;
  const ctx = surface(w + pad * 2, h + pad * 2);
  ctx.fillStyle = s.box;
  ctx.globalAlpha = s.boxOpacity / 100;
  ctx.beginPath();
  ctx.roundRect(-w/2, -h/2, w, h, 5);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.font = font;
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.lineJoin = "round";
  ctx.shadowBlur = s.blur;
  ctx.shadowColor = s.shadowColor;
  if (s.stroke) {
    ctx.strokeStyle = s.strokeColor;
    ctx.lineWidth = s.stroke;
    ctx.strokeText(text, 0, 0, w - 16);
    ctx.shadowBlur = 0;
  }
  ctx.fillStyle = data.textColor;
  ctx.fillText(text, 0, 0, w - 16);
  const gap = s.size / 2 + s.gap;
  const anchor = s.textOnly ? 0 : textAnchor;
  const x = (anchor === 3 ? -1 : anchor === 4 ? 1 : 0) * (gap + w/2);
  const y = (anchor === 2 ? -1 : anchor === 1 ? 1 : 0) * (gap + h/2);
  return {canvas: ctx.canvas, x, y, alpha: s.labelOpacity / 100, w, h};
}

export function paint(data, text, image) {
  const s = data.style;
  const layers = {};
  if (!s.textOnly) layers.icon = icon(s, image, data.texture.tint);
  if (s.visibility !== "Hidden" && text) layers.label = label(data, text);
  return layers;
}
