#!/usr/bin/env python3
"""Writes the landing page from nights/*/night.json: one card per night with a dist/.

  build-index.py <out>               as GitHub Pages has it, with verdicts
  build-index.py <out> --front-door  for games.marblehouse.tech: also */game.json, names first, short addresses, no verdicts
"""
import datetime
import html
import json
import pathlib
import re
import sys

root = pathlib.Path(__file__).resolve().parent.parent
out = pathlib.Path(sys.argv[1])
front = "--front-door" in sys.argv[2:]
rows = []
cards = list((root / "nights").glob("*/night.json")) + (list(root.glob("*/game.json")) if front else [])
for path in sorted(cards):
    night = json.loads(path.read_text())
    folder = re.sub(r"^\d{4}-\d\d-\d\d-", "", path.parent.name) if front else path.parent.name
    if (out / folder / "index.html").exists():
        rows.append((night["date"], folder, night["language"], night["idea"], night["verdict"]))
rows.sort(reverse=True)

def card(date, folder, language, idea):
    """The name, then what it is. Some ideas start with the name already."""
    name = folder.replace("-", " ").title()
    about = re.sub(rf"^{re.escape(name)}\s*[:\u2014-]\s*", "", idea, flags=re.I).rstrip(".")
    about = about[0].upper() + about[1:] + "."
    day = datetime.date.fromisoformat(date)
    return (f'<li><a href="/{html.escape(folder)}/"><span class="d">{day.day} {day:%b %Y}</span>'
            f'<b class="i">{html.escape(name)}</b><span class="t">{html.escape(about)}</span>'
            f'<span class="l">{html.escape(language)}</span></a></li>')


items = "\n".join(card(d, f, l, i) for d, f, l, i, v in rows) if front else "\n".join(
    f'<li><a href="{html.escape(f)}/"><span class="d">{html.escape(d)}</span>'
    f'<span class="i">{html.escape(i)}</span><span class="l">{html.escape(l)}</span></a>'
    f'<span class="v">{html.escape(v)}</span></li>'
    for d, f, l, i, v in rows
) or "<li>No nights yet. The first one lands after the nightly builder's first run.</li>"

extra = """
.i{font-size:19px;font-weight:600} .t,.l{grid-column:2;font-size:16px}
@media (max-width:559px){a{grid-template-columns:1fr} .t,.l{grid-column:1}}
a:focus-visible{outline:2px solid var(--acc);outline-offset:4px}
""" if front else ""

(out / "index.html").write_text(f"""<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>ghost-in-the-machine</title>
<style>
:root{{--bg:#f4f2ee;--fg:#24222a;--mute:#6d6875;--line:#dcd7cf;--acc:#5b6f8f}}
@media (prefers-color-scheme:dark){{:root{{--bg:#16151a;--fg:#e6e2dc;--mute:#9a94a1;--line:#2c2a31;--acc:#9fb3d6}}}}
body{{margin:0;background:var(--bg);color:var(--fg);font:16px/1.5 system-ui,sans-serif;padding:32px max(16px,env(safe-area-inset-left))}}
main{{max-width:640px;margin:auto}} h1{{font-weight:600;letter-spacing:-.01em}} p{{color:var(--mute)}}
ul{{list-style:none;padding:0}} li{{border-top:1px solid var(--line);padding:14px 0}}
a{{color:inherit;text-decoration:none;display:grid;grid-template-columns:7.5em 1fr;gap:2px 12px}}
a:hover .i{{color:var(--acc)}} .d{{color:var(--mute);font-variant-numeric:tabular-nums}}
.l{{grid-column:2;color:var(--mute);font-size:14px}} .v{{display:block;margin-left:calc(7.5em + 12px);font-size:14px;color:var(--mute)}}{extra}
</style>
<main><h1>ghost-in-the-machine</h1>
<p>A small app each night, in a language and idea not done before.</p>
<ul>{items}</ul></main>""")
