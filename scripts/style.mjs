export const ranges = {
  size: [12, 256, 40], opacity: [0, 100, 100], rotation: [-180, 180, 0],
  outline: [0, 10, 1], shadow: [0, 24, 4], fillOpacity: [0, 100, 75],
  labelOpacity: [0, 100, 100], stroke: [0, 12, 3], blur: [0, 24, 4],
  boxOpacity: [0, 100, 0], gap: [0, 64, 8]
};
export const colors = {
  edge: "#c6ac72", shade: "#000000", fill: "#22272d",
  strokeColor: "#17191f", shadowColor: "#000000", box: "#17191f"
};
export const choices = {
  scale: ["Map", "Screen"], shape: ["Rounded", "Circle", "Square", "Transparent"],
  visibility: ["Hover", "Always", "Hidden"], weight: ["400", "500", "600", "700", "900"]
};
const color = (v, fallback) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : fallback;
const number = (v, [min, max, fallback]) => Number.isFinite(Number(v))
  ? Math.max(min, Math.min(max, Math.round(Number(v)))) : fallback;

export function style(input = {}) {
  const s = {version: 1, textOnly: input.textOnly === true};
  for (const [k, r] of Object.entries(ranges)) s[k] = number(input[k], r);
  for (const [k, c] of Object.entries(colors)) s[k] = color(input[k], c);
  for (const [k, list] of Object.entries(choices)) s[k] = list.includes(input[k]) ? input[k] : list[0];
  return s;
}

export function snapshot(data) {
  if (data?.style?.version !== 1) throw Error("Unsupported style version");
  const src = data.texture?.src;
  if (typeof src !== "string" || !src.trim() || /[\u0000-\u001f]/.test(src) || /^(?!https?:)[a-z][\w+.-]*:/i.test(src.trim()))
    throw Error("Choose a valid icon image.");
  return {
    texture: {src, tint: color(data.texture.tint, "#ffffff")},
    fontFamily: typeof data.fontFamily === "string" ? data.fontFamily.slice(0, 128) : "",
    fontSize: number(data.fontSize, [8, 128, 32]), textAnchor: number(data.textAnchor, [0, 4, 1]),
    textColor: color(data.textColor, "#ffffff"), style: style(data.style)
  };
}

export function valid(s, text) {
  if (s.visibility === "Always" && (!text?.trim() || !s.labelOpacity)) return false;
  return s.textOnly ? s.visibility === "Always" : s.opacity > 0;
}

export function patch(data, text) {
  const {style: s, ...native} = snapshot(data);
  if (!valid(s, text)) throw Error("Use visible artwork and explicit text for permanent labels.");
  return {...native, flags: {cartographer: {style: s}}};
}

export function batch(notes, data, user) {
  if (!user.isGM || !notes.length) throw Error("Select notes as GM.");
  const s = snapshot(data).style;
  const blocked = notes.filter(n => !n?.canUserModify(user, "update") || !valid(s, n.text)
    || (n.flags?.cartographer?.style && n.flags.cartographer.style.version !== 1));
  if (blocked.length) throw Error("Check text, style version and permissions: " +
    blocked.map(n => n?.label || n?.id || "Missing note").join(", "));
  return notes.map(n => ({_id: n.id, ...patch(data, n.text)}));
}

export const factor = (s, zoom) => s.scale === "Screen" && zoom > 0 ? 1 / zoom : 1;

export const iconRoot = "modules/cartographer/assets/icons/";
const symbols = [
  "anomaly", "church", "compass", "crosshair", "evidence", "eye", "flag", "home",
  "hospital", "institution", "investigation", "lockdown", "museum", "occult",
  "person-of-interest", "point-of-interest", "police", "rail-station", "safehouse",
  "shop", "skull", "unknown", "warehouse", "warning"
];

export function registerIcons(library) {
  for (const symbol of symbols) {
    const title = symbol.replaceAll("-", " ").replace(/\b[a-z]/g, c => c.toUpperCase());
    for (const variant of ["semantic", "monochrome"]) {
      const label = variant === "semantic" ? "Color" : "Monochrome";
      library[`Cartographer · ${title} · ${label}`] ??= iconRoot + variant + "/" + symbol + ".svg";
    }
  }
}

export function seed() {
  return [
    ["Institution", "temple", "institution", "#374c75"], ["Threat", "hazard", "warning", "#922838"],
    ["Investigation", "eye", "investigation", "#654778"], ["Safehouse", "house", "safehouse", "#26634f"],
    ["Point of Interest", "target", "point-of-interest", "#88522b"], ["District", "book", null, "#252836"]
  ].map(([name, id, icon, fill], i) => ({
    id, name, data: snapshot({texture: {src: icon ? iconRoot + "semantic/" + icon + ".svg" : "icons/svg/book.svg"},
      fontSize: i === 5 ? 48 : 26, style: style({fill, fillOpacity: 95,
        shape: i === 0 ? "Square" : i === 1 ? "Rounded" : "Circle", size: 48,
        textOnly: i === 5, visibility: i === 5 ? "Always" : "Hover", weight: "700"})})
  }));
}
