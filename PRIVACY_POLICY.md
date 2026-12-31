# Privacy policy

Last updated: 31-12-2026

ResuVue is a free and open source software (FOSS) web application for creating résumés and CVs.
This privacy policy explains what data it handles and how.

## Summary

- ResuVue comes in two versions. The **browser-only** version, published on GitHub Pages, has no
  accounts and keeps what you enter in your browser.
- The **self-hosted** version needs an account and stores what you enter in a PostgreSQL database on
  the server that runs it.
- ResuVue contains no analytics, advertising or tracking and sends your résumés to no other service.
- Your résumé is shared only when you download it and send it to someone.

## Who holds your data

**Browser only**: you do. Your résumés are not uploaded, so nobody else holds them. GitHub serves the
page's files and may log your IP address, as described in the
[GitHub Privacy Statement](https://docs.github.com/en/site-policy/privacy-policies/github-privacy-statement).
Anyone who can use your browser can open your résumés.

Browsers keep data separate for each web address and every GitHub Pages site of one account has the same
one: `asptechinc.github.io`. Any other site published at that address could therefore read the résumés
in your browser. Only ASPTechnologies Incorporation can publish there. If you use a copy that someone
else hosts on GitHub Pages, the same goes for their address. To avoid this, host ResuVue at a separate
address.

**Self-hosted**: anyone can host ResuVue. Whoever runs the server you use controls its database and is responsible
for the data in it. If you host ResuVue yourself, that is you.

## Data we process

Both versions store résumé content and versions. Account details and sessions exist only in the
self-hosted version.

- **Account details**: your email address and a scrypt hash of your password. The password itself is
  not stored. You can change the password under **Settings**. Your email address is used only to sign in;
  ResuVue sends no email.
- **Résumé content**: everything you type into a résumé, such as your name, contact details, work
  history, education and skills.
- **Versions**: copies of a résumé that you save and one made automatically before you restore
  another.
- **Sessions**: a record that you are signed in, which stops working after 30 days. Under **Settings** you can
  end the ones on other devices; changing your password does so too.

A résumé can reveal sensitive information. Include only what you are happy for an employer to read.

## Cookies and browser storage

The browser-only version sets no cookies. It keeps your résumés and their versions in your browser's
local storage.

The self-hosted version sets one cookie, `resuvue_session`, which keeps you signed in.

In both, your browser remembers which theme you chose and whether you turned on automatic updates. When
they are on, ResuVue asks the site or server you opened it from for a new version once an hour. It
sends nothing about you. None of this is used for
tracking.

A self-hosted server uses your IP address, in memory only, to limit repeated sign-in attempts. Whoever runs the
server may keep separate logs.

## Exports

Downloading a résumé as a PDF or JSON file or a backup of all of them creates a copy on your device. ResuVue has no control over that file
once you save or share it.

You can give a backup a password, which encrypts it in your browser (AES-256). The password is neither
stored nor sent anywhere, so a backup whose password is lost cannot be opened. Backups without a password
and PDF and JSON files can be read by anyone who gets hold of them.

## Data retention and deletion

- Deleting a résumé deletes all of its versions.
- Browser only: clearing the browser's data for the site deletes everything. Your browser may also do
  this itself after a long time without a visit.
- Self-hosted: deleting your account, under **Settings**, deletes everything in it at once.

Whoever runs a server may have database backups that keep deleted data for longer.

## Children

ResuVue is a general-purpose résumé builder and is not aimed at children.

## Open source transparency

You can inspect the source code to verify how data is handled because ResuVue is FOSS:

- Repository: https://github.com/ASPTechInc/ResuVue

## Changes to this policy

This policy may be updated over time to reflect changes to ResuVue. The latest version is always
kept in the official repository.

## Contact

For privacy questions or concerns, open an issue at
https://github.com/ASPTechInc/ResuVue/issues (please do not include your personal data in it).
