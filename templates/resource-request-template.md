# Resource Request Flow

Use this before writing a sprite prompt. A sprite request should explain what the asset is for before it explains how the atlas is sliced.

The user does not need to provide this whole form up front. If the user gives a short natural-language request, first capture it with `sprite-intake.ps1`, then fill missing fields with inferred defaults or placeholders.

The flow is:

```text
Resource brief -> runtime contract -> generated asset -> QA -> game integration
```

In `mockup.html`, this is enforced as four steps:

```text
1. Brief
2. Paths
3. Atlas
4. Tool / Review
```

Do not copy or send the generation prompt until all four steps pass.

## 1. Resource Brief

Fill this first.

```text
Resource Request Brief:
- Original user request:
- SpriteMake batch folder:
- Game / concept:
- Scene or screen where this appears:
- Gameplay role:
- Player-readable purpose:
- Visual direction:
- Existing assets or style to match:
- In-game display scale:
- Target file path:
- Generation provider: OpenAI Images API
- Required image model: gpt-image-2.6-sunburst
```

Good answers are concrete:

```text
Game / concept:
- Side-view stealing game with small readable characters.

Scene or screen where this appears:
- Main play lane, drawn over a flat road/floor.

Gameplay role:
- Player and NPC bodies. The game places them by foot contact.

Player-readable purpose:
- The player must instantly read idle, sneak, stealing, and stunned states.

Visual direction:
- Cute, compact, crisp-edged, readable at small size.

Existing assets or style to match:
- Match existing side-view character proportions and outline weight.

In-game display scale:
- Around 96px tall on screen.

Target file path:
- assets/characters/player-atlas.png
```

## 2. Runtime Contract

After the brief is clear, define the technical contract.

```text
Runtime Contract:
- Game project root:
- Target asset path:
- Source/reference path:
- Accepted base path and SHA-256 (character animation):
- Approved single-pose direction references, direction and SHA-256:
- Reference roles: identity / timing-contact phases / layout geometry:
- Asymmetric identity features and approved mirror policy:
- Generation provider: OpenAI Images API
- Required image model: gpt-image-2.6-sunburst
- Asset type:
- Static image or sprite atlas:
- Final canvas size:
- Grid columns:
- Grid rows:
- Cell size:
- Row meanings:
- Column meanings:
- Contact anchor:
- Contact anchor meaning:
- Y-axis baseline or source plane:
- Shared scale and allowed airborne displacement:
- Animation states, exact frame sequences, FPS and loop/non-loop intent:
- Contract references and qa.requiredInputs (batch-relative dependency paths):
- Alpha/background requirement:
```

## 3. Generation Prompt

For animated characters, accept the base first, then approve one single-pose
reference per actual direction before generating states. Use the corresponding
direction reference for identity/facing, a sequence for optional gait timing,
and layout guides for geometry. Do not silently mirror asymmetric features.
Record reference hashes; replacing a reference or regenerating its source row
invalidates dependent QA/reviews even when its filename/frame index is unchanged.

Generated loose rows are intermediate evidence. Repack them into the declared
fixed atlas using a common scale and recorded offsets. Preserve intentional
airborne movement; do not normalize every frame to its own bbox or ground line.

Combine the resource brief with the atlas or asset template.

Every copy-ready generation prompt should include:

```text
Generation Target:
- Provider: OpenAI Images API
- Required image model: gpt-image-2.6-sunburst
- Use gpt-image-2.6-sunburst for image generation or editing.
- Do not silently substitute another image model in API calls. ChatGPT web draws with its own current image model (Images 3.5 as of 2026-12), so record those results as ChatGPT web, not as this API model.
- SpriteMake does not store API keys or call the API directly; this model requirement is guaranteed only by a strict external generation step.
- Codex direct keyless generation may be used for convenience, but its model is not forced or verified as gpt-image-2.6-sunburst.
```

The prompt should answer both:

- What should this feel like in the game?
- How will code slice and place it?

Do not send only the runtime contract unless the visual concept is already obvious from existing art.

## 4. Animation Preview Tool

For animated sprite atlases, create a local HTML animation tool together with the asset request.

Use this rule in requests:

```text
Animation Preview Tool Request:
- Also create a local HTML animation preview/production tool for this asset.
- Copy and adapt the generic SpriteMake animation player template instead of writing a one-off viewer from scratch.
- Tool output path:
- Preview manifest path:
- The tool must load the target PNG through the manifest, play each animation row/frame, expose sheet/animation/palette/FPS/scale controls, and show both an animation stage and the full sprite sheet.
- The tool must draw exact cell grid lines, selected frame bounds, contact anchor, Y-axis baseline/source plane, image size, cell size, alpha bbox, and path metadata.
- The tool must work when opened directly through `file://` by double-clicking the HTML file.
- The tool must auto-load the default manifest on page open.
- If browser `file://` security blocks manifest/image fetch or canvas pixel reads, embed the manifest and current PNG candidates as data URL fallback in the adapted tool.
- When opened through a local HTTP server, prefer project-relative manifest/image paths so regenerated PNG files are read from disk.
- Before handoff, verify in a real browser: `ready: true`, nonblank canvases, no console errors, and alpha bbox is not blocked.
- Use project-relative or user-configurable paths in the tool. Do not hardcode machine-specific source paths.
```

The generic template is:

```text
templates/animation-player-template.html
```

The copyable manifest starter is:

```text
templates/animation-manifest-template.json
```

Expected manifest shape:

```json
{
  "sheets": {
    "players": {
      "label": "Players",
      "image": "../assets/characters/player-atlas.png",
      "grid": { "columns": 4, "rows": 6 },
      "anchor": { "x": 192, "y": 252, "mode": "pixel" },
      "baselineY": 252,
      "defaultScale": 1,
      "animations": {
        "idle": { "row": 0, "frames": [0, 1, 2, 3], "fps": 8, "loop": true }
      }
    }
  }
}
```

Use normalized anchors only when the manifest explicitly says so:

```json
"anchor": { "x": 0.5, "y": 0.875, "mode": "normalized" }
```

## 5. QA

Run `tools/runner/inspect_sprite.py --batch-root <batch> --contract <contract>
--image <candidate> --output <qa-report> [--status <asset-status>]` for automatic
geometry/evidence. It records candidate, contract and dependency fingerprints
and leaves semantic reviews pending. Declare dependencies in `references` and
`qa.requiredInputs`, confined to `source/`, `generated/`, `manifests/`, `qa/`.

For animation enable `reviews.motion.required`; approve motion after playback,
not from duplicates/diffs/seam numbers. Placement review is required for declared
anchor/baseline checks. Walk/run are experimental until semantic motion passes.
The common inspector cannot verify `maximumHaloPixels`; use manual/custom QA.
Changed inputs require new QA and approval. Record `qa.contractSha256`,
`qa.inputChecksums`, and style comparison/reference hashes when declared.

After generation, verify:

- The asset still matches the concept and gameplay role.
- It is readable at the intended in-game scale.
- Canvas/grid/cell sizes match the contract.
- Contact anchor and Y-axis baseline are usable.
- Alpha, bbox, and transparent corners are clean.
- The animation preview tool loads the manifest and PNG.
- The animation preview tool can play every intended row/frame.
- The animation preview tool works by double-clicking the HTML file under `file://`.
- The animation preview tool auto-loads the default sheet and has no browser console errors.
- Alpha bbox display works under `file://` or the tool clearly uses an embedded/data URL fallback to make it work.

## 6. Integration

Only move the asset into the game repo after QA passes.

Keep SpriteMake as the request, prompt, and QA workspace. Keep production game assets in each game project.


