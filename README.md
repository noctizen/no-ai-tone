# no-ai-tone

[简体中文](README-zh-CN.md)

Custom rules for [markdownlint](https://github.com/DavidAnson/markdownlint). They point at layout habits and stock phrases that make Markdown read like unedited AI output, in English and in Chinese (Simplified and Traditional).

Each report is a hint with a position and a reason. You decide what to do.

- **This is not an AI detector.** It flags style and cannot tell who wrote a text. People write this way too.
- It is not made for getting past AI detectors.

## Example

```markdown
## Features

- **Fast**: starts in a second
- **Small**: one file
- **Private**: your notes stay on your disk
- **Simple**: one command

No account, no cloud, no telemetry.

备份的重要性不言而喻。
```

Real output from markdownlint-cli2, wrapped, without the quoted context:

```text
sample.md:3:1 error no-ai-tone-bold-labels Most items of a list start with a bold label
  [4 of 4 items start with a bold label. Write plain sentences, or use a table or headings.]
sample.md:8:1 error no-ai-tone-phrases Formulaic phrase that reads like unedited AI output
  [no-x-no-y: A row of things it does not have is an advertising rhythm. Say what it does.]
sample.md:10:4 error no-ai-tone-phrases Formulaic phrase that reads like unedited AI output
  [goes-without-saying: 说了不言而喻，就不必说；要说，就写出理由。]
```

## Rules

| Rule | Reports | Where it helps |
| --- | --- | --- |
| `no-ai-tone-bold-labels` | Lists of 4 or more items where at least 80% start with a bold label, such as `**Fast**: text` or `**Fast.** text` | Project READMEs of today |
| `no-ai-tone-emoji` | Decorative emoji that open headings or list items, once a file does it 3 times. Marks with a meaning are left alone, such as ✅, ⚠️, ⭐, plain shapes and flags | Some READMEs of today |
| `no-ai-tone-phrases` | Phrases listed in [languages](languages) | `No X, no Y` in READMEs of today. The rest mostly finds text from older chat models and pasted chat answers |

Skipped: code, math, HTML comments and blocks (such as `<div>`), link targets, front matter and blockquotes.

## Quick start

You need Node.js 22 or newer. The package is not on npm yet, so these steps install it from its [GitHub release](https://github.com/noctizen/no-ai-tone/releases).

npm 12 refuses packages from a web address unless the project allows them. Add this line to `.npmrc` next to your `package.json` (create the file if needed) and commit it. It allows the web addresses your own `package.json` lists, not those that other packages bring in:

```ini
allow-remote=root
```

For markdownlint-cli2:

```sh
npm install --save-dev markdownlint-cli2 https://github.com/noctizen/no-ai-tone/releases/download/v0.1.0/no-ai-tone-0.1.0.tgz
```

Put this in `.markdownlint-cli2.jsonc`. It turns on only these rules, not the ones built into markdownlint:

```json
{
  "customRules": ["no-ai-tone"],
  "config": { "default": false, "no-ai-tone": true }
}
```

Then run this, which skips `node_modules`:

```sh
npx markdownlint-cli2 "**/*.md" "#**/node_modules"
```

To turn a single rule off, add for example `"no-ai-tone-emoji": false` to `config`.

Generated changelogs (`* **core:** fix crash`) are reported as bold labels. To skip them, add `"#**/CHANGELOG.md"` to the command, or `--ignore "**/CHANGELOG.md"` for markdownlint-cli.

### markdownlint-cli

Set up `.npmrc` as above and put `{ "default": false, "no-ai-tone": true }` in `.markdownlint.json`, then:

```sh
npm install --save-dev markdownlint-cli https://github.com/noctizen/no-ai-tone/releases/download/v0.1.0/no-ai-tone-0.1.0.tgz
npx markdownlint --rules no-ai-tone --ignore "**/node_modules/**" "**/*.md"
```

**VS Code** (not tested): the [markdownlint extension](https://github.com/DavidAnson/vscode-markdownlint) reads the same `.markdownlint-cli2.jsonc` file, so it should show the hints too.

## Options

These go in `.markdownlint.json`, or in the `config` part of `.markdownlint-cli2.jsonc`:

```json
{
  "default": false,
  "no-ai-tone": true,
  "no-ai-tone-phrases": { "languages": ["en"], "allow": ["lets-dive-in"], "severity": "warning" },
  "no-ai-tone-bold-labels": { "min_items": 6 }
}
```

- `languages`: which language files to use. The default is all of them.
- `allow`: entry ids to ignore. The id is the first word in a report's brackets.
- `min_items`: how long a list must be before it is judged. The default is 4.
- `severity` belongs to markdownlint: with `"warning"`, a report does not fail your build. Tested with 0.42.2.

A misspelled option or id stops with an error. To silence one place, use markdownlint's own comments, for example `<!-- markdownlint-disable-line no-ai-tone-phrases -->`.

## What it finds in project READMEs

Share of files with at least one report, on GitHub READMEs set aside until the rules were final. "New" repositories were created in June and July 2026; "old" ones were last pushed in 2013 to 2018, before ChatGPT. We do not know which of the new files were written with AI. The table shows a change in habits, not a hit rate.

| READMEs | Files | Bold labels | Emoji | Phrases | Any rule |
| --- | ---: | ---: | ---: | ---: | ---: |
| English, new | 442 | 53.6% | 15.6% | 20.8% | 64.3% |
| English, old | 196 | 3.1% | 0% | 1.5% | 4.6% |
| Chinese, new | 397 | 53.9% | 27.7% | 3.0% | 62.0% |
| Chinese, old | 161 | 1.2% | 0% | 1.2% | 2.5% |

Without the `no X, no Y` entries, phrases were found in only 2.0% of the new English files and 0.3% of the Chinese. They do better on chat answers: 18.4% of English and 6.0% of Chinese answers by early ChatGPT, against 1.0% and 0.7% by people ([HC3](https://huggingface.co/datasets/Hello-SimpleAI/HC3) and [HC3-Chinese](https://huggingface.co/datasets/Hello-SimpleAI/HC3-Chinese)). For GPT-4.1 mini it is 3.5% and 1.0% ([WildChat-4.8M](https://huggingface.co/datasets/allenai/WildChat-4.8M)).

## How often it is wrong

Reports per 1,000 non-blank lines, code included, in the documentation of 28 projects at commits before 2022-11-01. The target was 0.5 or less. Chinese files with under 10% Chinese lines were removed first, by a separate step. Then `scripts/measure.mjs` gives these counts. "Held out" projects were not used for tuning at first, but some rule changes followed after their reports had been read.

| Documentation | Lines | Phrases | Emoji | Bold labels |
| --- | ---: | ---: | ---: | ---: |
| English, tuning | 121,088 | 0.07 | 0.14 | 0.31 |
| English, held out | 45,497 | 0.20 | 0 | 0.07 |
| Simplified, tuning | 99,979 | 0.10 | 0.09 | 0.17 |
| Simplified, held out | 52,180 | 0.11 | 0 | 0.02 |
| Traditional, tuning | 23,216 | 0.04 | 0 | 0.09 |
| Traditional, held out | 41,711 | 0.05 | 0 | 0 |

English: rust-lang/book, vuejs/docs, eslint, electron, fastapi, docusaurus; held out prometheus/docs, jekyll, hugoDocs. Simplified: vuejs docs-zh-cn, es6tutorial, advanced-java, ant-design, d2l-zh, apisix; held out advanced-go-programming-book, docker_practice, rust-course. Traditional: rust-tw/book-tw, Learn-Git-in-30-days, reactjs101, automate-with-ansible, docker-tutorial, ipfs-tutorial; held out JuanitoFatas/Guides, pgsql-tw/gitbook-docs, build-web-application-with-golang-zhtw, aszx87410/blog.

## Limits

- A phrase split over two lines, or by a link or code in the middle, is not found.
- Short plain sentences such as `No changes, no commit.` are reported too, because they look the same as advertising lines.
- For Spanish or Portuguese text, where "no" is an everyday word, set `"languages": ["zh"]`. That turns the English phrases off.
- Tested with markdownlint 0.38.0 to 0.42.2.

## Contributing

Adding a phrase or a language means editing one data file, no code: see [CONTRIBUTING.md](CONTRIBUTING.md).

License: [MIT](LICENSE)
