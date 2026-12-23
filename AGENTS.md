# Working on sv-cv

- Use the existing checkout. Keep the site in docs and use HTML, CSS and plain JavaScript with no external runtime dependencies.
- Preserve original Swedish and Chuvash text. Never invent translations or silently fill in missing values.
- Validate each edited JSONL line as UTF-8 JSON and check record counts and the diff. Follow the field descriptions in README.md.
- Keep raw backups, credentials, internal metadata and author account details outside the repository.
- The 4.0 migration is complete. Target `main`, the only branch and the default. GitHub Pages publishes `/docs` from it to https://sv.chuvash.eu/. Preserve CNAME, .nojekyll and both archive/master and archive/gh-pages tags.
- Treat docs/data as the maintained dictionary. Use scripts/snapshot.py for offline migration checks and compare staged files before replacing data. Keep migration tools outside docs.
- Leave Azure and SharePoint untouched unless explicitly requested. Never run the live exporter as part of tests or deployment. Obtain explicit approval before retiring services or deleting branches.
