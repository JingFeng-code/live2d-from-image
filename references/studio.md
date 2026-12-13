# Build and check a single look

Run commands from the installed skill with Node 24+, pnpm 12, uv, and PSD2Live. Use new directories for every attempt. Inspect the generated `summary.json` and the full `model/export_report.json`. Status 0 passes the configured checks, 1 indicates a quality or export failure, and 2 indicates invalid input or a failed tool.

## One illustration

Install See-through and confirm its own inference command works on your machine. Point the CLI at that trusted checkout and its Python interpreter. On Windows the interpreter is normally inside `.venv/Scripts`. The first run may download model weights. The local path does not send the illustration to an image service.

```sh
pnpm studio build front.png work/first --through /tools/see-through --python /tools/see-through/.venv/bin/python --app /tools/PSD2Live --version 3.10.0 --allow-deformer-renames
```

The command runs inference, maps the PSD to native pixels, splits combined eye, brow and arm layers at the canvas midpoint, and exports the result. This assumes a front-facing transparent PNG with separated left/right masks. Use `mid_x` in source pixels for off-centre front views. Supply a reviewed parts map for crossed arms or a three-quarter view. Check for a second iris, stray eyelashes, hidden clothing, and a visible neck between the jaw and collar.

Look under `work/first/layers` for the parts and IDs. Copy [the fox profile](../examples/fox.json) and replace its IDs, tags, face rectangle and measurements for your drawing. The profile describes one tested 1024 × 1536 split where a recovered top mask contained ears and a flower pin followed the fringe. Verify the masks before assigning those tags. Reuse the original PSD for another attempt.

```sh
pnpm studio build front.png work/second --psd work/first/split/front.psd --plan my-profile.json --app /tools/PSD2Live --version 3.10.0 --allow-deformer-renames
```

The default expressions need a face, mouth and two sets of eye whites, irises and lashes. A partial split stops with a list of missing tags and leaves the layout available for review. A plan with `"presets": false` skips the built-in expression templates and this preflight for intentionally partial projects. A generated geometric fixture can lose the face and eye whites during diffusion. Use its known parts map below for the repeatable smoke test.

Check `model/poses_full.png` and `model/poses_face.png`, the editable project, and all four export directories. `--allow-deformer-renames` accepts only recognized 64-byte deformer ID warnings. Keep the report. Parameters, drawable IDs and unmatched physics outputs still fail the gate. Individual exporter approximations require visual review. See [export caveats](psd2live-mcp.md#export-targets-losses--validation).

## Tune the rig

The reusable functions are in [studio.py](../scripts/studio.py). Run the [fixture profile](../examples/studio.json) with the generated parts map to inspect its exact post-rig and expression requests.

```sh
pnpm fixture work/source
pnpm studio build work/source/parts.json work/demo --plan examples/studio.json --app /tools/PSD2Live --allow-deformer-renames
```

- **Face and eyes.** For a selected yaw or pitch key, measure the residual in the face's local frame. [Probe each axis independently](motion-diagnostics.md). In `corrections`, set `target` to the layer ID, `axis` to ParamAngleX or ParamAngleY, and `key` to the signed pose value. The two columns of `response` are the XY pixel changes per unit translation. The fit applies half the estimated correction by default. Scale both the eye white and lash consistently when adjusting the aperture. Check far-side iris clipping and the four diagonal corners. Never copy the example response matrix into a different mesh.
- **Hair.** For depth, use separate measured corrections on the rear cap and fringe. For sway, give each independent chain a short, unused parameter ID. `pivot` is normalized to each target. Use `degrees` for rotation, or put a [strand probe](../examples/strand.json) in `strand` to pin roots and weight tips by arc length. The indices must match each target mesh. Use separate chains for different topologies. Recheck the rest pose and speed reversals after remeshing. The profile disables generated hair, creature and simulation modifiers to avoid truncated driver IDs. Add the desired chains explicitly.
- **Draw order.** The default checks back hair behind the neck. Add `order` pairs in back-to-front order. For deliberate foreground locks tag them separately. Set `check_neck` to false only when the overlap is intentional and inspect it in motion.
- **Mouth.** For a single closed line, use `"closed_stroke": {"source":"lip","height":35,"ink":"#802e33","fill":"#bf4756","tongue":"#ff9494"}`. The original line stays intact at rest. Three 4× textures supply the cavity and matching lip arcs. Check jaw clearance. For hand-painted layers use `"mouth": {"closed":"rest","cavity":"inside","tongue":"tongue","fang":"tooth","lower":"lower","upper":"upper"}` instead. Use this paint order with your own IDs. Tongue and fang are optional. Check speech at low openings, blinks and cheek tint.
- **Expressions and outfits.** Override [expression names](../examples/expressions.json) with an `expressions` map from name to parameter values. Keep speech separate. `"outfits":[["shirt","sleeves"],["coat","gloves"]]` switches complete groups on ParamOutfit. The first is the default. Keep the shared body, neck and legs out of those lists. The viewer gives each alternate group a mutually exclusive button. The exported look expressions set only the costume switch. Check the default and each alternate independently. Registration compares the entire input stack, so use single-look maps when measuring visual fidelity.

## NB3 jobs and local replay

Copy [nb3.json](../examples/nb3.json) beside the source. Its three layers are a hair study. Make separate passes for other parts. Each job can request up to six named outputs. Include a `file` on any layer you already have. Supply the approved full-canvas PNG for each `repair.file` to replay a completion too. Use opaque grayscale masks where white selects the completion and black preserves the existing art. Compare registered results with [the illustrated guide](nano-banana-workflow.md).

```sh
pnpm studio nb3 art/job.json work/batch
pnpm studio nb3 art/job.json work/online --adapter /trusted/path/to/nb3-adapter
```

`pnpm studio nb3` without an adapter works offline when all files are supplied. For missing outputs it writes a request and stops. Only `pnpm studio nb3` accepts `--adapter`. Choose a trusted executable for your image service, review the upload scope and confirm the cost before invoking it. There is no bundled cloud client. The CLI calls the executable with one absolute JSON request path and the fresh output directory as its working directory. A split request contains `mode`, `prompt`, `input`, and `outputs` with `file` and `description`. A repair contains `mode`, `input`, `reference`, `mask`, `prompt`, and `output`. Write one full-size transparent PNG per requested path and return zero on success. Credentials stay with the adapter. A repair is composited only inside the mask. Save raw returns for review. The CLI writes a reusable parts map, composite, overlap mask and registration metrics. Use `pnpm rig register` for reviewed crops with explicit origins.

The three-image study ends at registration. Before building, create a complete map in a fresh directory. Copy the reference and approved layers from each pass into it. Give the PNGs distinct names, update each layer's `file`, and combine the layers into one `parts.json` in paint order. Include the body, neck, mouth, and separate left and right eye whites, irises, lashes and brows. Remove duplicate hair and empty backgrounds. Inspect the composite and overlap mask before running the second command.

```sh
pnpm rig register art/complete/parts.json work/review
pnpm studio build art/complete/parts.json work/avatar --app /tools/PSD2Live --allow-deformer-renames
```

## Finished-model regression

Install Chromium once with `pnpm exec playwright install chromium`. Review the first five-pose strip and keep the approved PNG outside the candidate build. These commands exercise the local WebGL export. Use a trusted player and a fixed browser, GPU and viewport across comparisons.

```sh
node e2e/capture.e2e.mjs work/demo/model/export_web ArtMeshFrontHair ParamFringeX work/gold
pnpm studio qa work/demo/model/export_web work/repeat --mesh ArtMeshFrontHair --driver ParamFringeX --baseline work/gold/turns.png
```

Use `--plan examples/check-turn.json` after updating the regions. Rectangles are [left, top, width, height] in the 1600 × 360 strip. RGB mean absolute error runs from 0 to 255. An occluded neck measured only 0.10 across the sheet but 38–44 over three neck regions. Check eyes, elbows and attachment roots similarly. The absolute difference image, trace and candidate strip are under `capture/`.

The CLI audits 240 frames for inversions, area below 5% of baseline, driver saturation, insufficient range, and optional minimum travel in canvas pixels. Set `root_tip` to two vertex indices and `min_relative_motion` to a pixel floor to subtract shared translation. Parent rotation still contributes. Measure one mesh and driver per call. A clean comparison proves consistency only for the poses tested. Repeat with native tracking in the target host.

## Articulation checks

- **Torso.** Turn the shoulder line with body yaw, compress the far side and keep the pelvis quieter. Test the same turn with hands raised and lowered. Hide the forearms once to inspect the upper arms and elbow overlap.
- **Knees and hem.** Use [the downward-pitch gate and shared cloth field](standalone.md#keep-secondary-motion-coherent). Keep both knees straight while looking level. Give the hem front and back the same pivot in canvas coordinates, converted to each mesh’s own bounds. Drive the chain with body yaw and roll. Hold still after a reversal and check that both sides settle together.
- **Ears.** Extend both roots beneath the crown. Bind them to the head before adding local rotation. Test far-ear opacity separately from foreshortening. A fox ear may need less fading than a human ear.
- **Tail.** Anchor behind the hip and weight motion along the curl. A bottom-up tail needs its root at the pelvis even when the canvas Y coordinate decreases toward the tip. Inspect the hem overlap and tip travel during reversals. Compare stillness at rest with a held turn.
