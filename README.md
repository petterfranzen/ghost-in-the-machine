# ghost-in-the-machine

Small calm games and toys, built by AI agents. It began as a new app every night
while Petter slept. Now three games are taken further, one iteration at a time:
**Sunhouse**, **Switchyard** and **Honeywatch**. The rest are finished and stay
as they are.

- **Try them:** https://petterfranzen.github.io/ghost-in-the-machine/
- **What is next:** [PROJECTS.md](PROJECTS.md) says how the work goes and what
  comes next for each game.
- **History:** [LOG.md](LOG.md) has the wishes and lessons from the nightly
  builds, and each `nights/<folder>/night.json` has Petter's verdict.
- **Layout:** each `nights/YYYY-MM-DD-<slug>/`, dated by its first night, holds a
  self-contained app with a `README.md`, a `build.sh`, and the built static site
  in `dist/`.
- **Vim Quest** is made in [its own repo](https://github.com/petterfranzen/nvim-trainer);
  [vim-quest/](vim-quest/) holds the built game and the script that takes in a newer one.
- **House rules:** every game is calm and one-handed — sound off until the
  user asks for it, 44 px tap targets, 16 px body/hint/footer text on a phone,
  a `prefers-reduced-motion` variant. Check a built game against them before
  opening a PR:

  ```sh
  node scripts/night-a11y.mjs nights/2026-11-05-songbranch   # or just songbranch
  ```

  It reads `dist/` and nothing else, prints one line per finding and exits
  non-zero when one fails. Its own tests run with
  `node scripts/night-a11y.test.mjs` (a synthetic night with an inline
  `<script>`, and a CSS-only `aria-pressed="true"` that must not fail).
  The static checks (a reduced-motion rule, no
  autoplaying audio, a sound toggle that is not on at load) always run; the
  browser checks need Playwright and a Chromium, and say so and skip when they
  are missing. It is separate from the folder lint that wants every night to
  have `README.md`, `build.sh`, `dist/` and a `LOG.md` row (section 9 #114):
  that one guards the shape of a night folder, this one guards what the night
  does.

Agents work through pull requests, and whoever builds a change does not merge
it. The agent setup lives in
[agent-manager](https://github.com/petterfranzen/agent-manager). Most of the nightly apps were experiments and won't be kept long term; a
keeper gets extracted into its own repo with its history (`git subtree split`).
