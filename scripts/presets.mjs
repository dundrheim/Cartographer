import {batch, snapshot} from "./style.mjs";

let clipboard;
const catalog = () => game.settings.get("cartographer", "presets");

export function presets(container, scene, read, apply, reset) {
  const doc = container.ownerDocument;
  const win = doc.defaultView;
  const gm = game.user.isGM;
  const select = doc.createElement("select");
  select.ariaLabel = "Preset";
  const row = doc.createElement("div");
  row.className = "cartographer-row";
  container.append(row);
  row.append(select);
  let saved;
  function reload(id) {
    const store = catalog();
    if (store.version !== 1 || !Array.isArray(store.items)) throw Error("Unsupported preset catalog");
    saved = JSON.stringify(store);
    select.replaceChildren(...store.items.map(p => new win.Option(p.name, p.id)));
    if (id) select.value = id;
  }
  reload();
  container.addEventListener("change", event => event.stopPropagation());
  const button = (target, title, run) => {
    const b = doc.createElement("button");
    b.type = "button";
    b.textContent = title;
    b.onclick = async () => {
      b.disabled = true;
      try { await run(); }
      catch (error) { ui.notifications.error(error.message); }
      finally { b.disabled = false; }
    };
    target.append(b);
  };
  function current() {
    const store = catalog();
    if (saved !== JSON.stringify(store)) {
      reload();
      throw Error("Presets changed. Review the refreshed list.");
    }
    return structuredClone(store.items);
  }
  function selected(list = current()) {
    const item = list.find(p => p.id === select.value);
    if (!item) throw Error("Select a preset.");
    return item;
  }
  button(row, "Apply", () => apply(selected().data));
  button(row, "Copy", () => { clipboard = read(); ui.notifications.info("Style copied"); });
  button(row, "Paste", () => {
    if (!clipboard) throw Error("Copy a style first.");
    apply(clipboard);
  });
  button(row, "Reset", reset);
  if (!gm) return;

  const manage = doc.createElement("details");
  manage.innerHTML = '<summary>Shared presets &amp; scene</summary><p>These actions save separately from this note.</p><div class="cartographer-row"></div>';
  container.append(manage);
  const actions = manage.querySelector("div");
  const nameInput = doc.createElement("input");
  nameInput.type = "text";
  nameInput.placeholder = "Name for Save as, Duplicate or Rename";
  nameInput.ariaLabel = "Preset name";
  nameInput.maxLength = 80;
  nameInput.onkeydown = event => { if (event.key === "Enter") event.preventDefault(); };
  actions.before(nameInput);
  for (const action of ["Save as", "Update", "Duplicate", "Rename", "Delete"]) {
    button(actions, action, async () => {
      const list = current();
      const item = action === "Save as" ? {data: read()} : selected(list);
      if (action === "Delete" || action === "Update") {
        if (!win.confirm(action + " “" + item.name + "”?")) return;
        if (action === "Delete") list.splice(list.indexOf(item), 1);
        else item.data = read();
      } else {
        const name = nameInput.value.trim() || (action === "Duplicate" ? item.name + " copy" : "");
        if (!name) { nameInput.focus(); throw Error("Enter a preset name first."); }
        if (name.length > 80 || list.some(p => p.name === name && (action !== "Rename" || p !== item)))
          throw Error("Use a unique name up to 80 characters.");
        if (action === "Rename") item.name = name;
        else list.push({id: foundry.utils.randomID(), name, data: snapshot(item.data)});
      }
      if (!game.user.isGM) throw Error("GM only");
      await game.settings.set("cartographer", "presets", {version: 1, items: list});
      nameInput.value = "";
      reload(action === "Delete" ? null : ["Save as", "Duplicate"].includes(action) ? list.at(-1).id : item.id);
    });
  }
  if (!scene?.canUserModify(game.user, "update")) return;
  const defaults = doc.createElement("div");
  defaults.className = "cartographer-row";
  manage.append(defaults);
  button(defaults, "Set scene default", async () => {
    const item = selected();
    if (win.confirm("Apply “" + item.name + "” to new notes in this scene?"))
      await scene.setFlag("cartographer", "defaultStyle", snapshot(item.data));
  });
  button(defaults, "Clear default", async () => {
    if (win.confirm("Clear the scene default?")) await scene.unsetFlag("cartographer", "defaultStyle");
  });
  const targets = doc.createElement("div");
  targets.className = "cartographer-targets";
  manage.append(targets);
  manage.ontoggle = () => {
    if (!manage.open) return;
    targets.replaceChildren();
    for (const note of scene.notes) {
      const label = doc.createElement("label");
      const check = doc.createElement("input");
      check.type = "checkbox";
      check.value = note.id;
      label.append(check, note.label + " (" + note.x + ", " + note.y + ")");
      targets.append(label);
    }
  };
  const bulk = doc.createElement("div");
  bulk.className = "cartographer-row";
  manage.append(bulk);
  button(bulk, "Select all", () => {
    const boxes = [...targets.querySelectorAll("input")];
    const on = boxes.some(b => !b.checked);
    for (const b of boxes) b.checked = on;
  });
  button(bulk, "Apply preset to selection", async () => {
    const item = selected();
    const ids = [...targets.querySelectorAll(":checked")].map(b => b.value);
    if (!ids.length || !win.confirm("Apply “" + item.name + "” to " + ids.length + " notes now?")) return;
    const changes = batch(ids.map(id => scene.notes.get(id)), item.data, game.user);
    const updated = await scene.updateEmbeddedDocuments("Note", changes);
    ui.notifications.info("Notes updated: " + updated.length + " / " + changes.length);
  });
}
