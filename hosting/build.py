#!/usr/bin/env python3
"""Puts the whole site together from what is committed.

  build.py plain <out>             as GitHub Pages serves it today
  build.py new <out> <nginx conf>  for the new address: short names, and saves.js runs first on every page
  build.py forward <out>           for the old address: every page only forwards

hosting/README.md explains the move.
"""
import base64, hashlib, html, json, os, re, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HERE = ROOT / "hosting"
NEW = "https://games.marblehouse.tech"
BASE = "/ghost-in-the-machine"  # where the old address keeps the site
INLINE = re.compile(r"<script(?![^>]*\ssrc\s*=)[^>]*>(.*?)</script\s*>", re.S | re.I)
TAKEN_IN = [p.parent for p in sorted(ROOT.glob("*/game.json"))]  # games with a repo of their own, at the new address only
DATED = re.compile(r"^\d{4}-\d\d-\d\d-")
# Games whose runtime builds code from text, which the other pages are not allowed to do.
EVAL = re.compile(rb"\beval\(|new Function\(|\bFunction\(")


def index(out: Path, *how: str) -> None:
    subprocess.run([sys.executable, str(ROOT / "scripts/build-index.py"), str(out), *how], check=True)


def plain(out: Path) -> None:
    out.mkdir(parents=True, exist_ok=True)
    for dist in sorted(ROOT.glob("nights/*/dist")):
        if (dist / "index.html").is_file():
            shutil.copytree(dist, out / dist.parent.name)
    shutil.copytree(ROOT / "crew", out / "crew", ignore=lambda d, names: ["README.md"] if Path(d) == ROOT / "crew" else [])
    index(out)
    (out / ".nojekyll").touch()


def saves_js() -> str:
    """saves.js, told which keys belong to which game: those that start with the game's own
    name, or with what saves.json says for the few that call themselves something else."""
    names = [d.parent.name[11:] for d in sorted(ROOT.glob("nights/????-??-??-*/dist"))] + [game.name for game in TAKEN_IN]
    starts = {name: [name + ".", name + "-"] for name in names} | json.loads((HERE / "saves.json").read_text())
    games = json.dumps(starts, separators=(",", ":"))
    js, n = re.subn(r"/\*GAMES\*/.*?/\*END\*/", lambda _: games, (HERE / "saves.js").read_text())
    assert n == 1
    return js


def short_names(out: Path) -> None:
    """/2026-12-07-switchyard/ becomes /switchyard/. nginx.conf forwards the dated form."""
    for folder in sorted(out.iterdir()):
        name = DATED.sub("", folder.name)
        if name == folder.name:
            continue
        if name == "saves" or (out / name).exists(): # /saves/ is made later
            sys.exit(f"two pages want the address /{name}/")
        folder.rename(out / name)
    for game in TAKEN_IN:
        shutil.copytree(game / "dist", out / game.name)
    status = out / "crew/status.json"
    status.write_text(re.sub(r'"\.\./\d{4}-\d\d-\d\d-', '"../', status.read_text()))
    index(out, "--front-door")


def new(out: Path, conf: Path) -> None:
    plain(out)
    (out / ".nojekyll").unlink()
    short_names(out)
    hashes, evals = set(), set()
    for page in sorted(out.rglob("*.html")):
        text = page.read_text(encoding="utf-8")
        start = re.search(r"<head(\s[^>]*)?>", text, re.I) or re.search(r"<html[^>]*>", text, re.I)
        if not start:
            sys.exit(f"{page}: no place to put saves.js")
        text = text[:start.end()] + '<script src="/saves.js"></script>' + text[start.end():]
        page.write_text(text, encoding="utf-8")
        for script in INLINE.findall(text):
            hashes.add("'sha256-" + base64.b64encode(hashlib.sha256(script.encode()).digest()).decode() + "'")
    for folder in out.iterdir():
        if folder.is_dir() and any(EVAL.search(f.read_bytes()) for f in folder.rglob("*.*js")):
            evals.add(folder.name)
    front = out / "index.html"
    text, n = re.subn(r"</main>", '<p><a href="/saves/" style="display:inline-block;padding:10px 0">Saved games</a></p></main>', front.read_text())
    assert n == 1
    front.write_text(text)
    (out / "saves.js").write_text(saves_js())
    (out / "saves").mkdir()
    shutil.copy(HERE / "saves.html", out / "saves/index.html")
    shutil.copy(HERE / "saves-page.js", out)
    shutil.copy(HERE / "404.html", out)
    lines = ["# Written by hosting/build.py.", "map $uri $eval_ok {", '    default "";']
    lines += [f"    ~^/{re.escape(name)}/ \"'unsafe-eval'\";" for name in sorted(evals)]
    lines += ["}", "map $uri $inline_ok {", f'    default "{" ".join(sorted(hashes))}";', "}", ""]
    conf.write_text("\n".join(lines))
    # nginx tells browsers a file has changed by its time and size. Give each file a time
    # made from its content, so that a new image only makes them fetch what is new.
    for f in out.rglob("*"):
        if f.is_file():
            t = 1_000_000_000 + int(hashlib.sha256(f.read_bytes()).hexdigest()[:12], 16) % 700_000_000
            os.utime(f, (t, t))


def forward(out: Path) -> None:
    site = out.with_name(out.name + "-plain")
    plain(site)
    page = (HERE / "forward.html").read_text()
    js = saves_js().replace("</", "<\\/")
    pages = sorted(p.relative_to(site).as_posix() for p in site.rglob("*.html"))
    for name in [*pages, "404.html"]:
        to = NEW + "/" + re.sub(r"(^|/)index\.html$", r"\1", "" if name == "404.html" else DATED.sub("", name))
        text = page.replace("__TO__", html.escape(to)).replace("__NEW__", NEW).replace("__BASE__", BASE).replace("__SAVES__", js)
        (out / name).parent.mkdir(parents=True, exist_ok=True)
        (out / name).write_text(text)
    (out / ".nojekyll").touch()
    shutil.rmtree(site)


if __name__ == "__main__":
    what, out = sys.argv[1], Path(sys.argv[2]).resolve()
    if out.exists() and any(out.iterdir()):
        sys.exit(f"{out} is not empty")
    {"plain": plain, "new": lambda o: new(o, Path(sys.argv[3])), "forward": forward}[what](out)
