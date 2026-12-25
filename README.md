# markdownlint-rule-ai-tone

[简体中文](README.zh-CN.md)

Custom rules for [markdownlint](https://github.com/DavidAnson/markdownlint). They point at stock phrases and
decorative emoji that make Markdown read like unedited AI output, in English and in Chinese (Simplified and
Traditional).

Each report is a hint with a position and a reason. You decide what to do.

- It flags style. It **cannot tell who wrote a text**, and people use these phrases too.
- It is not made for getting past AI detectors.

## Example

`sample.md`:

```markdown
In today's fast-paced world, builds must be quick. Let's dive in!

在当今数字化时代，备份的重要性不言而喻。
```

Two of the four reports from markdownlint-cli2, with long lines wrapped:

```text
sample.md:1:1 error ai-tone-phrases Formulaic phrase that reads like unedited AI output
  [todays-world: A stock opening that fits any subject. Start with yours.]
  [Context: "In today's fast-paced world"]
sample.md:3:13 error ai-tone-phrases Formulaic phrase that reads like unedited AI output
  [goes-without-saying: 说了不言而喻，就不必说；要说，就写出理由。]
  [Context: "重要性不言而喻"]
```

## Rules

| Rule | Reports |
| --- | --- |
| `ai-tone-phrases` | Phrases listed in [languages](languages) |
| `ai-tone-emoji` | Decorative emoji that open headings or list items, once a file does it 3 times. Status marks such as ✅, ❌ and ⚠️ are left alone |

Code, HTML comments, link targets, front matter and blockquotes are skipped.

## Install

You need Node.js 22 or newer.

### markdownlint-cli2

```sh
npm install --save-dev markdownlint-cli2 markdownlint-rule-ai-tone
```

Put this in `.markdownlint-cli2.jsonc`, then run `npx markdownlint-cli2 "**/*.md"`:

```json
{
  "customRules": ["markdownlint-rule-ai-tone"]
}
```

### markdownlint-cli

```sh
npm install --save-dev markdownlint-cli markdownlint-rule-ai-tone
npx markdownlint --rules markdownlint-rule-ai-tone "**/*.md"
```

**VS Code** (not tested): the [markdownlint extension](https://github.com/DavidAnson/vscode-markdownlint) reads the same `.markdownlint-cli2.jsonc` file, so it should show the hints too.

## Options

These go in your markdownlint configuration. In `.markdownlint-cli2.jsonc` that is the `config` part:

```json
{
  "customRules": ["markdownlint-rule-ai-tone"],
  "config": {
    "ai-tone-phrases": {
      "languages": ["en"],
      "allow": ["worth-noting"],
      "severity": "warning"
    },
    "ai-tone-emoji": false
  }
}
```

- `languages`: which language files to use. The default is all of them.
- `allow`: entry ids to ignore. The id is the first word in a report's brackets.
- `severity` belongs to markdownlint itself. With `"warning"`, a report does not fail your build. Tested with markdownlint 0.42.2.

To silence one place, use markdownlint's own comments, for example `<!-- markdownlint-disable-line ai-tone-phrases -->`.

## How often it is wrong

Measured on documentation written before ChatGPT (last commit before 2022-11-01) with `scripts/measure.mjs`.
The numbers are reports per 1,000 non-blank lines, code blocks included; Chinese files with under 10% Chinese
lines were left out. The target for phrases was 0.5. "Held out" projects were kept aside until the phrase
lists were final.

| Text | Lines | Phrases | Emoji |
| --- | ---: | ---: | ---: |
| English, tuning | 121,088 | 0.07 | 0.14 |
| English, held out | 45,497 | 0.18 | 0 |
| Simplified, tuning | 99,979 | 0.09 | 0.09 |
| Simplified, held out | 52,180 | 0.17 | 0 |
| Traditional, tuning | 23,216 | 0.09 | 0 |
| Traditional, held out | 41,711 | 0.10 | 0 |

Simplified Chinese missed the target at first: 0.67, all from one textbook. Two entries for ordinary phrases
were dropped, that round moved to tuning, and three books not used before were measured once. The Traditional
projects were then measured again.

Tuning: rust-lang/book, vuejs/docs, eslint, electron, fastapi, docusaurus; vuejs-translations/docs-zh-cn,
es6tutorial, advanced-java, ant-design, d2l-zh, apisix; rust-tw/book-tw, Learn-Git-in-30-days, reactjs101,
automate-with-ansible, docker-tutorial, ipfs-tutorial. Held out: prometheus/docs, jekyll, hugoDocs;
advanced-go-programming-book, docker_practice, rust-course; JuanitoFatas/Guides, pgsql-tw/gitbook-docs,
build-web-application-with-golang-zhtw, aszx87410/blog.

Does it catch anything? Share of answers with at least one phrase report, in samples from
[HC3](https://huggingface.co/datasets/Hello-SimpleAI/HC3) and
[WildChat-4.8M](https://huggingface.co/datasets/allenai/WildChat-4.8M):

| Answers | English | Chinese |
| --- | ---: | ---: |
| People (HC3) | 1.0% | 0.5% |
| Early ChatGPT (HC3) | 18.4% | 5.9% |
| GPT-3.5 Turbo | 15.0% | 10.0% |
| GPT-4 and GPT-4 Turbo | 17.4% | 9.3% |
| GPT-4o | 9.5% | 1.8% |
| GPT-4o mini | 6.1% | 9.2% |
| o1-preview and o1-mini | 15.5% | 16.8% |
| GPT-4.1 mini | 3.5% | 1.0% |

Most AI answers pass without a report. Each figure covers 2,000 to 4,000 answers, except Chinese GPT-4, GPT-4o
mini, GPT-4.1 mini and o1 (589, 368, 480 and 143). Length and topic differ between rows.

## Limits

- A phrase split over two lines is not found.
- Tested with markdownlint 0.38.0 to 0.42.2.
- A third rule, for lists where every item opens with a bold label, was tried and dropped. People write such lists all the time.

## Contributing

Adding a phrase or a language means editing one data file, no code: see [CONTRIBUTING.md](CONTRIBUTING.md).

License: [MIT](LICENSE)
