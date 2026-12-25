# Contributing

You can help without writing code. Every phrase lives in a plain text file in the
`languages` folder: `en.json` for English, `zh.json` for Chinese.

## What belongs here

A phrase belongs if it is formulaic: you could delete it, or swap it for a plain
word, and lose nothing. Ordinary words do not belong, even if AI uses them a lot.
When in doubt, leave it out. A checker with false alarms gets uninstalled.

Write entries in your own words. Do not copy lists from other projects or from
Wikipedia, because their licenses may not fit this one.

## Add a phrase

Open the language file on GitHub and press the pencil button to edit it. If an
entry for the same habit exists, add your phrase to its `phrases` list. If not,
copy an entry and change every field:

```json
{
  "id": "look-no-further",
  "phrases": ["look no further"],
  "why": "A worn advertising line. Say what you offer.",
  "bad": ["Need a fast parser? Look no further.", "Look no further than this guide."],
  "good": ["The search looks no deeper than two folders.", "This parser reads 40 MB a second."]
}
```

- `id`: a short name in lowercase English letters with hyphens. No other entry in
  the file may use it.
- `phrases`: the exact words to find. Capital letters do not matter, and only
  whole words match.
- `why`: one short reason, at most 100 characters, in the language of the file.
- `bad`: at least 2 sentences that must be reported.
- `good`: at least 2 natural sentences that come close but must not be reported.
  These are the best protection against false alarms.

Watch the punctuation: straight double quotes around every text, a comma between
two items, and no comma after the last one.

For Chinese, list both the Simplified and the Traditional form, and give at least
one `bad` sentence in each.

## Add a language

1. Create a file in `languages` named after the
   [language code](https://en.wikipedia.org/wiki/List_of_ISO_639_language_codes),
   such as `es.json` for Spanish.
2. Start it with `[` and end it with `]`. Put your entries in between, separated
   by commas. Five good entries are a fine start.
3. Write `why`, `bad` and `good` in that language.

That is all. The rules and the tests find the new file by themselves.

## Patterns

If exact words cannot describe a habit, replace `phrases` with `pattern`, one
JavaScript regular expression. Ask for help in your pull request if you like.

- It is used as written, so add `\\b` yourself where a word starts or ends.
- Give every repeat a limit: `{0,20}` instead of `*` or `+`. Unlimited repeats can
  hang a build, and the tests reject them.
- Write apostrophes as `'`. Curly ones in the text are treated the same.

## Check your change

The tests run on every pull request and name the entry that needs work. If a comma
or quote is wrong, they name the file and the place instead. To run them on your computer, install [Node.js](https://nodejs.org) 22 or newer, then:

```sh
npm ci --ignore-scripts
npm test
```

To see how often the rules report on a folder of Markdown files, and where:

```sh
node scripts/measure.mjs path/to/folder --hits
```

Try it on text written by people before November 2022. A new entry should almost
never fire there.
