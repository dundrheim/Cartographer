// Run with a local Foundry at /join. Uses a new, unauthenticated browser context.
// The application, hooks, scene and settings are fixtures. All writes stay in memory.
const {chromium} = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM, args: ["--enable-unsafe-swiftshader"]});
  try {
    const page = await browser.newPage({viewport:{width:1440,height:900}});
    const errors = [];
    page.on("console", msg => {if (msg.type()==="error") errors.push(msg.text().slice(0,200));});
    page.on("pageerror", e => errors.push(e.message));
    await page.route("**/modules/cartographer/scripts/*.mjs", async route => {
      const response = await route.fetch();
      const prelude = "const {game,Hooks,canvas,ui,CONFIG}=window.fixture;\n";
      await route.fulfill({response, body: prelude + await response.text()});
    });
    await page.goto((process.env.FOUNDRY_URL || "http://localhost:30000") + "/join");
    await page.waitForFunction(() => window.PIXI && window.foundry?.canvas && game?.world);
    await page.waitForSelector("#join-game-form");
    await page.addStyleTag({url:"/modules/cartographer/styles/cartographer.css"});
    assert.ok(process.env.FOUNDRY_APP, "Set FOUNDRY_APP to resources/app");
    const template = require("node:fs").readFileSync(process.env.FOUNDRY_APP + "/templates/scene/note/config.hbs", "utf8");
    const result = await page.evaluate(async template => {
      const handlers = {}, stage = {scale:{x:1}};
      let catalog;
      const mock = window.fixture = {
        CONFIG:{JournalEntry:{noteIcons:{Book:"icons/svg/book.svg",Eye:"icons/svg/eye.svg"}}},
        game:{user:{isGM:true},journal:new Map(),settings:{
          register(ns,k,o){catalog=o.type.getInitialValue({});},
          get(){return catalog;},set(ns,k,v){catalog=v;}
        }},
        Hooks:{on(k,f){handlers[k]=f;},once(k,f){handlers[k]=f;}},
        canvas:{stage},ui:{notifications:{warn:console.warn,info:console.info,error:console.error}}
      };
      await import("/modules/cartographer/scripts/main.mjs");
      handlers.init();
      const choices = {"":"Custom"};
      for (const [label, path] of Object.entries(mock.CONFIG.JournalEntry.noteIcons)) choices[path] = label;
      const form = document.createElement("form");
      document.body.replaceChildren(form);
      form.className = "application note-config standard-form";
      form.style.cssText = "width:480px;position:fixed;top:10px;left:10px;padding:12px;display:block";
      const src = {flags:{},iconSize:40,texture:{src:"icons/svg/book.svg"},text:"District"};
      {
        const fields = foundry.documents.BaseNote.schema.fields;
        const ctx = {
          fields,source:{...src,fontSize:30,fontFamily:"",textColor:"#ffffff",textAnchor:1},
          icon:{field:new foundry.data.fields.StringField({label:"NOTE.FIELDS.texture.src.label",choices},{name:"icon.selected"}),
            selected:src.texture.src,custom:""},
          fontFamilies:{Signika:"Signika"},textAnchors:{1:"Below"},entries:[],pages:[],selectableLevels:[],
          inputs:{createMultiSelectInput:(_,config)=>foundry.applications.fields.createMultiSelectInput(config)}
        };
        // FilePicker needs a logged-in user even to mount. Substitute the path input only.
        const html = document.createElement("template");
        html.innerHTML=Handlebars.compile(template)(ctx);
        const picker = html.content.querySelector("file-picker");
        if (picker) {
          const path = document.createElement("input");
          path.name = picker.getAttribute("name");
          picker.replaceWith(path);
        }
        form.replaceChildren(html.content);
      }
      const target = {id:"fixture",label:"Test",text:"Test",canUserModify:()=>true};
      let updates = [], sceneDefault;
      const scene = {
        notes:[target],canUserModify:()=>true,
        updateEmbeddedDocuments:async (_,changes)=>updates=changes,
        setFlag:async (_,key,v)=>sceneDefault=v,unsetFlag:async ()=>sceneDefault=null
      };
      scene.notes.get = id=>id===target.id ? target : null;
      const app = {form,isEditable:true,document:{_source:src,parent:scene,label:"District"},setPosition(){}};
      handlers.renderNoteConfig(app,form);
      handlers.renderNoteConfig(app,form);
      const btn = title => [...form.querySelectorAll("button")].find(b=>b.textContent===title);
      btn("Appearance").click();
      const field = form.elements.namedItem("flags.cartographer.style");
      const initial = field.disabled;
      const gallery = form.querySelector(".cartographer-gallery");
      const images = [...gallery.querySelectorAll("img")];
      if (images.length !== 50 || !images[0].src.includes("/cartographer/")) throw Error("Icon library failed");
      await Promise.all(images.map(img => {img.loading = "eager"; return img.decode();}));
      const search = form.querySelector('input[type="search"]');
      search.value = "safehouse";
      search.dispatchEvent(new Event("input"));
      if (gallery.children.length !== 2) throw Error("Icon search failed");
      gallery.lastElementChild.click();
      if (!form.elements.namedItem("icon.selected").value.endsWith("monochrome/safehouse.svg")) throw Error("Selection failed");
      search.value = "";
      search.dispatchEvent(new Event("input"));
      const select = form.querySelector(".cartographer-library select");
      select.value = "book";
      btn("Apply").click();
      await Promise.resolve();
      const parsed = new foundry.applications.ux.FormDataExtended(form).object[field.name];
      if (!parsed?.textOnly) throw Error("District serialization failed");
      const note = new PIXI.Container();
      const control = note.addChild(new PIXI.Container());
      control.pivot.set(20);
      const original = control.hitArea = new PIXI.Rectangle(0,0,40,40);
      const data = {...src,flags:{cartographer:{style:parsed}}};
      note.controlIcon=control;
      note.tooltip=note.addChild(new PIXI.Container());
      note.layer={highlightObjects:false};
      note.document={...data,_source:data,label:src.text};
      handlers.drawNote(note);
      if (control.alpha !== 0 || !control.hitArea.contains(20,20)) throw Error("District target missing");
      parsed.scale="Screen";
      handlers.refreshNote(note);
      stage.scale.x = 2;
      handlers.canvasPan(mock.canvas);
      if (note.children.at(-1).scale.x !== 0.5) throw Error("Screen scale failed");
      handlers.destroyNote(note);
      if (control.hitArea !== original || control.alpha !== 1 || note.children.length !== 2) throw Error("Cleanup failed");
      select.value="eye";
      btn("Apply").click();
      await Promise.resolve();
      const normal=JSON.parse(field.value);
      data.flags.cartographer.style=normal;
      data.texture.src=form.elements.namedItem("icon.selected").value;
      if (!data.texture.src.endsWith("semantic/investigation.svg")) throw Error("Preset icon failed");
      await foundry.canvas.loadTexture(data.texture.src);
      handlers.drawNote(note);
      await new Promise(r=>setTimeout(r,300));
      if (control.alpha !== 0 || note.children.at(-1).children.length !== 2) throw Error("Icon missing "+JSON.stringify([control.alpha,note.children.length,note.children.at(-1).children.length,normal.textOnly,normal.visibility,select.value,field.disabled,form.elements.namedItem("text").value]));
      const layer=note.children.at(-1);
      note.hover=true;
      handlers.refreshNote(note);
      if (layer!==note.children.at(-1) || !layer.children[1].visible) throw Error("Hover failed");
      let flagRefresh = false;
      handlers.updateNote({rendered:true,object:{renderFlags:{set:flags=>flagRefresh=flags.refresh}}},{flags:{cartographer:{style:null}}});
      if (!flagRefresh) throw Error("Flags refresh");
      const many = Array.from({length:100}, () => {
        const n = new PIXI.Container();
        n.controlIcon = n.addChild(new PIXI.Container());
        n.tooltip = n.addChild(new PIXI.Container());
        n.layer = note.layer;
        n.document = {...note.document,flags:{cartographer:{style:parsed}}};
        n.visible = false;
        handlers.drawNote(n);
        return n;
      });
      const sprites = many.map(n=>n.children.at(-1).children[0]);
      const start = performance.now();
      for (let i=0;i<200;i++) {
        stage.scale.x = 0.5 + (i % 10) / 4;
        handlers.canvasPan(mock.canvas);
        handlers.canvasPan(mock.canvas);
      }
      const ms = performance.now()-start;
      if (!many.every((n,i)=>!n.visible && n.children.at(-1).children[0]===sprites[i]))
        throw Error("Zoom rebuilt sprites or changed parent visibility");
      handlers.canvasTearDown();
      if (many.some(n=>n.children.length!==2)) throw Error("Teardown");
      const ctx=form.querySelector("canvas").getContext("2d");
      if (!ctx.getImageData(0,0,880,264).data.some(x=>x)) throw Error("Preview blank");
      btn("Reset").click();
      if (field.value!=="null" || src.flags.cartographer) throw Error("Reset modified source");
      select.value="eye";
      btn("Apply").click();
      await Promise.resolve();
      const manage = form.querySelector(".cartographer-library details");
      manage.open=true;
      await new Promise(r=>setTimeout(r,30));
      const name = manage.querySelector('input[type="text"]');
      const click = async title => {btn(title).click(); await new Promise(r=>setTimeout(r,10));};
      const confirm = window.confirm;
      window.confirm = () => true;
      name.value="Fixture";
      await click("Save as");
      if (catalog.items.length!==7) throw Error("Save failed");
      await click("Duplicate");
      name.value="New name";
      await click("Rename");
      if (catalog.items.at(-1).name!=="New name") throw Error("Rename failed");
      await click("Update");
      await click("Set scene default");
      let created;
      handlers.preCreateNote({parent:{flags:{cartographer:{defaultStyle:sceneDefault}}},flags:{},text:"Demo",updateSource:v=>created=v});
      if (!created?.flags.cartographer.style || created.text) throw Error("Scene default");
      await click("Clear default");
      if (sceneDefault!==null) throw Error("Clear failed");
      await click("Select all");
      await click("Apply preset to selection");
      if (updates.length!==1 || updates[0]._id!=="fixture" || updates[0].text) throw Error("Batch failed");
      await click("Delete");
      select.value=catalog.items.at(-1).id;
      await click("Delete");
      window.confirm=confirm;
      manage.open=false;
      await click("Copy");
      await click("Reset");
      await click("Paste");
      if (JSON.parse(field.value).fill!==normal.fill) throw Error("Paste failed");
      return {ms, initial, panels:form.querySelectorAll(".cartographer").length,presets:select.length,
        version:PIXI.VERSION, modules:game.modules?.size,registered:game.modules?.has("cartographer")};
    }, template);
    console.log(result,errors);
    assert.equal(result.panels,1);
    assert.equal(result.initial,true);
    assert.equal(result.presets,6);
    assert.deepEqual(errors,[]);
    if (process.env.SCREENSHOT) await page.locator(".note-config").screenshot({path:process.env.SCREENSHOT});
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
