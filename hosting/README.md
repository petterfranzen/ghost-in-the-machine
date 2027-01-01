# The games' own address

The site is moving from GitHub Pages to **https://games.marblehouse.tech**, with the same
paths as before. This folder has what that takes.

| File | What it does |
| --- | --- |
| `build.py` | Puts the site together: `plain` (GitHub Pages today), `new` (in the image) or `forward` (the old address later) |
| `../Dockerfile`, `nginx.conf`, `security-headers.conf` | The image |
| `saves.js`, `saves.html`, `saves-page.js`, `saves.json` | Saves that come along from the old address |
| `forward.html` | What every page at the old address becomes |
| `check.mjs` | Checks all of it in a browser, in CI and by hand |

## The image

`ghcr.io/petterfranzen/ghost-in-the-machine`, built for amd64 and arm64 by the `publish`
job on `main` when everything else is green. Tags: `:sha-<first 7 of the commit>` and
`:live`, the same image. It listens on port 80, answers `GET /healthz` with 200, and runs
with `cap_drop: ALL` plus `CHOWN`, `SETGID` and `SETUID`, and 64 MB.

- Browsers ask for pages and code each time and get a short "not changed". Every file's
  time is made from its content, so a new image does not make them fetch everything again.
- Only inline scripts that are committed may run, and only the games whose runtime needs it
  may use `eval`. `build.py` works out both. HSTS is left to the edge.

## Saves

Browsers keep saves per address, so a game's save stays behind unless it is brought along.

```mermaid
flowchart TD
  O[Old address, any page] -->|all games' saves, after #| N[Same page, new address]
  N --> S[Each save goes on its game's shelf<br>and the address is cleaned]
  S --> G{The game is opened.<br>Does it have a save here?}
  G -->|no| T[The old one becomes its save]
  G -->|the same| P[Play]
  G -->|another one| A[Ask which to play.<br>The other stays on the shelf]
  T --> P
  A --> P
```

- The old address never changes or deletes a save. It sends a copy.
- `saves.js` runs before the game. It takes only keys that belong to a game, and the game
  then checks its save as it always does.
- A shelf is the key `moved.<game>`. It keeps what arrived and what was replaced, so a
  choice can be undone: open the game with `#other-save` at the end of its address.
- No room in the browser: the save stays in the address and is tried again on a reload.
- No storage at all: the game opens without a save, and the old address still has it.
- A save in a link from anywhere but the old address is never taken without asking.
- Nothing after `#` is sent to a server.

A game's keys are those that start with its name (`switchyard.` or `lantern-ice-`).
`saves.json` lists the games that call themselves something else.

## Switching over

1. The new address works: every game opens, and `:live` is what it serves.
2. In `.github/workflows/pages.yml`, set `FORWARD` to `"yes"`. Change the link in the main
   README too. From then on the old address only forwards.
3. After some weeks, turn Pages off. **Saves of anyone who has not opened an old address
   since step 2 are then out of reach**, so keep the forwarding as long as it can be kept.

To go back before step 3, set `FORWARD` to `"no"`. The old saves are still there, as they
were on the day of the move.

## By hand

```sh
docker build -t site .
docker run --rm -d --name site -p 8790:80 site
python3 hosting/build.py plain /tmp/plain
python3 hosting/build.py forward /tmp/forward
node hosting/check.mjs http://127.0.0.1:8790 /tmp/plain /tmp/forward   # needs playwright
```
