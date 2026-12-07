---
name: anidoodle
description: Code-drawn stills, films, 3D motion graphics, explainers and web animations in 32 styles, with scores, narration and subtitles. Use when asked for an illustration, animation, video or drawing lesson.
metadata:
  created_by: Alex Greenshpun
  license: Apache-2.0
  edition: directory (craft guides only; the rendering engine is a separate install)
---

# anidoodle

Pictures, films and interactive pieces drawn entirely in code, in 2D or in 3D. One pure function
paints every frame; another composes the score and plays it. The same source rebuilds the same
pixels and the same sound on any machine, at any size, at any length.

The engine is the easy half. Work gets thrown away because it had no point, the subject was an
icon of itself, a style was only a palette swap, the music had no form, or the person spent their
patience approving fragments. This edition carries the craft that prevents each of those: every
workflow, the 32 style recipes, anatomy, storytelling, camera, motion and music guides.

## First: is the engine here?

This is the directory edition. It holds the guides, not the engine that renders, checks and
scores the work. Before promising a render, look for the engine once:

```bash
find -L ~/.claude/skills ~/.claude/plugins ~/.codex ~/.grok ~/.agents -maxdepth 9 -path '*anidoodle/engine/tools/scaffold.mjs' 2>/dev/null | head -3
```

Also accept a folder the person names (their own copy of the anidoodle repository).

- **Found.** Read the `SKILL.md` beside that `engine/` folder (the full anidoodle skill) and
  follow it from there: it is this skill plus the engine's commands. Run its tools by that path.
- **Not found.** Tell the person, in one or two lines, that rendering needs the anidoodle engine
  (a free, open-source Node project) and link its install steps:
  https://github.com/alexgreensh/anidoodle#get-started. Do not install, download or fetch anything
  yourself, and do not paste install commands; the link is the instruction. Then offer what works
  without it (below) and carry on with their answer.

**Without the engine you can still:** run the intake and write the brief; write the story in three
sentences, the storyboard and the cue grid; pick and explain a style from its recipe; plan a score
(style, mood per section, motif, form) as data; critique their existing piece against the craft
bar; teach a drawing step by step in words. If they want a quick picture now, you may draw one
still as SVG or canvas code in the chat by the same craft rules, and say plainly that it is a
sketch, not an anidoodle render: no determinism check, no gate, no score.

## Start by asking, then build

Read `references/workflows/start-here.md` and run its intake: one question at a time, only
what the request leaves open, your recommendation first. **What** are they making, in **which
style** (show the gallery sheet `assets/styles.jpg`; the list is `references/styles/INDEX.md`)
or in 3D (one medium per film), what **shape** (1x1, 9x16, 16x9, 4x5 or any W x H), how **long**
(any length; never cap it), what **sound** (silent, a music style and mood, narration), which
**characters**. "You pick" means pick and say why in one line. Write the answers into a short brief before drawing.

## What are you making?

| Making | Read |
|---|---|
| A still: hero, spot, cover, card, poster, a series | Still workflow below, `references/formats.md` |
| A picture that draws itself (timelapse, making-of) | `references/workflows/drawing-process.md` |
| A loop, sticker, animated logo, ambient header | Loop workflow below, `references/formats.md` |
| A story film, any length | Film workflow below, `references/workflows/long-film.md` |
| A 3D film or 3D motion graphics: extruded type, objects, puppets, a camera through space | `references/workflows/three-d.md` |
| An explainer or infographic; a machine that comes apart to explain an idea, in any style | `references/workflows/explainer.md`, `references/workflows/machines.md` |
| A launch or product video, or 2D motion graphics (their screenshots welcome) | `references/workflows/launch-video.md`; one world, one camera: `references/workflows/motion-film.md`; the kit: `references/workflows/launch-video-kit.md`; claims: `references/workflows/facts.md` |
| A film in someone else's brand: their exact elements, logos, fonts, sponsors, an event program | `references/workflows/brand-film.md` (imported and signed off before the first board) |
| Art for a site (hero by a headline, tiles, spots, share card) on its page colour and brand; or a web animation that reacts to the UI | `references/workflows/site-art.md`; `references/workflows/interactive.md` |
| A drawing lesson, or "how do I draw this?" | `references/workflows/teach-drawing.md` |
| A character kept identical in any style (woodcut to toy brick) | `references/workflows/character-consistency.md`, `references/anatomy.md` |
| A style matched from their image | `references/workflows/adapt-a-style.md` |
| A score or soundtrack; or a generated or licensed track cut to the film | `references/music/README.md`; `references/music/generated-tracks.md` |
| Narration, a voice-over, word timing or subtitles | `references/workflows/narration.md` |

- Music: pick a style vocabulary (with the engine, `music.mjs vocab` prints it; deep dives `references/music/styles/music-box.md`, `references/music/styles/lofi-electronic.md`) and mood, sketch the tension arc and motif, compose your own harmony, motif and form (`references/music/compose.md`, craft in `references/music/theory/`). Styles give sound, never notes.
- Sound effects: `references/music/sound-design.md`. Effects only on real direction changes, one riser and one impact per film.
- Habits that save tokens and approvals: `references/working-method.md`.

## The seven laws

1. **Every piece has a point.** A still: one idea, one focal subject, one light. A film: one
   transformation, one payoff, one token that returns. → `references/storytelling.md`
2. **State the realism.** Name the anatomy, the view and the reference you opened, for animals,
   objects and people alike. → `references/realism-and-craft.md`, `references/anatomy.md`
3. **A style is a way of making marks.** Change the medium, the edge and the order of the marks,
   beyond the palette. → `references/styles.md`
4. **Prove the look on ONE still, then build end to end.** After that, gates cost more than they
   save. → `references/working-method.md`
5. **The contract is absolute.** Pure in `(frame, env)` (and the input log, for interactive
   pieces), `rng(seed)` only, no clock, no `ctx.filter`. Nothing generated, with one exception the
   person opts into: narration, in the voice they chose. → `references/determinism-and-contract.md`
6. **Music gets a plan, never an adjective.** A style, a mood per section, the notes as data, then
   measurements. You cannot hear it, so one human listens before it ships. → `references/music/`
7. **One directs, one builds, both write everything down.** When a session degrades, reset; the
   files are the memory. → `references/working-method.md`

## Workflows

**Still.** (1) Say the idea in one sentence; name the focal subject and the light. (2) Open real
reference for anything that exists, and note which. (3) Pick the style and read its recipe in
`references/styles/<id>.md`. (4) Draw in that medium's order. (5) Render at full size, run the
**detail pass** on crops (faces, hands, feet, joins; `references/craft-bar.md`), critique in writing. ✋ **One approval.**
(6) Deliver every size and shape asked for from the same source.

**Loop.** As a still, plus: every motion is periodic over the loop, the subject never stops,
something moves every second. Check the seam (last frame against frame 0). ✋ **One approval, on the moving file.**

**Film.** (1) **The story in three sentences** (setup, transformation, payoff) and the token; for
longer films, a spine plus one line per chapter. If you cannot write it, stop. (2) **The grid**:
a beat is 60 x fps / bpm frames, the bpm from the brief's score; one cue table holds every frame
number. (3) **Real reference** for anything that exists. (4) **ONE look still**, the hardest
frame, critiqued in writing. ✋ **Approval.** (5) **ONE 8-second music sample.** ✋ **Approval.**
(6) **Build the whole film**, with the engine's checks passing on the exact file before anyone sees it.
(7) **A fresh critic reviews, never you** (`references/workflows/review.md`): a new subagent that saw
none of the building returns ranked, timestamped problems and a verdict; 3 rounds at most.
(8) ✋ **Final approval.** Say what you verified and what you cannot. Three approval gates at most.

## The craft bar

The test: would a proud human illustrator ship this, or is it mechanical shape-assembly? The
full table of tells is `references/craft-bar.md` (3D tells: `references/workflows/three-d.md`).
The ones that sink most work: subjects built from ellipses, one style recoloured into another,
things that fade in instead of being drawn, people with rubber joints, and a character drawn
differently from shot to shot. Place every stroke deliberately; never fill an outline with
randomly scattered strokes.

**No dead air** in anything that moves: something visibly changes every second.

## Engine names in these guides

The guides name engine tools (`still.mjs`, `render.mjs`, `gate.mjs`, `ship.mjs`, `music.mjs`,
`narrate.mjs`, `launch.mjs` and others) and engine files (`engine/src/canvas-core/...`). They exist
only where the engine is installed; without it, treat them as the plan for what would be checked.
Camera moves: `references/camera.md`. Seams between scenes: `references/motion-grammar.md`.

## Honest limits

You cannot hear the score or the voice, watch the film move, or use the interactive piece. Every
claim about them comes from a measurement or from a human; say which. A green checkmark is a
claim until you re-run it.
