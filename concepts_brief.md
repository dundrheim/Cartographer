# Cartographer

* **Author** — dundrheim
* **Date** — 2026-12-23
* **Status** — Concept, technical safeguards and visual direction approved after independent review.

## Overview

Cartographer lets a Foundry VTT GM style journal pins directly in NoteConfig. A GM can mark a district with its name alone or give every safehouse a matching icon. Players should see and open exactly the notes their native Foundry session permits. Every visible pin should remain usable if the module is disabled.

## Analysis

### Blocker — Persistent labels and access

In Foundry 14.371, a blank note can inherit its page name, journal name or a localized placeholder (`client/documents/note.mjs`, lines 114–115). A GM may unintentionally make that name permanent. Show the actual label and its source in the preview. Require explicit text before enabling persistent labels.

Attach the decoration and click area to the native note. Let Foundry govern visibility and journal access through changes in permissions, level, vision and layer state. If the module cannot establish native visibility, suppress the decoration. The native tooltip has its own hover and highlight rules, and the note's update handler lists no Cartographer flags (`client/canvas/placeables/note.mjs`, lines 224–235 and 284–295). Verify that a change to flags alone refreshes the style and that native refreshes never leave duplicate labels or stale click areas.

### Major — A reusable style must work with different content

District hides the icon and displays a persistent label. A preset cannot supply text. Two complementary measures preserve an accessible target.

* **Preliminary action.** Check permissions and validate each destination's resulting appearance before writing. Reject blank, hidden, hover-only or fully transparent text when it is the only target. Stop the entire batch and identify corrections to the GM. One incompatible note can delay the batch.
* **Beforehand cushioning.** Keep a usable native icon and size. Hide the icon locally only once a visible note has a working text target. Restore native behavior if rendering fails. This adds a fallback path to test with missing assets, reload and module deactivation.

### Major — Editing, persistence and recovery

Keep the live sample above compact icon, label and scale controls. Reuse native theme colors, icon and font choices, and the file picker. Offer searchable thumbnails, shape buttons, colors and paired sliders and numeric inputs. Load thumbnails on demand and ignore late responses after cancellation or a new selection.

Keep edits local until submit. Cancel discards the note draft. Separate shared preset writes and bulk actions from the draft, showing the destination count before confirmation. Define reset precisely. A proposed “Remove Cartographer effects” action clears module presentation overrides in the draft while retaining native fields. Disabling the module leaves saved native edits in place.

Use native fields for texture source and tint, size, text, font family and size, anchor and text color. Store additional presentation values under `flags.cartographer`. Use one list of allowed style fields for presets, paste, defaults and batch updates. Exclude text, journal and page IDs, position, visibility, permissions and unrelated flags. Leave unstyled notes untouched.

Copy preset values onto notes so later preset changes cannot affect them. Copy the scene default too, so deletion never breaks future creation. Seed a new world catalog once, preserving deliberate deletions. Define how to handle conflicting GM edits and unknown saved versions before overwriting shared data. After a failed batch, verify persisted results and report counts and reasons without logging journal data.

### Major — Zoom and rendering cost

Share layout calculations between preview and canvas. Map Scale follows scene zoom. Screen Scale keeps the marker at a constant screen size per client. Explain both in the selector and identify the sample zoom. Update local transforms, reuse rendered assets and dispose of them when the note leaves the canvas. Measure frame time and memory against native notes in a dense scene. Zoom and pan should cause zero document writes or scene rebuilds.

## Goals vs. Non-Goals

* **Icons** — Size, tint, opacity, rotation, outline, shadow and transparent, round, square or rounded backgrounds with adjustable color and opacity.
* **Labels** — Custom text, family, size, weight, color, opacity, stroke, shadow, background, anchor, gap and always, hover or hidden display within native visibility.
* **Shared styles** — A GM-managed world setting seeded with Institution, Threat, Investigation, Safehouse, Point of Interest and District. Support creation from a pin, editing, duplication, renaming, deletion, copying, pasting and applying to selected notes in one scene update. Scene defaults affect new notes only.
* **Excluded** — External dependencies, a separate marker store, a map editor and changes to Foundry core or system files.

## Alternatives Weighed

* A separate overlay with its own access rules could drift from native permissions and leave hidden targets interactive.
* Clearing the native icon to create District would remove the fallback when Cartographer is disabled.
* Linking existing notes to live presets would let a catalog edit silently change scenes already prepared for play.

## Key Decisions & Staging for Next Steps

Apply the approved safeguards below to each stage. Implementation awaits design review.

1. Prove a single District note on build 14.371. Verify creation, edit, cancel, reload, flags-only updates, hover, hit testing, disposal, permission changes and journal opening as GM and player. Disable and re-enable the module and check native fallback.
2. Test style boundaries, reset, scale math and permissions locally. Compare fonts, images, preview and canvas across two clients at different zoom levels. Check pan, module coexistence, performance and console errors.
3. Exercise presets, conflicting edits, scene defaults and failed batches on disposable development data. Measure payload size and update time for a representative selection. Check that unrelated fields survive.

Install by symlink only and use native module management, preserving other settings. Avoid interrupting live play. Never edit the live database. Record unobserved cases separately.

All seven reviewers completed the brainstorm — design, codebase details, zoom out, comprehension, implementation readiness, structural and inventive catalyst. The findings draw on document review and local source inspection. Runtime checks remain pending.

## Approved safeguards

* Require explicit nonblank note text for permanent labels. Show the inherited source when text is blank. Keep native hover and the icon available until a valid text-only style can be shown. An incompatible scene default should leave a new note functional and notify the creator.
* Preflight the full selection and report incompatible targets before submitting any update. Store a snapshot as the scene default. Restore module defaults without clearing native content or links.
* Keep native iconSize as the baseline. Store a visual size override when applying styles so bulk changes cannot extend vision tolerance. Never change native size on zoom.

## Appearance direction

The native 480 px sheet already contains four field groups. Adding all controls in sequence would push the preview out of view and duplicate existing inputs.

* **Product** — A GM adjusts a journal pin while looking at its appearance.
* **Character** — Precise, quiet, legible.
* **World** — A cartographic legend inside the current Foundry light or dark theme.
* **Moments** — A fixed preview on a subtle map grid and a searchable gallery of actual icons. Compact categories below reuse native fields.
* **Signature** — Zoom the sample to see the difference between map and screen scale without moving the scene.
