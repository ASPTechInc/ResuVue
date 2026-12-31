# Developer notes

## Table of contents

- [Overview](#overview)
- [FOSS and privacy principles](#foss-and-privacy-principles)
- [Architecture](#architecture)
- [Useful commands for developers](#useful-commands-for-developers)
- [Git hooks](#git-hooks)
- [Using a different GitHub account from VS Code](#using-a-different-github-account-from-vs-code)
- [Upgrading dependencies](#upgrading-dependencies)
- [GitHub Pages](#github-pages)
- [Container image](#container-image)
- [Releasing the application](#releasing-the-application)
- [Testing GitHub workflows locally](#testing-github-workflows-locally)
- [Stop tracking files in Git](#stop-tracking-files-in-git)
- [Convert MP4 to GIF](#convert-mp4-to-gif)

---

## Overview

This document describes how ResuVue is put together and the day-to-day tasks needed to work on and
release it. It complements the [README](/README.md) and [CONTRIBUTING](/CONTRIBUTING.md).

The repository is an npm workspace with three packages: `frontend`, `backend` and `shared`. Run npm
commands from the root folder; `-w backend` picks one package.

---

## FOSS and privacy principles

Keep these properties when changing the application; CI enforces the ones marked (CI).

- **No proprietary code** (CI) Every npm dependency must have a free/open-source licence
  (`npm run licenses`).
- **Clear licensing** (CI) Every file declares its copyright and licence (`reuse lint`).
- **No tracking** No analytics, advertising or third-party trackers.
- **Self-hostable** ResuVue must run on Node.js and PostgreSQL alone or in the browser alone,
  without a paid or closed service.
- **Private by default** A résumé is visible only to the user it belongs to.

---

## Architecture

```
Browser: Vue form ──► live preview (HTML)
   │ saves 0.8 s after the last change
   ▼
Express API ──► Sequelize ──► PostgreSQL
   └──► PDF (pdfmake)
```

### Two versions

`npm run build` makes the version above. `npm run build:pages` makes one for GitHub Pages, which has
no API: `browserStore.js` keeps résumés in `localStorage` and makes the PDF in the browser.
`frontend/src/resumes.js` picks one of the two stores from Vite's mode and `BROWSER_ONLY` hides
accounts. Both stores offer the same functions, so a new résumé feature must be added to each. They
share validation and PDF templates.

### Updates

`frontend/src/updates.js` fetches the page it came from and compares the names of the built files, which
contain hashes, so no version file or outside service is involved. It reloads only when the user moves
to another page, because the editor has saved by then. `RESUVUE_NO_UPDATER=1` sets
`import.meta.env.UPDATER` to `false` at build time, which removes the file and its setting.

On a server, the `updater` service in `compose.yaml` pulls the image and replaces the application.

### Documents in the application

The pages under About are made from `CHANGELOG.md`, `PRIVACY_POLICY.md` and `LICENSE` when the frontend
is built (`markdown` in `vite.config.js`), so there is one copy of each. Links in them become text: only
**Source code** and **Report a problem** lead out of the application.

### Résumé format (`shared/`)

A résumé is a [JSON Resume](https://jsonresume.org/schema) document. ResuVue keeps its settings
(template, accent colour, section order and custom sections) in `meta.resuvue`, so an exported file
still works in other JSON Resume tools.

- `sections.js` lists every section, its form fields and how an item is shown. The form, the API's
  validation, the preview and the PDF are all driven by it, so a new field is added in one place.
- `document.js` fills in whatever a document lacks. Old and imported résumés go through it.
- `view.js` turns a document into what a template draws: no blank items, no hidden sections and only
  safe links. The preview and the PDF both use it.
- `validation.js` checks résumés and `pdf.js` lays out the PDF, for the API and the browser store.
- `insights.js` works out the timeline and the skill heatmap. The heatmap counts, per year, the jobs,
  courses and projects that mention a skill or one of its related tools.

### API (`backend/`)

| Route                                               | What it does                                       |
| --------------------------------------------------- | -------------------------------------------------- |
| `POST /api/auth/register`, `/login`, `/logout`      | Accounts and sessions                              |
| `GET /api/auth/options`                             | Whether new accounts are accepted                  |
| `GET`, `DELETE /api/auth/me`                        | The signed-in user; delete the account             |
| `PUT /api/auth/password`                            | Change the password and sign out other devices     |
| `POST /api/auth/logout-others`                      | Sign out other devices                             |
| `GET`, `POST /api/resumes`                          | List résumés; create or import one                 |
| `GET`, `PUT`, `DELETE /api/resumes/:id`             | Read, save, delete                                 |
| `GET /api/resumes/:id/pdf`                          | Download as PDF                                    |
| `GET`, `POST /api/resumes/:id/versions`             | List versions; save one                            |
| `GET /api/resumes/:id/versions/:versionId`          | Read a version, for backups                        |
| `POST /api/resumes/:id/versions/:versionId/restore` | Restore, keeping the current draft as a version    |
| `DELETE /api/resumes/:id/versions/:versionId`       | Delete a version                                   |
| `GET /api/health`                                   | 200 when the server can reach the database         |

- **Sessions**: a random token in an `HttpOnly`, `SameSite=Lax` cookie. The database holds only its
  SHA-256 hash. Passwords are hashed with scrypt.
- **Other sites**: requests that change data are refused when their `Origin` is another host. A
  reverse proxy must therefore pass on the original `Host` header or set `X-Forwarded-Host` with
  `TRUST_PROXY=1`.
- **Two tabs**: every save sends the `revision` it is based on. If the résumé has changed since, the
  API answers 409 instead of overwriting the other tab's work.
- **PDF files**: `backend/src/pdfJobs.js` makes each one in a worker thread with a limit on time and memory,
  one at a time per user and two at once, so that a huge résumé cannot hold up the server.
- **Limits**: 100 résumés for each account, 100 versions for each résumé and 50 MB in all, after which
  only saving works.
- **Backups**: `frontend/src/backup.js` makes and restores them with the routes above, so they work the
  same in both versions. Restored versions get the date of the restore. With a
  password, the whole backup is encrypted in the browser with AES-256-GCM, with a key from PBKDF2.
- **Forgotten passwords**: there is no reset, because ResuVue sends no email. Someone who is still signed in
  needs the old password to set a new one.

### Database

Tables: `users`, `sessions`, `resumes` and `versions`; the last three are deleted with their user.
Migrations in `backend/src/migrations.js` run when the server starts. Never edit one that has been
released; add another.

### Templates

Each template exists twice: in `shared/src/pdf.js` for the PDF and in `frontend/src/style.css`
(`.paper-*`) for the preview. They share content and sizes, but lines can break in slightly different
places and the preview does not show page breaks. The PDF uses Roboto, which covers Latin, Greek and
Cyrillic letters but not, for example, Arabic, Chinese or emoji.

### Environment variables

| Variable            | Default                                      | Meaning                               |
| ------------------- | -------------------------------------------- | ------------------------------------- |
| `DATABASE_URL`      | none, required                               | PostgreSQL connection                 |
| `HOST`, `PORT`      | `127.0.0.1`, `3000`                          | Where the server listens              |
| `TRUST_PROXY`       | `0`                                          | Reverse proxies in front of the server |
| `ALLOW_REGISTRATION` | `true`                                      | `false` closes sign-up                 |
| `NODE_ENV`          | none                                         | `production` allows sign-in over HTTPS or localhost only |
| `TEST_DATABASE_URL` | `resuvue_test` in the `npm run db` container | Database for the backend tests        |

---

## Useful commands for developers

| Command                | What it does                                                  |
| ---------------------- | ------------------------------------------------------------- |
| `npm run db`           | Start PostgreSQL in Docker (`DB_PORT` changes the port)       |
| `npm run dev`          | Run the API and the web interface, reloading on changes       |
| `npm run build`        | Build the frontend into `frontend/dist/`                      |
| `npm run dev:pages`    | Run the browser-only version; needs no database               |
| `npm run build:pages`  | Build it into `frontend/dist-pages/` (`preview:pages` serves it) |
| `npm start`            | Run the API, which also serves the built frontend             |
| `npm test`             | Every test; needs the database                                |
| `npm run test:quick`   | Tests that don't need the database                            |
| `npm run test:e2e`     | Both versions in Chromium, with accessibility checks          |
| `npm run test:container` | Build the image and test it with Docker Compose             |
| `npm run screenshots`  | Retake the README's screenshots from the running application         |
| `npm run docker`       | Build the image from this source and run it with Compose      |
| `npm run lint`         | ESLint (`lint:fix` fixes what it can)                         |
| `npm run format`       | Prettier (`format:check` only checks)                         |
| `npm run licenses`     | Check that every dependency has a FOSS licence                |
| `npm run verify`       | All of the above except the browser and container tests                                        |
| `pipx run reuse lint`  | Check that every file has licensing information               |

---

## Git hooks

`npm install` sets up two [husky](https://typicode.github.io/husky/) hooks:

- **`.husky/pre-commit`** lints and formats the staged files through lint-staged, adds the fixes to
  the commit, then runs the tests that don't need a database. Skip it in an emergency with `git commit --no-verify`.
- **`.husky/pre-push`** runs `npm run verify` on the whole repository, so start the database first
  with `npm run db`. Skip it in an emergency with
  `git push --no-verify`; CI still runs every check.

### Browser tests

`npx playwright install chromium` downloads a browser for `npm run test:e2e`. To use one that is already
installed, set `CHROMIUM_PATH`. Chromium from Snap also needs a temporary folder it may read:

```bash
mkdir -p ~/snap/chromium/common/tmp
TMPDIR=~/snap/chromium/common/tmp CHROMIUM_PATH=/snap/bin/chromium npm run test:e2e
```

Markdown files are not formatted by Prettier (see `.prettierignore`): they are wrapped by hand.

---

## Using a different GitHub account from VS Code

The GitHub CLI (`gh`) and VS Code store their logins separately, so `gh` and Git can use one account while VS Code
stays signed in to another.

1. In your browser, sign in to GitHub as the account that has access to this repository. Then log in with `gh` and make
   Git use that login:

   ```bash
   gh auth login --hostname github.com --git-protocol https --web
   gh auth setup-git
   ```

2. Check the account. The remote should start with `https://github.com/`; with `git@github.com:`, your SSH key decides
   the account instead.

   ```bash
   gh auth status
   git remote -v
   ```

3. Set the commit author for this repository only, because logging in does not change it:

   ```bash
   git config user.name "Your Name"
   git config user.email "you@example.com"
   ```

If Git still uses the wrong account:

- **VS Code supplies a separate login:** add these to your VS Code _user_ settings (not `.vscode/`) and open a new
  terminal. Extensions stay signed in.

  ```json
  "github.gitAuthentication": false,
  "git.terminalAuthentication": false
  ```

- **A token overrides `gh`:** if `gh auth status` mentions `GH_TOKEN` or `GITHUB_TOKEN`, run
  `unset GH_TOKEN GITHUB_TOKEN` and remove it from your shell's startup file.
- **`gh` has several accounts:** choose one with `gh auth switch --user USERNAME`.

---

## Upgrading dependencies

Dependabot opens weekly pull requests for npm packages, container images and GitHub Actions. Actions are pinned to a
commit, because a tag can be moved to other code; Dependabot updates the commit and the version after it. CI tests
them like any other pull request. It does not propose new major versions of PostgreSQL, because those
need people to move their data.

To upgrade by hand:

```bash
npm outdated                          # What has a newer version
npm update                            # Minor and patch versions
npm install <pkg>@latest -w backend   # A new major version; read its release notes first
npm run verify
```

`package.json` has `overrides` for indirect dependencies whose requested versions have security
advisories: `uuid` (used by Sequelize) and `glob` and `minimatch` (used by Vue Test Utils). Remove each one once
`npm audit` is clean without it.

---

## GitHub Pages

The [pages.yml](/.github/workflows/pages.yml) workflow tests, builds and publishes the browser-only
version on every push to `main`. The [README](/README.md#github-pages) explains how to turn it on.

- Asset addresses are relative and routes come after `#`, so the site works under any repository name.
- `localStorage` is shared by every Pages site of the same GitHub account. ResuVue's keys start with
  `resuvue` and other sites under that account could read them, so publish only trusted ones there.
- Changing how résumés are stored must keep existing ones readable: there are no migrations in the
  browser. `useResume.js` passes every résumé it opens through `normaliseDocument`.

---

## Container image

`Dockerfile` builds the frontend and collects the backend's dependencies, then copies only what runs
into a small image that works as an unprivileged user. `compose.yaml` adds PostgreSQL and is written
for people who have nothing else from this repository; `compose.build.yaml` makes it build the local source instead.

- `npm run test:container` starts the image under a separate project name on port 3999 (`TEST_PORT`), so it
  does not disturb a running ResuVue. It tests the updater with a temporary registry on port 5999
  (`TEST_REGISTRY_PORT`). The first build downloads every dependency.
- Moving to a new major version of PostgreSQL needs a dump and restore of people's data, so do it by hand
  and explain it in the release notes.
- VPN applications such as Mullvad can block Docker's networks. If the containers cannot reach each other,
  disconnect or allow local network sharing.

---

## Releasing the application

1. In [CHANGELOG.md](/CHANGELOG.md), add the new version above the others, in this form:

   ```md
   # [v1.1.0](https://github.com/ASPTechInc/ResuVue/tree/v1.1.0) (YYYY-MM-DD)
   ```

2. Set the same version in every `package.json` with
   `npm version 1.1.0 --no-git-tag-version --workspaces --include-workspace-root`.
3. Merge both changes to `main`, then tag that commit:

   ```bash
   git checkout main && git pull
   git tag v1.1.0
   git push origin v1.1.0
   ```

The [release.yml](/.github/workflows/release.yml) workflow checks that the tag is on `main` and
matches `package.json`, runs `npm run verify` and creates a GitHub release with the changelog entry
as its notes. It attaches the application with the frontend already built, a software bill of
materials (SBOM) and the Compose file. The same tag makes container.yml publish the image under that
version. To run the archive: unpack it, create `.env`, then
`npm ci --omit=dev && NODE_ENV=production npm start`.

---

## Testing GitHub workflows locally

[**`act`**](https://github.com/nektos/act) runs your `.github/workflows/` files locally inside
Docker containers, without pushing to GitHub or using Actions minutes.

### Installation

- **macOS (Homebrew)**
  ```bash
  brew install act
  ```
- **Linux**
  ```bash
  curl -s https://raw.githubusercontent.com/nektos/act/master/install.sh | sudo bash
  ```
- **Windows (Chocolatey / Scoop)**
  ```bash
  choco install act
  # or
  scoop install act
  ```

### Add to path

```bash
echo 'export PATH="$HOME/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc
```

### Create hidden files

Create these files in the project root directory.

.secrets

```bash
# Contents of .secrets
GITHUB_TOKEN=<github-personal-access-token>
```

### Add your user to the docker group

```bash
# Add your user to the docker group
sudo usermod -aG docker $USER

# Install 'newgrp' command
sudo apt install util-linux-extra

# Apply the group changes
newgrp docker

# Verify the fix
docker ps
```

> If changes do not take effect, log out and log back in

### Common commands

> Alternatively, the `act` command can be executed as `~/bin/act`

```bash
# List all jobs in the workspace
act -l

# Run the CI job as for a pull request
act pull_request -W .github/workflows/ci.yml

# Run the FOSS audit
act pull_request -W .github/workflows/foss_audit.yml

# Dry run of the release workflow (shows steps without executing them)
act push --secret-file .secrets -n -W .github/workflows/release.yml

# If you get "DNS error" or "Name resolution failure", try host networking:
# act pull_request -W .github/workflows/ci.yml --network host
```

> [!NOTE]
> Given that `act` uses Docker containers to run workflows, you will need **Docker** (or an
> alternative like Podman) installed and running.

---

## Stop tracking files in Git

The command, `git rm -r --cached <name-of-file-or-directory>` will remove the specified file or
folder from Git's index (the staging area) without deleting the actual files from your computer.

> The commands must be executed in the project root directory

```bash
# e.g. stop tracking a dist/ folder that was committed by mistake
# (it is listed in .gitignore because the build regenerates it)

git rm -r --cached dist/

# Commit the change
git commit -m "Stop tracking generated dist/ directory"
```

---

## Convert MP4 to GIF

### Install ffmpeg & gifsicle

- Linux (Ubuntu/Debian): `sudo apt update && sudo apt install ffmpeg gifsicle`
- macOS: `brew install ffmpeg gifsicle`
- Windows: Install via `winget install ffmpeg` or download from [ffmpeg.org](https://ffmpeg.org/).

```bash

ffmpeg -i input.mp4 -vf "fps=15,scale=720:-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse" output.gif

# Lossy compression
gifsicle -O3 --lossy=80 output.gif -o optimised.gif
```

### Insert GIF in README.md

```html
<p align="center">
  <img src="optimised.gif" width="600" alt="Application demo" />
</p>
```
