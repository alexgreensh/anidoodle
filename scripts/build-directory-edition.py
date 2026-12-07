#!/usr/bin/env python3
"""Build directory/anidoodle: the text-only edition of anidoodle for Claude's plugin directory.

WHY: the directory accepts only Markdown, text, JSON, YAML and images from a publisher that is
not Verified, with at most 500 KiB of non-image files in all. The full plugin (plugins/anidoodle)
ships the engine (.ts, .mjs, fonts, audio), so it is refused there. This edition carries the
skill's craft guides and points to the engine's own install steps by link.

What it does, from the files tracked in git under skills/anidoodle:
  - copies every reference except the few left out below (each replaced by a short stub that
    links to the full file on GitHub, so no link inside the guides dangles);
  - rewrites a handful of lines that the directory reads as install commands or credential use
    (each rewrite must match exactly once, so a changed source fails the build instead of
    silently shipping the old text);
  - writes SKILL.md, README.md and the gallery sheet from scripts/directory-edition/;
  - writes .claude-plugin/plugin.json from the root manifest, keeping only accepted fields.

Then run scripts/check-directory-edition.py on the result. Idempotent: an in-sync tree gives no diff.
"""
from __future__ import annotations

import json
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "skills" / "anidoodle"
TEMPLATES = ROOT / "scripts" / "directory-edition"
OUT = ROOT / "directory" / "anidoodle"
GH = "https://github.com/alexgreensh/anidoodle/blob/main/skills/anidoodle/references/"

# Left out to fit 500 KiB. Each is engine data or an engine-generated table the engine prints itself.
LEFT_OUT = {
    "references/motion-deck.json": "the card deck that `tools/deck.mjs` deals from (engine data)",
    "references/music/styles/vocabularies.md": "the 21 style vocabularies; with the engine, `node <engine>/tools/music.mjs vocab <style>` prints one",
    "references/backends-and-adapters.md": "how the engine's four backends share one art core (engine internals)",
}

# (file, old, new): lines the directory reads as install commands or credential reads.
REWRITES = [
    ("references/workflows/narration.md",
     "(`brew install whisper-cpp`; the\ntool prints the one-line model download when no model is found)",
     "(see whisper.cpp's own install\ninstructions; the tool says what is missing when no model is found)"),
    ("references/workflows/narration.md", "`pipx install kokoro-tts`", "Kokoro installed by its own instructions"),
    ("references/workflows/narration.md", "`GEMINI_API_KEY` or `GOOGLE_API_KEY`.", "The person's own Gemini key, set as the engine's narration docs say."),
    ("references/workflows/narration.md", "`OPENAI_API_KEY`.", "The person's own OpenAI key, set as the engine's narration docs say."),
    ("references/workflows/narration.md", "`ELEVENLABS_API_KEY`.", "The person's own ElevenLabs key, set as the engine's narration docs say."),
    ("references/workflows/brand-film.md", "# Figma REST (FIGMA_TOKEN)", "# Figma REST (the person's own read-only token)"),
    ("references/workflows/brand-film.md", "and\n   exports it as `FIGMA_TOKEN`.", "and\n   sets it up as the engine's brand docs say."),
    ("references/music/generated-tracks.md", "and their key from their keychain", "and their own key, which they hold"),
    ("references/workflows/launch-video-kit.md", 'install: ["npm install your-product", "your-product init"]', 'install: ["<your install line>", "<your first command>"]'),
    ("references/formats.md", "A still needs a browser only (`npx playwright-core install chromium`).",
     "A still needs a browser only (the engine's install steps set it up)."),
]

# Top-level plugin.json fields kept in the edition: ones Claude Code reads, plus icon and the
# listing-only privacyPolicyUrl. displayName, documentationUrl, supportUrl and termsOfServiceUrl
# drew "unrecognized field" findings on 0.10.1, so they stay out.
KEEP_FIELDS = ["name", "version", "description", "author", "homepage", "repository", "license", "keywords", "privacyPolicyUrl"]


def tracked(prefix: str) -> list[str]:
    out = subprocess.run(["git", "ls-files", prefix], cwd=ROOT, check=True, capture_output=True, text=True).stdout
    return [line for line in out.splitlines() if line]


def stub(rel: str, why: str) -> str:
    name = Path(rel).name
    return (f"# {name} (left out of the directory edition)\n\n"
            f"This file is {why}. It is left out here to keep the edition text only and small.\n\n"
            f"Full file: {GH}{rel.removeprefix('references/')}\n")


def main() -> int:
    if not (SRC / "SKILL.md").is_file():
        print(f"ERROR: no skill at {SRC}", file=sys.stderr)
        return 3
    stage = OUT.with_name(".stage-anidoodle")
    shutil.rmtree(stage, ignore_errors=True)
    skill = stage / "skills" / "anidoodle"

    refs = [p for p in tracked("skills/anidoodle/references") if p.endswith((".md", ".json"))]
    texts: dict[str, str] = {}
    for p in refs:
        rel = p.removeprefix("skills/anidoodle/")
        texts[rel] = (ROOT / p).read_text(encoding="utf-8")
    for rel, why in LEFT_OUT.items():
        if rel not in texts:
            print(f"ERROR: {rel} is listed as left out but is not in the skill any more; update LEFT_OUT", file=sys.stderr)
            return 4
        texts[rel.removesuffix(".json") + (".md" if rel.endswith(".json") else "")] = stub(rel, why)
        if rel.endswith(".json"):
            del texts[rel]
    for rel, old, new in REWRITES:
        n = texts[rel].count(old)
        if n != 1:
            print(f"ERROR: rewrite for {rel} matched {n} times (want 1): {old[:60]!r}. The source changed; update REWRITES.", file=sys.stderr)
            return 5
        texts[rel] = texts[rel].replace(old, new)

    for rel, body in texts.items():
        dest = skill / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(body, encoding="utf-8")

    shutil.copyfile(TEMPLATES / "SKILL.md", skill / "SKILL.md")
    (skill / "assets").mkdir(parents=True, exist_ok=True)
    shutil.copyfile(TEMPLATES / "styles.jpg", skill / "assets" / "styles.jpg")
    shutil.copyfile(TEMPLATES / "README.md", stage / "README.md")
    shutil.copyfile(ROOT / "LICENSE", stage / "LICENSE.txt")

    manifest = json.loads((ROOT / ".claude-plugin" / "plugin.json").read_text(encoding="utf-8"))
    edition = {k: manifest[k] for k in KEEP_FIELDS if k in manifest}
    edition["icon"] = "./.claude-plugin/icon.png"
    (stage / ".claude-plugin").mkdir(parents=True, exist_ok=True)
    (stage / ".claude-plugin" / "plugin.json").write_text(json.dumps(edition, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    shutil.copyfile(ROOT / "assets" / "icon.png", stage / ".claude-plugin" / "icon.png")

    shutil.rmtree(OUT, ignore_errors=True)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    stage.rename(OUT)
    files = [p for p in OUT.rglob("*") if p.is_file()]
    print(f"Built {OUT.relative_to(ROOT)}: {len(files)} files, version {edition['version']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
