# Vim Quest

A maze that teaches real Vim motions, at https://games.marblehouse.tech/vim-quest/.
It is made in its own repo, `nvim-trainer`, which is private; only the
built game is here. Change it there, never in `dist/`.

```mermaid
flowchart LR
  A[a commit on main there] -->|take.sh| B[dist/ and commit.txt here] -->|PR and merge| C[the site's image]
```

To take in a newer one, with Node 24 and a GitHub login in git that can read that repo:

```sh
vim-quest/take.sh <full commit id>
```

- `commit.txt` has the commit that `dist/` was built from. The same commit gives the same
  files, so `take.sh` without a commit checks it: `git status` is then clean.
- `game.json` is its card on the front page.
- Saves are `vim-quest.maze` and `vim-quest.levels`.
- Its own CI plays it with a copy of this site's headers. When
  `hosting/security-headers.conf` changes, `vite.config.ts` there has to follow.
