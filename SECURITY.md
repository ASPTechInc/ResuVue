# Security policy

## Supported versions

Security fixes are made against the latest release and the `main` branch.

## Reporting a vulnerability

If you discover a security issue, please report it privately and responsibly.

Use GitHub's private vulnerability reporting for this repository:
https://github.com/ASPTechInc/ResuVue/security/advisories/new

Please do not open a public GitHub issue for security vulnerabilities.

## Scope

ResuVue is a web application that stores résumés, in a database with user accounts or, on GitHub
Pages, in the browser. They contain personal details such as names, contact information and work
history. The most relevant issues are ones that could expose, change or destroy that data, for
example:

- signing in as someone else or bypassing sign-in
- reading or changing another user's résumés or drafts through the API
- SQL injection, cross-site scripting (XSS) or cross-site request forgery (CSRF)
- malicious résumé content or imported JSON that runs code in the browser, on the server or during
  PDF export
- secrets, such as database credentials, exposed in the repository, logs or responses
- vulnerable dependencies that ResuVue ships or runs on the server

Weaknesses in the way a particular person hosts ResuVue, such as an exposed database port, should
be reported to whoever runs that server.

## What to include

When reporting, include:

- a clear description of the vulnerability
- steps to reproduce it
- the affected version or commit
- potential impact
- any suggested mitigation or fix

Please test only against your installation and accounts and do not include real résumé data.

## Response expectations

We aim to acknowledge valid reports within 5 business days and to provide a
clear remediation plan when possible.

## Disclosure policy

We ask reporters to allow a reasonable time for a fix to be developed and
released before public disclosure. We will coordinate responsibly to avoid
exposing users to unnecessary risk.
