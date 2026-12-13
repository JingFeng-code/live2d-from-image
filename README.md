# Live2D From Image

An Agent Skill for turning character art into a rigged Live2D avatar. Start with a single illustration, separated PNGs or a layered PSD. Export a **Cubism 5 model** (`.moc3`), a **VTube Studio folder** and a **WebGL preview** with [PSD2Live](https://github.com/tsunehimatoi/psd2live).

[Install the skill](#install-the-skill) · [Build a model](#take-one-path-through-the-pipeline) · [Download the demo (MP4)](assets/showcase/live2d-from-image.mp4?raw=true)

## From illustration to rigged model

This 30-second demo follows E-chan through layer separation, alignment, reconstruction and rigging. Turn on sound for the Japanese narration.

https://github.com/user-attachments/assets/22a24743-1f75-4d90-bfab-a8bd09a9202b

<details>
<summary>How we made the demo · English guide to the Japanese narration</summary>

| Time | What to watch for                                                                 |
| ---- | --------------------------------------------------------------------------------- |
| 0:00 | “Hey, mister! ♡” E-chan starts as a still illustration.                           |
| 0:02 | Nano Banana 3 separates the drawing into layers.                                  |
| 0:06 | The layers line up with the source. Look closely at the curls.                    |
| 0:10 | Missing hair gets drawn in behind the visible strands.                            |
| 0:13 | The pieces come back together.                                                    |
| 0:15 | “My hair and ears are so fluffy!” The mesh follows the head turn.                 |
| 0:19 | The rig moves, and the Cubism model and VTube Studio files are ready for testing. |
| 0:22 | The close-up shows how the knees and shirt hem respond to a bow.                  |
| 0:26 | “Look, look! Cute, right?” E-chan shows off her raised paws.                      |
| 0:28 | “Give it a try! ♡” E-chan holds a wink. Only her ears move in the last second.    |

The demo uses extra art for alternate outfits and raised hands, plus manual corrections. We made the Japanese voice separately with [kyoten-voice](https://github.com/shino369/kyoten-skills/tree/main/hooks/kyoten-voice), Drama-3-Japanese and the default `echan` voice. The audio drives the mouth in the second half of the film.

</details>

## Install the skill

Run this in a project where you want to use the skill. Choose your agent in the installer.

```sh
pnpm dlx skills add shino369/live2d-from-image --skill live2d-from-image
```

Alternatively, copy a clean checkout containing [SKILL.md](SKILL.md) into your agent’s skills directory as `live2d-from-image/`. There is one skill in this repository. The scripts also run directly from a clone.

**First prompt**

> Use live2d-from-image on my transparent front view. Keep the original straight eyelids and asymmetrical hairpin. Work locally. Show the layer composite, overlaps and missing surfaces first. Then build a PSD2Live rig, check a nine-pose head turn and a blink during speech, and report what you tested in each export.

## Check the rig in motion

![E-chan turns, blushes and winks in three outfits](assets/showcase/echan.webp)

Check how the hair settles after a head turn, whether the eyelids close during speech and how the sleeves overlap the torso in each outfit.

### Layer alignment

![A six-layer study of E-chan alongside the original illustration](assets/examples/layers.webp)

In this example, the reassembled layers match **99.83% of the original silhouette**. Two layers still contain the same curls. Moving the fringe reveals the duplicate, which a silhouette comparison alone misses.

Already have separated art? Use [NB3 registration](references/nb3-parts.md) to inspect a PSD or PNG folder, align layers and restore visible source pixels. Open the [Parameters panel](references/web-qa-and-video.md#parameter-sliders), hold a head turn and watch what happens to the hair.

## Take one path through the pipeline

The [studio CLI](references/studio.md) connects a single PNG to the exporter, registers split and repaired Nano Banana layers, and checks a finished model against an approved turn. The commands below run from the skill directory. Use fresh output paths.

```sh
pnpm studio build front.png work/first --through /path/to/see-through --python /path/to/its/python --app /path/to/PSD2Live --version 3.10.0 --allow-deformer-renames
```

This path requires a working local See-through environment. Review the recovered layout, facial poses, warnings and physics before using the result. You can reuse the saved PSD when adjusting a rig. For a small account-free example with known layer IDs, run `pnpm fixture work/source` followed by `pnpm studio build work/source/parts.json work/probe --plan examples/studio.json --app /path/to/PSD2Live --allow-deformer-renames`.

| What you have               | Where to start                                                                                                                                                                              |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| One illustration            | [Separate the layers](references/nano-banana-workflow.md). Choose local [See-through](https://github.com/shitagaki-lab/see-through) or obtain permission before sending art to Nano Banana. |
| Registered transparent PNGs | [Import a parts map](references/standalone.md#prepare-one-look) and inspect the composite and overlap mask.                                                                                 |
| A layered PSD or layout     | [Build the rig](references/psd2live-mcp.md) and adapt the [short-ID physics example](examples/post_rig.json).                                                                               |
| An existing export          | [Measure a turn](references/standalone.md#measure-a-turn) and [diagnose the result](references/motion-diagnostics.md).                                                                      |

### Try the tools without an account or artwork

Use Node.js 24+, pnpm 12 and [uv](https://docs.astral.sh/uv/). The first run downloads pinned Python packages. Run these commands from a clean clone in a trusted directory.

```sh
git clone https://github.com/shino369/live2d-from-image.git
cd live2d-from-image
pnpm fixture work/source
pnpm rig register work/source/parts.json work/layers
pnpm rig fit examples/eye-fit.json
pnpm rig swing examples/strand.json
```

The geometric test character should reassemble with `iou: 1` and `rgb_mae: 0`. Inspect `work/layers/composite.png` beside `overlap.png`. Registration expects reviewed coordinates. The fit example converts a measured error into an XY correction. The strand example produces operations for one swing key.

### Exercise the actual exporter

Install [PSD2Live](https://github.com/tsunehimatoi/psd2live/releases) separately. Supply your installation path, its actual version and a new output directory.

```sh
pnpm test:e2e "/path/to/PSD2Live" 3.10.0 work/probe
pnpm l2d validate-moc3 work/probe/rig/export_moc3 --json
```

This test creates disposable inputs, imports them through headless MCP, adds a physics-driven fringe, renders pose sheets and checks the exports. The fixture permits the specific internal deformer ID warnings described in [the export notes](references/standalone.md#export-and-inspect). Normal builds remain strict. You can also [run a real browser check](references/standalone.md#measure-a-turn) with Playwright.

![Pinned ponytail root and measured displacement along the strand](assets/examples/hair-motion.webp)

## What still needs an artist’s eye?

The guides cover [16 rigging concepts](references/rigging-checks.md), [face and hair perspective](references/rig-patterns.md), [mouth and expression transitions](references/polish-playbook.md) and [viewer and video work](references/web-qa-and-video.md). A convincing side view takes iteration. A front view leaves unseen surfaces, wardrobe variations and joint shapes undetermined. Generated studies guide the rig. The original drawing sets the design.

The editable project is `.psd2live`. Runtime output includes `.moc3`, textures, JSON and VTube Studio settings. Cubism Editor `.cmo3` authoring is outside the scope of this skill. Check face tracking, expressions and physics in the target app before delivery. The browser and manifest checks cannot certify desktop playback.

## Development and credits

```sh
pnpm install --frozen-lockfile
pnpm check
```

[CI](.github/workflows/ci.yml) runs formatting, the JavaScript and Python unit suites and an offline registration test on Windows and Linux. The real exporter and browser checks are separate because they need locally installed tools. Keep source artwork, models, logs and API credentials out of commits.

Extracted from [shino369/kyoten-skills](https://github.com/shino369/kyoten-skills/tree/ceef271f61e490814b20ff392351c22cdd38a3ad/skills/creative/live2d-from-image). Distributed under the [MIT license](LICENSE). The seven illustrated studies are included for reference. This repository contains no E-chan model, third-party runtime binaries, model weights or cloud credentials. Check the terms of external tools and the rights to your input and output art separately.
