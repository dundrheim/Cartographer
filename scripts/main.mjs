import {factor, patch, registerIcons, seed, snapshot, valid} from "./style.mjs";
import {paint} from "./paint.mjs";
import {editor} from "./editor.mjs";

const active = new Map();

function remove(note) {
  const state = active.get(note);
  if (!state) return;
  active.delete(note);
  const {control, tooltip, group, textures} = state;
  if (state.installed && !control.destroyed) {
    control.alpha = state.alpha;
    control.hitArea = state.hit;
    tooltip.renderable = state.renderable;
  }
  if (!group.destroyed) group.destroy({children: true});
  for (const texture of textures) texture.destroy(true);
}

function update(note, state) {
  const {group, label, data: {style: s}} = state;
  group.scale.set(factor(s, canvas.stage.scale.x));
  if (label) label.visible = s.visibility === "Always" || note.hover || note.layer.highlightObjects;
  group.alpha = note.hover || note.controlled ? 0.85 : 1;
}

async function install(note, state) {
  const {control, tooltip, group, data, text} = state;
  const s = data.style;
  const source = s.textOnly ? null : await foundry.canvas.loadTexture(data.texture.src);
  if (active.get(note) !== state || note.destroyed || control.destroyed || group.destroyed) return;
  const image = source?.baseTexture?.resource?.source;
  if (!s.textOnly && !image?.width) return remove(note);
  const layers = paint(data, text, image);
  for (const [key, layer] of Object.entries(layers)) {
    const texture = PIXI.Texture.from(layer.canvas);
    state.textures.push(texture);
    const sprite = group.addChild(new PIXI.Sprite(texture));
    sprite.anchor.set(0.5);
    sprite.position.set(layer.x, layer.y);
    sprite.alpha = layer.alpha;
    if (key === "label") state.label = sprite;
  }
  update(note, state);
  const w = s.textOnly ? layers.label.w : s.size;
  const h = s.textOnly ? layers.label.h : s.size;
  // ControlIcon rewrites width and height on refresh. Test against its current pivot.
  control.hitArea = {contains(x, y) {
    return Math.abs(x - control.pivot.x) <= w * group.scale.x / 2 &&
      Math.abs(y - control.pivot.y) <= h * group.scale.y / 2;
  }};
  control.alpha = 0;
  tooltip.renderable = false;
  state.installed = true;
}

function refresh(note) {
  const doc = note.document;
  const input = doc.flags.cartographer?.style;
  const control = note.controlIcon;
  if (input?.version !== 1 || !control || control.destroyed) return remove(note);
  const text = doc.label;
  const src = doc._source;
  const key = JSON.stringify([input, text, src.fontFamily, src.fontSize, src.textAnchor,
    src.textColor, src.texture.src, src.texture.tint]);
  const old = active.get(note);
  if (old?.key === key && old.control === control) return update(note, old);
  remove(note);
  try {
    const data = snapshot({...src, style: input});
    if (!valid(data.style, doc.text)) return;
    const group = note.addChild(new PIXI.Container());
    group.eventMode = "none";
    const state = {key, group, control, tooltip: note.tooltip, data, text, textures: [],
      hit: control.hitArea, alpha: control.alpha, renderable: note.tooltip.renderable};
    active.set(note, state);
    install(note, state).catch(error => {
      if (active.get(note) === state) remove(note);
      console.warn("Cartographer | Native appearance restored", error);
    });
  } catch (error) {
    console.warn("Cartographer | Invalid appearance", error);
  }
}

Hooks.once("init", () => {
  registerIcons(CONFIG.JournalEntry.noteIcons);
  game.settings.register("cartographer", "presets", {
    scope: "world", config: false, restricted: true,
    type: new foundry.data.fields.ObjectField({initial: {version: 1, items: seed()}})
  });
});
Hooks.on("renderNoteConfig", editor);
Hooks.on("preCreateNote", doc => {
  const preset = doc.parent?.flags?.cartographer?.defaultStyle;
  if (!preset || Object.hasOwn(doc.flags.cartographer ?? {}, "style")) return;
  try {
    doc.updateSource(patch(preset, doc.text));
  } catch {
    ui.notifications.warn("Cartographer | Scene style incompatible. Kept original appearance.");
  }
});
Hooks.on("drawNote", refresh);
Hooks.on("refreshNote", refresh);
Hooks.on("updateNote", (doc, changes) => {
  if (doc.rendered && changes.flags && ("cartographer" in changes.flags || "-=cartographer" in changes.flags)) doc.object.renderFlags.set({refresh: true});
});
Hooks.on("destroyNote", remove);
Hooks.on("canvasTearDown", () => {
  for (const note of active.keys()) remove(note);
});
let zoom;
Hooks.on("canvasPan", board => {
  if (zoom === board.stage.scale.x) return;
  zoom = board.stage.scale.x;
  for (const [note, state] of active) {
    if (state.data.style.scale === "Screen") update(note, state);
  }
});
