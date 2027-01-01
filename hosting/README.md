# The games' own address

The site is moving from GitHub Pages to **https://games.marblehouse.tech**. Each game
has its name as its address there: `/2026-12-07-switchyard/` is `/switchyard/`, and the dated
form forwards. The folders in this repo keep their dates. [Vim Quest](../vim-quest/) is at the
new address only: it was never at the old one. This folder has what the move takes.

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
  O[Old address, any page] -->|a copy of all games' saves, after #| N[Same page, new address]
  N --> G{Any save that is not here<br>and not answered before?}
  G -->|no| P[Play]
  G -->|yes| A[One question, before the game runs:<br>Bring your saved games?]
  A -->|no| P
  A -->|yes| T[They become the saves here.<br>What they replace is set aside]
  T --> P
  F[Front page: Saved games] -->|swap back| T
```

- The old address never changes or deletes a save, and drops any save that came in a link
  to it. It sends only what is in its own storage.
- Nothing from an address is stored before the player says yes, wherever the address came
  from. Until then the saves are only in the address, so they can neither push anything
  aside nor fill the browser. The page says whether they came from the old address.
- An answer is about the games and saves that the page showed, and nothing else. If a save
  here has changed since, a yes changes nothing and the page asks again with what is here now.
- The page's buttons wait a second after they are drawn, so a double tap cannot answer a
  question that was not read.
- If a save came through another tab while the question was open, and was swapped back or
  played on since, a yes leaves it alone. The page then says so and offers the swap.
- A yes changes everything or nothing: with no room, the player is told and all is as it was.
- A save that is replaced goes to `moved.aside.<game>`. "Saved games" on the front page
  lists those and swaps them, in both directions.
- `moved.answered` has short marks of the saves that were answered, so the same one is not
  asked about twice. "Saved games" can forget them.
- A game with only settings in it, such as the sound, is no reason to ask. Its settings come
  with a yes to other saves, unless the game has something here already, and the page says so.
- An address may carry 150,000 characters. A longer one is thrown away unread. If a
  player's own saves are bigger, the old address says so and sends one game at a time.
- No storage at all: the game opens without a save, and the old address still has it.
- Only keys that belong to a game are taken, and the game then checks its save as it always
  does. Nothing after `#` is sent to a server.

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
