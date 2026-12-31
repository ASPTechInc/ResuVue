# Contributing to ResuVue

Thanks for your interest in contributing to **ResuVue**!
ResuVue is a free and open source (FOSS) web application and your contributions help make it better
for everyone.

---

## How to contribute

1. **Fork the repository** to your GitHub account.
2. **Clone your fork** to your local machine.
3. **Install dependencies** (Node.js 22.22.1 or newer is required). This also sets up the Git hooks:
   ```bash
   npm install
   ```
4. **Create a new branch** for your work:
   ```bash
   git checkout -b feature/your-feature-name
   ```
5. **Make your changes**. Follow the project's code style (see below).
6. **Run the checks** to make sure nothing is broken (see [Checks](#checks)).
7. **Commit your changes** with clear and descriptive messages.
8. **Push to your fork**:
   ```bash
   git push origin feature/your-feature-name
   ```
9. **Create a pull request** from your fork's branch to the `main` branch of the original
   repository.

---

## Good first issues

New to the project? Issues labelled
[`good first issue`](https://github.com/ASPTechInc/ResuVue/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22)
are small, well-defined tasks that don't need deep knowledge of the codebase. Comment on one to say
you're working on it so nobody duplicates the effort and ask questions in the issue if anything is
unclear.

Maintainers: when filing a good first issue, include which file(s) to look at, what "done" looks
like and how to test it.

---

## Technical stack

- **Frontend**: [Vue.js](https://vuejs.org/)
- **Backend**: [Express.js](https://expressjs.com/) on [Node.js](https://nodejs.org/)
- **Database**: [PostgreSQL](https://www.postgresql.org/) through [Sequelize](https://sequelize.org/)

See the [project structure in the README](/README.md#project-structure) and the
[developer notes](/docs/DEVELOPER_NOTES.md) for how the code is organised and
[Running application](/README.md#running-application) for how to start it.

---

## Code style

- **Formatting**: Prettier formats the code and ESLint checks it; don't format by hand. Markdown is wrapped by hand at
  about 100 characters.
- **FOSS**: Every dependency must have a free and open-source licence. Do not add analytics,
  advertising, tracking or closed-source services.
- **Personal data**: Résumés are personal. Never log their contents and use made-up people in
  tests, screenshots and issues.
- **Résumé format**: Add sections and fields in `shared/src/sections.js` only. The form, API, preview
  and PDF all follow it.
- **Templates**: A change to a template goes in both `shared/src/pdf.js` and `frontend/src/style.css`.
- **Access**: Every API route that reads or writes a résumé must check that it belongs to the
  signed-in user.
- **Database changes**: Never break existing users' data. Change the schema with a migration.
- **Secrets**: Read credentials from environment variables. Never commit a `.env` file.
- **Keep PRs focused**: Small, single-purpose changes are easier to review and safer to merge.

---

## Accessibility

ResuVue should work with a keyboard and a screen reader. When adding or changing UI:

- Use real `<button>`, `<a>` and `<label>` elements and give icon-only buttons an accessible name.
- Offer a keyboard alternative to every drag-and-drop action.
- Don't rely on colour alone, including in the skill heatmap.
- Check the page at 200% zoom and in both light and dark mode.

---

## Checks

Before opening a pull request, run:

```bash
# Everything CI's Verify job checks
npm run verify

# Or one at a time:
npm run format:check   # Prettier (fix with: npm run format)
npm run lint           # ESLint (fix what it can with: npm run lint:fix)
npm run licenses       # Every dependency has a FOSS licence
npm run build          # The version with accounts builds
npm run build:pages    # The GitHub Pages version builds
npm test               # Tests; start the database first with: npm run db

# Also run by CI:
npm run test:e2e       # Both versions in a real browser
npm run test:container # The container image
```

A pre-commit hook lints and formats the files you commit and runs the tests that don't need a
database. A pre-push hook runs `npm run verify`, which needs the database. See [Git hooks](/docs/DEVELOPER_NOTES.md#git-hooks) in the developer notes.

### Tests

| Where            | What                                                              | Runner           |
| ---------------- | ----------------------------------------------------------------- | ---------------- |
| `shared/test/`   | Résumé format, dates, links, timeline and heatmap                 | Node test runner |
| `backend/test/`  | The API against a real PostgreSQL database and the PDF templates  | Node test runner |
| `frontend/test/` | The editor, dashboard, sign-in, browser storage and backups       | Vitest           |
| `test/`          | Documentation links and commands                                  | Node test runner |
| `test/e2e/`      | Both versions in Chromium: main tasks, accessibility, phone width | Playwright       |

Add or update tests when you change what the code does. The backend tests use the `resuvue_test`
database or the one in `TEST_DATABASE_URL`, never `DATABASE_URL`.

---

## Reporting issues

If you find a bug or have a feature request, please
[open an issue](https://github.com/ASPTechInc/ResuVue/issues) and include:

- a clear title and description
- steps to reproduce (for bugs)
- expected vs actual behaviour
- screenshots, recordings or logs if helpful
- your browser and operating system

Please don't post a real résumé; it contains personal information. Report security problems
privately, as described in the [security policy](/SECURITY.md).

---

## Pull request checklist

Before submitting your PR, please ensure:

- [ ] `npm run verify` passes and new logic has tests.
- [ ] No new tracking or proprietary dependency.
- [ ] UI changes work with a keyboard and in light and dark mode.
- [ ] Your PR description clearly explains the change.
- [ ] You kept the scope focused and avoided unrelated edits.

---

## Questions or help

If you have questions or need help setting up the environment, please
[open an issue](https://github.com/ASPTechInc/ResuVue/issues).
