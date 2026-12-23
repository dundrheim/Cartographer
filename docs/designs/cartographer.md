# Cartographer
Author — dundrheim

## Overview and goals
A GM needs to distinguish sites at a glance and label districts without losing the ability to open a journal. Foundry controls access, interaction, selection, levels and vision. No second marker collection, system dependency or core edits.

## Technical plan
NoteConfig → draft style → shared canvas painter → preview. Submit → native Note and flags → local sprites on each visible Note. Keep the native icon underneath as fallback. Use native text, font, color, anchor and texture controls. Preserve native iconSize as vision baseline with a separate visual size. Expose a searchable gallery and file picker, shape, rotation, opacity, outline, shadow, backgrounds, label spacing, weight and visibility. Screen scale inverts local zoom. Map scale follows the scene.

Require explicit text for permanent labels. District requires permanent visible text. Preserve a native clickable fallback on rendering failure. Removing effects clears presentation overrides only. Cancel discards note edits. Preset management and batch actions explicitly operate independently.

## Alternatives and risks
A separate overlay risks revealing hidden notes. Changing iconSize in batches affects vision tolerance. Linked presets could unexpectedly restyle prepared scenes. Snapshot scene defaults and copied styles. Validate every destination before a batch, reject incompatible selections and preserve links and content. Disable to return to native rendering. Never write directly to world storage.

## Detailed design
Use native ES modules. scripts/style.mjs validates and projects only allowed style fields. scripts/paint.mjs measures and paints icon and label separately with Canvas2D. scripts/main.mjs listens for draw, refresh, update, destroy and canvasPan. Reuse textures on hover and zoom. Invalidate delayed work on redraw. Restore rendering and hit area on reset. scripts/editor.mjs augments the rendered form and synchronizes native fields. Keep changes local until submit. Register world presets at init. Only GM manages the catalog, scene defaults and bulk writes. Check native document permissions. Copy style values only, including texture source and tint, font, text color and anchor plus flags.cartographer.style. Exclude text and all other fields. Apply compatible defaults on creation only. Test sanitized styling and math in Node and rendering in a browser. Verify multiplayer interaction and reload on disposable data. Install via symlink and activate through native management only with a suitable GM session.

### Storage and validation
Version 1 is a flat style object. The numeric ranges, color defaults and enums in scripts/style.mjs are the canonical schema. Accept six-digit hex colors and clamp numeric controls. A missing style inherits a scene default on creation. Explicit null skips inheritance. Leave unknown versions untouched. The world catalog stores named snapshots with stable IDs. A scene holds a separate defaultStyle snapshot. Cancel affects only note edits. Confirm independent bulk writes, check GM permission and every destination, then send one embedded update. Report failures without automatic retries.

### Integration
Use renderNoteConfig and a JSON form field. Reject permanent labels without explicit text and text-only styles without permanent legible labels. Use native fallback while waiting on an image and on error. Invalidate stale async results on redraw. Center icon at the origin. Offset the label edge by half the visual diameter plus the gap along its anchor axis. Center District. Scale sprites and the click target by 1 / stage zoom for Screen Scale and 1 for Map Scale. Restore the original hit area on removal.

### Acceptance
Run node --test tests/*.test.mjs, then exercise paint, form and lifecycle with a browser fixture. Check cancellation, mixed batch rejection, missing images and zoom. Verify persistence and multiplayer operation separately on a development world. Activate only with authenticated GM access to the intended world, module available in its catalog and no forced interruption.

### Implemented contracts

- `module.json` loads `scripts/main.mjs` and `styles/cartographer.css`. The entry point registers the world setting `cartographer.presets` as an ObjectField containing version 1 and an items array. Each item holds an id, name and data snapshot. Recheck the cached catalog before changes and reload stale lists. Simultaneous server writes are not atomic.
- `scripts/editor.mjs` moves native fieldsets within the same NoteConfig form. Serialize `flags.cartographer.style` through a JSON input. Disable the input for untouched notes. Submit null on explicit reset. Keep all added controls unnamed so native form processing sees only the snapshot and native fields.
- `scripts/presets.mjs` reads current scene notes independently of the canvas selection because PlaceableConfig releases selection during preview. Store `flags.cartographer.defaultStyle` on the scene. Call `updateEmbeddedDocuments("Note", changes)` once per confirmed selection. Server-side failures may require checking individual targets.
- `scripts/main.mjs` tracks the current display container and texture ownership per note. Set native control alpha to zero only after successful painting. Keep its event target and translate hits around its pivot. Restore the prior hit area, alpha and tooltip rendering on cleanup. Only destroy module-owned textures. Native rectangular selection still follows the original note bounds.
- `scripts/paint.mjs` uses one canvas for each visible component. Text wider than 3600 logical pixels is fitted to a bounded surface. The same functions paint the preview and PIXI textures. Native tooltip layout and unstyled fallback use Foundry defaults.
