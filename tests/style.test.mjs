import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {seed, batch, style, patch, valid, snapshot, factor, registerIcons, iconRoot} from "../scripts/style.mjs";

const gm = {isGM: true};
const note = {id: "a", text: "Central", entryId: "secret", x: 42, canUserModify: u => u === gm};
const district = seed()[5].data;

test("manifest and six portable presets", () => {
  const manifest = JSON.parse(readFileSync("module.json"));
  assert.equal(manifest.id, "cartographer");
  assert.equal(manifest.compatibility.minimum, "14");
  assert.deepEqual(seed().map(p => p.name), ["Institution","Threat","Investigation","Safehouse","Point of Interest","District"]);
  for (const {data} of seed()) assert.deepEqual(snapshot(JSON.parse(JSON.stringify(data))), data);
});
test("style projection cannot overwrite content, visibility or other flags", () => {
  const input = {...note, ...district, pageId: "secret", global: true, iconSize: 400,
    texture: {...district.texture, scaleX: 12}, flags: {another: {x: 1}}};
  const result = patch(input, note.text);
  assert.deepEqual(Object.keys(result).sort(), ["flags","fontFamily","fontSize","textAnchor","textColor","texture"]);
  assert.deepEqual(Object.keys(result.flags), ["cartographer"]);
  assert.deepEqual(Object.keys(result.texture), ["src","tint"]);
  assert.equal(result.flags.cartographer.style.textOnly, true);
});
test("reject unusable styles and inherited permanent titles", () => {
  assert.throws(() => patch(district, "  "));
  assert.equal(valid(style({textOnly:true}), "A"), false);
  assert.equal(valid(style({opacity:0}), "A"), false);
  assert.equal(valid({...district.style, labelOpacity:0}, "A"), false);
  assert.equal(valid(style(), ""), true);
});
test("preflight is all or nothing and GM only", () => {
  for (const bad of [null, {...note,text:""}, {...note,canUserModify:()=>false},
    {...note,flags:{cartographer:{style:{version:2}}}}]) assert.throws(()=>batch([note,bad],district,gm));
  assert.throws(()=>batch([note],district,{isGM:false}));
  assert.throws(()=>batch([],district,gm));
  const updates = batch([note,{...note,id:"b"}],district,gm);
  assert.deepEqual(updates.map(u => u._id), ["a","b"]);
  updates[0].flags.cartographer.style.size = 100;
  assert.notEqual(updates[1].flags.cartographer.style.size,100);
});
test("bounds, versions and invalid image protocols", () => {
  const s = style({size: 999, blur: -1, edge: "bogus", shadow: NaN,scale:"other"});
  assert.deepEqual([s.size,s.blur,s.edge,s.shadow,s.scale],[256,0,"#c6ac72",4,"Map"]);
  assert.throws(()=>snapshot({...district,style:{version:2}}));
  assert.throws(()=>snapshot({...district,texture:{src:"javascript:x"}}));
});
test("zoom independent of other clients", () => {
  for (const z of [0.25,0.75,1,2,3]) {
    assert.equal(factor({scale:"Screen"},z)*z,1);
    assert.equal(factor({scale:"Map"},z)*z,z);
  }
});

test("hostile flag values cannot inject additional keys or protocols", () => {
  const input = JSON.parse('{"version":1,"__proto__":{"bad":true},"opacity":"1000","box":"url(https://invalid)"}');
  assert.equal(Object.hasOwn(style(input),"__proto__"),false);
  assert.equal(style(input).box,"#17191f");
  assert.equal(style(input).opacity,100);
  assert.throws(()=>snapshot({...district,texture:{src:"java\nscript:x"}}));
});

test("48 bundled SVGs extend the native library and supply the five graphic presets", () => {
  const library = {Eye: "icons/svg/eye.svg"};
  registerIcons(library);
  registerIcons(library);
  assert.equal(library.Eye, "icons/svg/eye.svg");
  const paths = new Set(Object.values(library).filter(path => path.startsWith(iconRoot)));
  assert.equal(paths.size, 48);
  for (const path of paths) assert.match(readFileSync(path.slice("modules/cartographer/".length),"utf8"), /^<svg /);
  for (const {data} of seed().slice(0,5)) assert.ok(paths.has(data.texture.src));
  assert.ok(district.style.textOnly);
});
