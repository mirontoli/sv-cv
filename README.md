# sv-cv

**Шӗветле-чӑвашла сӑмахсарӑм**
**Svensk-tjuvasjisk ordbok**

Anatoly Mironov started this Swedish–Chuvash dictionary in 2016 to translate directly between the two languages and preserve meanings that can be lost through an intermediate language.

## Dictionary data

The two UTF-8 JSON Lines files in [docs/data](docs/data) can be read independently of SharePoint. Each line contains one JSON object. Missing fields are omitted. All values are strings except the numeric relativeOrder.

- **words.jsonl** contains Swedish (sv), Chuvash (cv), notes (body), category and author.
- **sentences.jsonl** contains sv, cv, words, comment, source, relativeOrder and author. The source is the title as printed in the source list. Relative order applies within that source. The words field preserves free text.

To contribute, append one object per line to the appropriate file. Include both languages when available, credit the contributor in author and preserve spelling and diacritics. Escape line breaks inside strings as \n. Check permission to publish the text and review the diff before submitting a pull request.

## Development and hosting

Run `python3 -m http.server 3000 --directory docs --bind 127.0.0.1` from the repository root and visit http://127.0.0.1:3000/. No build or package installation is required.

The browser loads both JSONL files once and searches locally. Press / to focus search. Try Swedish and Chuvash words, punctuation, and the Meningar view. Expand rows to read notes. Use Ladda ner to download either dataset.

Open `/?kiosk=true&interval=600` for random words. The interval is in seconds. Use Pausa to pause and Nästa ord to advance.

When changing dictionary data, update the time element in docs/index.html to the latest content change date. The migration uses the latest source modification date.

The [live dictionary](https://sv.chuvash.eu/) remains on gh-pages during migration. After testing the replacement site, configure GitHub Pages to deploy from main, folder /docs. Verify the custom domain, HTTPS and dictionary search before retiring legacy hosting.

## License

See [LICENSE](LICENSE) for the MIT software license. Confirm reuse rights separately for dictionary content and quoted examples.

See [CHANGELOG.md](CHANGELOG.md) for migration history.
