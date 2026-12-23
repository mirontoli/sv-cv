# Changelog

## 4.0 — Released

- Migrated 1,491 words and 345 sentences to UTF-8 JSONL. Preserved source titles on 46 sentences.
- Added bilingual search, expandable notes, sentence browsing, JSONL downloads and kiosk mode in plain HTML, CSS and JavaScript.
- Deployed and verified [sv.chuvash.eu](https://sv.chuvash.eu/) over HTTPS through GitHub Pages from `main` at `/docs`. The site runs independently of SharePoint and Azure Logic Apps.
- Made `main` the only branch and the default. Preserved both legacy histories under `archive/master` and `archive/gh-pages` before deleting the branches.
- Added reusable Python scripts for read-only Graph export, offline verification and JSONL conversion.
- Added a persistent theme switch with dark mode by default and improved Chuvash rendering.
- Removed Azure integration definitions and legacy diagrams from the active tree. Azure and SharePoint were left untouched.

## Earlier versions

Anatoly Mironov launched the dictionary in 2016. Version 2 introduced paired sentences. Version 3 documented automated retrieval from SharePoint. See Versions.md at the archive/master tag and the legacy site at archive/gh-pages.
