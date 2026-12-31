<a id="top"></a>

# ResuVue

<img alt="Logo" src="assets/images/icon.png" width="120" height="120" />

[![Open Source](https://img.shields.io/badge/Open%20Source-MIT%20License-green.svg)](LICENSE)

![Continuous Integration](https://github.com/ASPTechInc/ResuVue/actions/workflows/ci.yml/badge.svg)

## Table of contents

- [Overview](#overview)
- [Features](#features)
- [Future improvements](#future-improvements)
- [Screenshots](#screenshots)
  - [Dark mode](#dark-mode)
  - [Light mode](#light-mode)
- [Project structure](#project-structure)
- [Requirements](#requirements)
- [Running application](#running-application)
  - [Use it online](#use-it-online)
  - [Run in the browser only](#run-in-the-browser-only)
  - [Run with accounts and a database](#run-with-accounts-and-a-database)
  - [Run with Docker Compose](#run-with-docker-compose)
  - [Automatic updates](#automatic-updates)
  - [Run in production without Docker](#run-in-production-without-docker)
- [Publishing on GitHub](#publishing-on-github)
  - [GitHub Pages](#github-pages)
  - [Container image](#container-image)
- [Free and open source](#free-and-open-source)
- [Testing the application](#testing-the-application)
  - [Retaking the screenshots](#retaking-the-screenshots)
- [Data and privacy](#data-and-privacy)
- [Contributing and documentation](#contributing-and-documentation)
- [Licence](#licence)
- [Support](#support)

---

[Go to bottom](#bottom)

## Overview

ResuVue is a full-stack web application that creates professional résumés effortlessly. It is built with Vue.js on the frontend for data binding as well as reactive UI and Express.js on the backend for APIs, routing and data storage. Sequelize is used with PostgreSQL database for saving résumés.

With ResuVue, you can easily design, customise and export your résumé or curriculum vitae (CV) with a clean and intuitive interface. Additionally, ResuVue provides flexible templates, live previews and seamless editing tools to help you highlight your skills and experience with confidence whether you are starting from scratch or refining an existing CV.

Perfect for job seekers, students and professionals alike looking to craft their story.

---

## Features

- Real-time résumé editing with instant visual feedback
- Automatic saving and a warning instead of lost work when the same résumé is open in two tabs
- Eleven standard sections and as many extra ones as you need, each of which can be renamed or hidden
- Export options to PDF, with selectable text, for easy sharing
- User-friendly interface built on modern JavaScript frameworks
- Secure data storage with a reliable backend
- Input data via form
- Choose from three résumé templates (Classic, Modern and Compact) in any accent colour
- Download PDF résumé
- Drag-and-drop sections and entries or move them with buttons
- Version control for résumé drafts, where restoring one can be undone
- Support for JSON résumé schemas: import and export [JSON Resume](https://jsonresume.org) files
- Data visualisation via skill heatmap and timeline
- User authentication: change your password, sign out other devices or delete the account with everything in it
- Sign-up that can be closed on your server
- User dashboard
- Backup and restore of every résumé and version in one `.backup` file, to keep safe or move to another ResuVue, encrypted if you give it a password
- Automatic updates, off until you turn them on and possible to leave out of a build
- Works entirely in the browser on GitHub Pages, without an account or a server
- Self-hosting with one Docker Compose file and a ready-made container image
- Settings page, with a light, dark or system theme
- About page with what's new, privacy policy, licences, source code and a way to report a problem
- Usable by keyboard and on a phone

## Future improvements

Ideas that are not built yet. Help with any of them is welcome; see [CONTRIBUTING.md](CONTRIBUTING.md).

- **Translations** of the interface and of the section headings in a résumé
- **More writing systems** in PDF files, such as Arabic, Chinese and Hebrew, including right-to-left text
- **Offline use**: install the browser-only version as an application that opens without a connection
- **More templates**, typefaces and paper sizes, such as US Letter
- **More export formats**: plain text for application forms and OpenDocument (.odt) for editing
- **Import from other formats**, such as Europass
- **Comparing versions** to see what changed between two drafts
- **Cover letters** that match the design of a résumé
- **Password reset by email** on self-hosted servers that have email set up

---

## Screenshots

### Dark mode

| **Dashboard** | **Résumé editor** | **Templates** | **Live preview** |
| :-: | :-: | :-: | :-: |
| <img src="assets/screenshots/dark-theme/dashboard-screen-dark.png" /> | <img src="assets/screenshots/dark-theme/editor-screen-dark.png" /> | <img src="assets/screenshots/dark-theme/templates-screen-dark.png" /> | <img src="assets/screenshots/dark-theme/preview-screen-dark.png" /> |

| **Sign in** | **Draft versions** | **Skill heatmap** | **Timeline** |
| :-: | :-: | :-: | :-: |
| <img src="assets/screenshots/dark-theme/sign-in-screen-dark.png" /> | <img src="assets/screenshots/dark-theme/drafts-screen-dark.png" /> | <img src="assets/screenshots/dark-theme/skill-heatmap-screen-dark.png" /> | <img src="assets/screenshots/dark-theme/timeline-screen-dark.png" /> |

| **Settings and themes** | **Automatic updates** | **Backup and restore** | **What's new** |
| :-: | :-: | :-: | :-: |
| <img src="assets/screenshots/dark-theme/settings-screen-dark.png" /> | <img src="assets/screenshots/dark-theme/updates-screen-dark.png" /> | <img src="assets/screenshots/dark-theme/backup-screen-dark.png" /> | <img src="assets/screenshots/dark-theme/whats-new-screen-dark.png" /> |

| **About** | **Browser-only version** | **Self-hosting** | **On a phone** |
| :-: | :-: | :-: | :-: |
| <img src="assets/screenshots/dark-theme/about-screen-dark.png" /> | <img src="assets/screenshots/dark-theme/browser-only-screen-dark.png" /> | <img src="assets/screenshots/dark-theme/run-it-on-your-own-server-screen-dark.png" /> | <img src="assets/screenshots/dark-theme/phone-screen-dark.png" /> |

### Light mode

| **Dashboard** | **Résumé editor** | **Templates** | **Live preview** |
| :-: | :-: | :-: | :-: |
| <img src="assets/screenshots/light-theme/dashboard-screen-light.png" /> | <img src="assets/screenshots/light-theme/editor-screen-light.png" /> | <img src="assets/screenshots/light-theme/templates-screen-light.png" /> | <img src="assets/screenshots/light-theme/preview-screen-light.png" /> |

| **Sign in** | **Draft versions** | **Skill heatmap** | **Timeline** |
| :-: | :-: | :-: | :-: |
| <img src="assets/screenshots/light-theme/sign-in-screen-light.png" /> | <img src="assets/screenshots/light-theme/drafts-screen-light.png" /> | <img src="assets/screenshots/light-theme/skill-heatmap-screen-light.png" /> | <img src="assets/screenshots/light-theme/timeline-screen-light.png" /> |

| **Settings and themes** | **Automatic updates** | **Backup and restore** | **What's new** |
| :-: | :-: | :-: | :-: |
| <img src="assets/screenshots/light-theme/settings-screen-light.png" /> | <img src="assets/screenshots/light-theme/updates-screen-light.png" /> | <img src="assets/screenshots/light-theme/backup-screen-light.png" /> | <img src="assets/screenshots/light-theme/whats-new-screen-light.png" /> |

| **About** | **Browser-only version** | **Self-hosting** | **On a phone** |
| :-: | :-: | :-: | :-: |
| <img src="assets/screenshots/light-theme/about-screen-light.png" /> | <img src="assets/screenshots/light-theme/browser-only-screen-light.png" /> | <img src="assets/screenshots/light-theme/run-it-on-your-own-server-screen-light.png" /> | <img src="assets/screenshots/light-theme/phone-screen-light.png" /> |

---

## Project structure

```
frontend/                   Vue.js web interface
  src/pages/                Sign in, dashboard, editor, settings and about
  src/components/           Résumé form, live preview, design, versions, timeline and skill heatmap
  src/useResume.js          Loads a résumé and saves changes automatically
  src/backup.js             Backs up, encrypts and restores every résumé
  src/updates.js            Finds and loads new versions
  src/documents.js          What's new, privacy policy and licences shown under About
  src/resumes.js            Chooses where résumés are kept: the API or the browser
  src/browserStore.js       Keeps résumés in the browser, for GitHub Pages
backend/                    Express.js API
  src/app.js                Middleware, routes and error handling
  src/auth.js               Accounts, passwords and sessions
  src/resumes.js            Résumés, versions and PDF download
  src/pdf.js                Creates PDF files
  src/pdfJobs.js            Runs that outside the main thread, with limits
  src/database.js           Sequelize models
  src/migrations.js         Database schema
shared/                     Résumé format, validation and PDF templates, used by both
docs/DEVELOPER_NOTES.md     Architecture, tooling, dependency upgrades and releases
.github/workflows/pages.yml Publishes the browser-only version to GitHub Pages
.github/workflows/container.yml Publishes the container image
Dockerfile                  The application as a container image
compose.yaml                Runs the image with PostgreSQL
scripts/test_container.sh   Builds the image and checks that it works
scripts/start_db.sh         Starts PostgreSQL in Docker for development
scripts/foss_audit.sh       Fails if an npm dependency is not free/open source
test/                       Tests for the documentation and browser tests in test/e2e/
```

---

## Requirements

To use ResuVue online you only need a web browser. To host it, you only need
[Docker](https://docs.docker.com/get-started/get-docker/) with Compose. To work on the code or run it
without Docker:

- Node.js 22.22.1 or newer
- npm
- PostgreSQL 14 or newer or Docker to run it in a container. Not needed for the browser-only version.

## Running application

ResuVue comes in two versions with the same editor, templates and PDF export:

|                         | Browser only (GitHub Pages) | With accounts (self-hosted)     |
| ----------------------- | --------------------------- | ------------------------------- |
| Needs a server          | No                          | Yes, with Docker or Node.js and PostgreSQL |
| Sign up and sign in     | No                          | Yes                             |
| Résumés are kept in     | Your browser                | The server's database           |
| Same résumés everywhere | No, move them with a backup | Yes, sign in on any device      |

### Use it online

Open **https://asptechinc.github.io/ResuVue/**. There is nothing to install and no account to create.

Your résumés stay in that browser. Clearing its data deletes them and some browsers, such as Safari,
do that themselves when you have not visited for a while. Open a résumé and choose **Export JSON** to
keep a copy of one and **Import JSON** on the dashboard to bring it back. For all of them with their
versions, use **Download backup** and **Restore backup** under **Settings**, on any device.

### Run in the browser only

The quickest way to run ResuVue on your computer. It needs no database and no `.env` file:

```bash
git clone https://github.com/ASPTechInc/ResuVue.git
cd ResuVue
npm install
npm run dev:pages
```

Open http://localhost:5173.

### Run with accounts and a database

```bash
git clone https://github.com/ASPTechInc/ResuVue.git
cd ResuVue
npm install
cp .env.example .env
npm run db    # Starts PostgreSQL in Docker
npm run dev
```

Open http://localhost:5173 and create an account. The page reloads as you change the code. Next time,
only the last two commands are needed. In VS Code, **ResuVue: run application** in the Run and Debug panel
does those two.

To use your PostgreSQL server instead of Docker, create a database, set `DATABASE_URL` in `.env`
and skip `npm run db`. ResuVue creates its tables when it starts.

### Run with Docker Compose

This is the version with accounts, ready to use. It needs neither the source code nor Node.js:

```bash
mkdir resuvue && cd resuvue
curl -fO https://asptechinc.github.io/ResuVue/compose.yaml
docker compose up --detach --wait
```

Open http://localhost:3000 and create an account. Docker downloads ResuVue from
`ghcr.io/asptechinc/resuvue` and starts it with a PostgreSQL database.

| To                              | Run                                                        |
| ------------------------------- | ---------------------------------------------------------- |
| Update to the newest version    | `docker compose pull && docker compose up --detach --wait` |
| See what the server is doing    | `docker compose logs --follow app`                         |
| Back up the database            | `docker compose exec db pg_dump -U resuvue resuvue > resuvue.dump` |
| Stop it and keep the data       | `docker compose down`                                      |
| Delete it **with all its data** | `docker compose down --volumes`                            |

Settings go in a file named `.env` next to `compose.yaml`:

| Setting             | Default   | Meaning                                                           |
| ------------------- | --------- | ----------------------------------------------------------------- |
| `RESUVUE_PORT`      | `3000`    | Port on this computer                                             |
| `RESUVUE_VERSION`   | `latest`  | Image version to run, such as `1.0.0`                             |
| `POSTGRES_PASSWORD` | `resuvue` | Database password: letters and digits, set before the first start |
| `ALLOW_REGISTRATION` | `true`   | `false` stops new people from signing up                          |
| `TRUST_PROXY`       | `0`       | Number of reverse proxies in front of ResuVue                     |
| `COMPOSE_PROFILES`  | none      | `auto-update` installs new versions by itself, see [below](#automatic-updates) |
| `UPDATE_INTERVAL`   | `86400`   | Seconds between those checks                                      |
| `RESUVUE_IMAGE`     | `ghcr.io/asptechinc/resuvue` | Another image, such as your fork's              |

Only your computer can open it at first. To let others in, put a reverse proxy with HTTPS, such as
Caddy or nginx, in front of port 3000 and set `TRUST_PROXY=1`. People can only sign in over HTTPS or on
localhost.

**Close sign-up:** anyone who can open ResuVue can create an account. Once everyone who needs one has it, set
`ALLOW_REGISTRATION=false` and run `docker compose up --detach --wait` again. Existing accounts keep working.

**Moving from the online version:** choose **Download backup** under its **Settings**, then **Restore
backup** under yours.

To build the image from the source code instead of downloading it, run `npm run docker` in a copy of this
repository.

### Automatic updates

Everything here is off until you turn it on.

**In the application:** turn on **Settings → Updates → Update automatically**. ResuVue then checks once an hour
and loads a new version when you go to another page, after saving your work. **Check for updates** does
it once. It only asks the site or server you opened ResuVue from, never GitHub or anyone else.

**On a server:** the application can only load what the server has. To let the server install new versions too,
add this to the `.env` file next to `compose.yaml` and run `docker compose up --detach --wait`:

```bash
COMPOSE_PROFILES=auto-update
```

Once a day this downloads the image again and restarts ResuVue if it changed. The database is kept and
is not updated itself. The updater needs control of Docker, which amounts to full control of the
computer, so turn it on only if you accept that. With `RESUVUE_VERSION` set to an exact version there
is nothing to update to.

**Leave it out:** application stores such as F-Droid and Linux distributions install updates themselves and may
not accept an application that does. This builds ResuVue without the setting and its code:

```bash
RESUVUE_NO_UPDATER=1 npm run build    # or build:pages or docker
```

### Run in production without Docker

This is also the version with accounts. Create `.env` as above, then:

```bash
npm ci
npm run build
NODE_ENV=production npm start
```

The server then serves both the web interface and the API at http://127.0.0.1:3000. Put it behind a
reverse proxy with HTTPS, such as Caddy or nginx and set `TRUST_PROXY=1` in `.env`. With
`NODE_ENV=production` people can only sign in over HTTPS or on localhost.

## Publishing on GitHub

GitHub Pages only serves files and cannot run Express.js or PostgreSQL. The GitHub Container Registry
stores the full application as an image, but does not run it either. So each has its part:

```
push to main ─┬─► GitHub Pages ───────► browser-only version, with compose.yaml and
              │                         instructions under About
              └─► Container Registry ─► image that compose.yaml downloads and runs
                                        on your computer or server
```

### GitHub Pages

To publish from this repository or your fork:

1. On GitHub, open **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Push to `main` or open **Actions → GitHub Pages** and choose **Run workflow**.

The site appears at `https://<username>.github.io/<repository>/` after a minute or two and every push
to `main` updates it. The workflow is [pages.yml](.github/workflows/pages.yml).

To see exactly what will be published, build it and open http://localhost:4173:

```bash
npm run build:pages
npm run preview:pages
```

### Container image

The [container.yml](.github/workflows/container.yml) workflow builds the image, tests it with Docker
Compose and publishes it for Intel/AMD and ARM computers. It needs no passwords or settings:

- a push to `main` publishes `ghcr.io/asptechinc/resuvue:latest`
- a tag such as `v1.0.0` publishes `:1.0.0` and `:1.0`

GitHub may keep a new image private. After the first run, open **Packages → resuvue → Package
settings → Change visibility** on GitHub and choose **Public** or nobody else can download it. For
a fork, set `RESUVUE_IMAGE` or change the image name in `compose.yaml`.

Each image includes a software bill of materials (SBOM) and a record of how it was built:

```bash
docker buildx imagetools inspect ghcr.io/asptechinc/resuvue:latest --format '{{ json .SBOM }}'
```

## Free and open source

- **Yours to use, study, share and change** under the [MIT Licence](LICENSE), with only free/open-source
  dependencies, which CI checks.
- **No lock-in**: résumés are [JSON Resume](https://jsonresume.org) files and one backup file moves
  everything between browsers and servers.
- **No tracking**: no analytics, advertising or requests to third parties.
- **Yours to host**: every part runs on your computer and the image can be built from source.
- **Credit where due**: **About** in the application lists the licences of the software it includes.

## Testing the application

Run the main checks with one command. Start the database first:

```bash
npm run db
npm run verify
```

Then try both versions in a real browser and the container:

```bash
npx playwright install chromium    # Once
npm run test:e2e
npm run test:container             # Needs Docker
```

CI runs all of these on every pull request.

Or run one check at a time:

| Command                    | What it checks                                              | Needs the database |
| -------------------------- | ----------------------------------------------------------- | :----------------: |
| `npm test`                 | Documentation, shared code, frontend and API                |        Yes         |
| `npm run test:quick`       | The same tests without the API                              |         No         |
| `npm test -w backend`      | The API and PDF tests only                                  |        Yes         |
| `npm test -w frontend`     | The editor and browser storage tests only                   |         No         |
| `npm test -w shared`       | The résumé format tests only                                |         No         |
| `npm run test:e2e`         | Both versions in a real browser, with accessibility checks  |        Yes         |
| `npm run test:container`   | The container image with Docker Compose                     | No, it starts one |
| `npm run lint`             | Code problems, with ESLint; `npm run lint:fix` fixes some   |         No         |
| `npm run format:check`     | Formatting, with Prettier; `npm run format` fixes it        |         No         |
| `npm run licenses`         | Every dependency has a free/open-source licence             |         No         |
| `npm run build`            | The version with accounts builds                            |         No         |
| `npm run build:pages`      | The GitHub Pages version builds                             |         No         |
| `npm audit`                | Known vulnerabilities in dependencies                       |         No         |
| `pipx run reuse lint`      | Every file has licensing information (needs [pipx](https://pipx.pypa.io)) | No   |

### Retaking the screenshots

After changing how the application looks, start the database and take the [screenshots](#screenshots) in this
README again:

```bash
npm run db
npm run screenshots
```

This builds the application, opens both versions in a real browser with a made-up résumé and replaces the images
in `assets/screenshots/`. It needs Chromium, as the browser tests do.

## Data and privacy

- **Browser only**: résumés are stored in your browser and are never uploaded.
- **With accounts**: résumés are stored in a PostgreSQL database on the server that runs ResuVue. Only
  you can open the résumés in your account and you can delete it, with everything in it, under
  **Settings**. A résumé contains personal details, so use only a server you trust.
- Neither version contains analytics, advertising or tracking or sends your résumés to another service.

See the [privacy policy](PRIVACY_POLICY.md) for details.

## Contributing and documentation

- [CONTRIBUTING.md](CONTRIBUTING.md): how to set up, check and submit changes
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md): how we treat each other
- [docs/DEVELOPER_NOTES.md](docs/DEVELOPER_NOTES.md): architecture, tooling, dependency upgrades, releases
- [CHANGELOG.md](CHANGELOG.md), [SECURITY.md](SECURITY.md), [PRIVACY_POLICY.md](PRIVACY_POLICY.md)
- [Other FOSS projects](docs/FOSS_PROJECTS.md) by the same developer

## Licence

ResuVue is released under the [MIT Licence](LICENSE).

The project follows the [REUSE specification](https://reuse.software): source files carry SPDX
copyright and licence headers, other files are covered by [REUSE.toml](REUSE.toml) and CI runs
`reuse lint`. Each release includes a CycloneDX software bill of materials (SBOM) listing every
bundled dependency and its licence.

---

## Support

Developed by [**ASPTechnologies Incorporation**](https://github.com/ASPTechInc 'GitHub ASPTechInc').
If you find ResuVue useful,
consider [Supporting the Developer](https://www.buymeacoffee.com/asptechinc).

[!["Buy Me A Coffee"](https://www.buymeacoffee.com/assets/img/custom_images/orange_img.png)](https://buymeacoffee.com/asptechinc)

[Back to top](#top)

<a id="bottom"></a>
