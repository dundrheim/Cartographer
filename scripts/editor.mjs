import {ranges, colors, choices, factor, iconRoot, snapshot, style, valid} from "./style.mjs";
import {paint} from "./paint.mjs";
import {presets} from "./presets.mjs";

const labels = {
  size: "Visual size", opacity: "Opacity", rotation: "Rotation", outline: "Outline", edge: "Outline color",
  shadow: "Shadow", shade: "Shadow color", fillOpacity: "Fill opacity", fill: "Background",
  labelOpacity: "Opacity", stroke: "Outline", strokeColor: "Outline color", blur: "Shadow",
  shadowColor: "Shadow color", box: "Background", boxOpacity: "Fill opacity", gap: "Distance",
  scale: "Scale", weight: "Weight", visibility: "Visibility", textOnly: "Text only", shape: "Shape"
};

function control(k) {
  let field;
  if (ranges[k]) {
    const [min, max] = ranges[k];
    const attrs = ' data-key="' + k + '" min="' + min + '" max="' + max + '"';
    field = '<input type="range"' + attrs + '><input type="number"' + attrs + '>';
  } else if (choices[k]) {
    field = '<select data-key="' + k + '">' + choices[k].map(v =>
      '<option value="' + v + '">' + (k === "scale" ? v + " Scale" : v) + '</option>').join("") + '</select>';
  } else field = '<input type="' + (colors[k] ? "color" : "checkbox") + '" data-key="' + k + '">';
  return '<label class="cartographer-control"><span>' + labels[k] + '</span>' + field + '</label>';
}

export function editor(app, root) {
  const body = root.querySelector(".form-body");
  if (!app.isEditable || !body || body.querySelector(".cartographer")) return;
  const form = app.form, doc = root.ownerDocument, win = doc.defaultView;
  const note = app.document, src = note._source;
  const field = name => form.elements.namedItem(name);
  const selected = field("icon.selected"), custom = field("icon.custom");
  const icons = selected?.closest("fieldset"), fonts = field("text")?.closest("fieldset");
  const stored = src.flags?.cartographer?.style;
  if (!icons || !fonts || !custom || (stored && stored.version !== 1)) return;
  const panel = doc.createElement("section");
  panel.className = "cartographer";
  panel.innerHTML = `
    <nav class="cartographer-row"><button type="button" aria-pressed="true">Note</button>
    <button type="button" aria-pressed="false">Appearance</button></nav>
    <div class="cartographer-content" hidden>
      <div class="cartographer-sample">
        <canvas width="880" height="264" aria-label="Pin preview"></canvas>
        <label>Zoom <input type="range" min="25" max="200" step="5" value="100"><output></output></label>
        <small></small>
      </div>
      <div class="cartographer-library"></div>
      <div class="cartographer-row">${control("scale") + control("textOnly")}
      <label class="cartographer-control"><input type="checkbox" class="cartographer-enabled">Use style</label></div>
      <details open><summary>Icon</summary>
        <input type="search" placeholder="Search icons" aria-label="Search icons">
        <div class="cartographer-gallery"></div>
        <div class="cartographer-pair">${["size","rotation","opacity","outline","edge","shadow","shade"].map(control).join("")}</div>
        <div class="cartographer-row cartographer-shapes">${choices.shape.map((v,i) =>
          '<button type="button" data-shape="' + v + '" title="' + v + '">' + ["▢","●","■","∅"][i] + " " + v + "</button>").join("")}</div>
        <div class="cartographer-pair">${control("fill") + control("fillOpacity")}</div>
      </details>
      <details><summary>Label</summary>
        <div class="cartographer-pair">${["visibility","weight","gap","labelOpacity","stroke","strokeColor","blur","shadowColor","box","boxOpacity"].map(control).join("")}</div>
      </details>
    </div>`;
  const find = q => panel.querySelector(q);
  const content = find(".cartographer-content");
  const [iconTab, labelTab] = panel.querySelectorAll(".cartographer-content > details");
  const original = [...body.children].filter(e => e !== icons && e !== fonts && !e.hidden);
  body.prepend(panel);
  find(".cartographer-gallery").after(icons);
  labelTab.querySelector("summary").after(fonts);
  for (const el of [icons, fonts]) el.querySelector("legend")?.setAttribute("hidden", "");
  field("iconSize").closest(".form-group").hidden = true;
  const fontSize = field("fontSize");
  if (fontSize.tagName === "INPUT" && fontSize.type === "number") {
    const slider = doc.createElement("input");
    slider.type = "range";
    slider.min = 8;
    slider.max = 128;
    slider.value = fontSize.value;
    slider.ariaLabel = "Font size";
    slider.oninput = () => { fontSize.value = slider.value; };
    fontSize.addEventListener("input", () => { slider.value = fontSize.value; });
    fontSize.before(slider);
  }
  const hidden = doc.createElement("input");
  hidden.type = "hidden";
  hidden.name = "flags.cartographer.style";
  hidden.dataset.dtype = "JSON";
  hidden.disabled = !stored && stored !== null;
  hidden.value = JSON.stringify(stored ?? null);
  panel.append(hidden);
  let s = style(stored ?? {size: src.iconSize}), busy = false, frame, revision = 0;
  const zoom = find(".cartographer-sample input"), preview = find("canvas");
  const info = find("small"), enabled = find(".cartographer-enabled");
  enabled.onchange = () => commitDraft(enabled.checked ? s : null);
  const inputText = () => field("text").value;
  function read() {
    return snapshot({style: s, texture: {src: selected.value || custom.value, tint: field("texture.tint").value},
      ...Object.fromEntries(["fontFamily","fontSize","textColor","textAnchor"].map(k => [k, field(k).value]))});
  }

  function schedule() {
    revision++;
    if (!frame && !content.hidden) frame = win.requestAnimationFrame(async () => {
      frame = null;
      const id = revision;
      const ctx = preview.getContext("2d");
      ctx.clearRect(0, 0, preview.width, preview.height);
      const z = zoom.value / 100;
      find("output").textContent = zoom.value + "%";
      try {
        const data = read();
        const page = game.journal.get(field("entryId").value);
        const inherited = page?.pages.get(field("pageId").value)?.name || page?.name;
        const text = inputText() || inherited || note.label;
        info.textContent = !enabled.checked ? "Style preview · Enable Use style to save effects" : !valid(s, inputText()) ? "Use explicit text and visible artwork." :
          (inputText() ? "Custom text" : "Inherited label: " + text) +
          (s.visibility === "Hover" ? " · Hover to show" : "");
        const texture = s.textOnly ? null : await foundry.canvas.loadTexture(data.texture.src);
        if (revision !== id || !panel.isConnected) return;
        const layers = paint(data, text, texture?.baseTexture?.resource?.source);
        ctx.save();
        ctx.translate(preview.width / 2, preview.height / 2);
        const ratio = preview.width / (preview.clientWidth || 440) * z * factor(s, z);
        ctx.scale(ratio, ratio);
        for (const [key, layer] of Object.entries(layers)) {
          if (key === "label" && s.visibility === "Hover" && !preview.matches(":hover")) continue;
          ctx.globalAlpha = layer.alpha;
          ctx.drawImage(layer.canvas, layer.x - layer.canvas.width/2, layer.y - layer.canvas.height/2);
        }
        ctx.restore();
      } catch { if (id === revision) info.textContent = "Preview unavailable. Check image and text."; }
    });
  }
  function show() {
    enabled.checked = !hidden.disabled && hidden.value !== "null";
    for (const el of panel.querySelectorAll("[data-key]")) {
      const v = s[el.dataset.key];
      if (el.type === "checkbox") el.checked = v;
      else el.value = v;
    }
    for (const el of panel.querySelectorAll("[data-shape]"))
      el.setAttribute("aria-pressed", el.dataset.shape === s.shape);
    schedule();
  }
  function commitDraft(value = s) {
    hidden.disabled = false;
    hidden.value = JSON.stringify(value);
    hidden.dispatchEvent(new win.Event("change", {bubbles: true}));
    show();
  }
  function apply(data) {
    const item = snapshot(data);
    busy = true;
    try {
      s = item.style;
      const native = [...selected.options].some(o => o.value === item.texture.src);
      selected.value = native ? item.texture.src : "";
      custom.value = native ? "" : item.texture.src;
      custom.closest(".form-group").hidden = native;
      field("texture.tint").value = item.texture.tint;
      for (const k of ["fontFamily","fontSize","textColor","textAnchor"]) field(k).value = item[k];
      fontSize.dispatchEvent(new win.Event("input"));
      iconTab.open = !s.textOnly;
      labelTab.open = s.textOnly;
    } finally { busy = false; }
    commitDraft();
  }
  try {
    presets(find(".cartographer-library"), note.parent, read, apply, () => {
      s = style({size: src.iconSize});
      commitDraft(null);
    });
  } catch (error) {
    ui.notifications.warn(error.message);
  }

  const tabs = [...panel.querySelectorAll("nav button")];
  function open(on) {
    content.hidden = !on;
    for (const el of original) el.hidden = on;
    tabs.forEach((b, i) => b.setAttribute("aria-pressed", Boolean(i) === on));
    body.scrollTop = 0;
    app.setPosition({height: "auto"});
    schedule();
  }
  tabs.forEach((b, i) => b.onclick = () => open(Boolean(i)));
  const gallery = find(".cartographer-gallery");
  const search = find('[type="search"]');
  const options = [...selected.options].sort((a, b) =>
    Number(b.value.startsWith(iconRoot)) - Number(a.value.startsWith(iconRoot)));
  function filter() {
    const query = search.value.toLowerCase();
    gallery.replaceChildren();
    for (const option of options) {
      if (!option.value || !(option.text + option.value).toLowerCase().includes(query)) continue;
      const b = doc.createElement("button"), img = doc.createElement("img");
      b.type = "button";
      b.title = img.alt = option.text;
      img.loading = "lazy";
      img.src = option.value;
      b.append(img);
      b.onclick = () => {
        selected.value = option.value;
        selected.dispatchEvent(new win.Event("change", {bubbles: true}));
      };
      gallery.append(b);
    }
  }
  search.oninput = filter;
  search.onkeydown = e => { if (e.key === "Enter") e.preventDefault(); };
  filter();
  for (const b of panel.querySelectorAll("[data-shape]")) b.onclick = () => {
    s.shape = b.dataset.shape;
    commitDraft();
  };
  function changed(e) {
    if (busy || e.target === hidden) return;
    const el = e.target, k = el.dataset.key;
    if (k) {
      if (el.type === "number" && e.type === "input" && (!el.validity.valid || !el.value)) return;
      s = style({...s, [k]: el.type === "checkbox" ? el.checked : el.value});
      if (k === "textOnly" && s.textOnly) {
        s.visibility = "Always";
        labelTab.open = true;
        iconTab.open = false;
        if (!inputText()) field("text").focus();
      }
      if (k === "visibility" && s.textOnly) s.visibility = "Always";
      hidden.disabled = false;
      hidden.value = JSON.stringify(s);
      show();
    } else if (el === selected || el === custom) {
      if (!hidden.disabled && hidden.value !== "null") schedule();
      else if (e.type === "change") commitDraft();
    } else schedule();
  }
  panel.addEventListener("input", changed);
  panel.addEventListener("change", changed);
  preview.onmouseenter = preview.onmouseleave = schedule;
  const cleanup = new win.AbortController();
  form.cartographerCleanup?.abort();
  form.cartographerCleanup = cleanup;
  form.addEventListener("submit", e => {
    if (!panel.isConnected || hidden.disabled || hidden.value === "null" || valid(s, inputText())) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    open(true);
    labelTab.open = true;
    ui.notifications.warn("Cartographer | Provide explicit text for permanent labels and keep the pin visible.");
  }, {capture: true, signal: cleanup.signal});
  show();
}
