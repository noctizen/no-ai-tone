// Custom rules for markdownlint. The phrases live in languages/*.json, not here.
"use strict";

const { readdirSync, readFileSync } = require("node:fs");
const { join } = require("node:path");

const information = new URL("https://github.com/noctizen/markdownlint-rule-ai-tone");

// Scripts written without spaces between words have no word boundary to check.
const unspaced = "[\\p{sc=Han}\\p{sc=Hira}\\p{sc=Kana}\\p{sc=Thai}\\p{sc=Lao}\\p{sc=Khmr}\\p{sc=Mymr}]";
const wordCharacter = `(?!${unspaced})[\\p{L}\\p{N}_]`;

// Phrases match whole words, longest first. A pattern is used as written.
function toRegex({ phrases, pattern }) {
  if (pattern) {
    return new RegExp(pattern, "giu");
  }
  const isWordCharacter = new RegExp(`^${wordCharacter}`, "u");
  const sources = [...phrases]
    .sort((a, b) => b.length - a.length)
    .map((phrase) => {
      const characters = [...phrase];
      const before = isWordCharacter.test(characters[0]) ? `(?<!${wordCharacter})` : "";
      const after = isWordCharacter.test(characters.at(-1)) ? `(?!${wordCharacter})` : "";
      return before + phrase.replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&") + after;
    });
  return new RegExp(sources.join("|"), "giu");
}

// Every languages/<code>.json file is loaded, so a new language needs no code.
const folder = join(__dirname, "languages");
const languages = new Map(
  readdirSync(folder)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => [name.slice(0, -".json".length), loadLanguage(name)])
);

function loadLanguage(name) {
  // Curly and straight apostrophes count as the same, here and in proseLines.
  const entries = JSON.parse(readFileSync(join(folder, name), "utf8").replaceAll("’", "'"));
  return entries.map((entry) => ({
    ...entry,
    regex: toRegex(entry),
    lowerCasePhrases: entry.phrases?.map((phrase) => phrase.toLowerCase())
  }));
}

// Parts of the parse tree that are not the writer's own visible prose. Code,
// math and HTML tags never reach us because they contain no "data" tokens.
const skipped = new Set([
  "blockQuote",
  "definition",
  "gfmFootnoteCall",
  "gfmFootnoteDefinitionLabel",
  "htmlFlow",
  "reference",
  "resource",
  "undefinedReferenceCollapsed",
  "undefinedReferenceFull",
  "undefinedReferenceShortcut"
]);

function* walk(tokens) {
  for (const token of tokens) {
    if (!skipped.has(token.type)) {
      yield token;
      yield* walk(token.children);
    }
  }
}

// Collects the visible text of each line, with the original column of every
// character. Bold and italic markers vanish; code, links and the like leave
// one U+FFFC character so that phrases do not match across them.
function proseLines(tokens, lines) {
  const result = [];
  let current = null;
  for (const token of walk(tokens)) {
    if (token.type === "tableContent") {
      current = null;
    }
    if (token.type !== "data") {
      continue;
    }
    const source = lines[token.startLine - 1];
    const start = token.startColumn - 1;
    const end = token.endColumn - 1;
    if (current?.lineNumber !== token.startLine) {
      current = { lineNumber: token.startLine, text: "", columns: [], end: start };
      result.push(current);
    }
    if (!/^[*_~[]*$/.test(source.slice(current.end, start))) {
      current.text += "\uFFFC";
      current.columns.push(current.end + 1);
    }
    current.text += source.slice(start, end).replaceAll("’", "'");
    for (let index = start; index < end; index++) {
      current.columns.push(index + 1);
    }
    current.end = end;
  }
  return result;
}

function selectEntries({ languages: wanted = [...languages.keys()], allow = [] }) {
  if (!Array.isArray(wanted) || !Array.isArray(allow)) {
    throw new Error("ai-tone-phrases: \"languages\" and \"allow\" must be lists");
  }
  return wanted.flatMap((language) => {
    if (!languages.has(language)) {
      throw new Error(
        `ai-tone-phrases: unknown language "${language}", available: ${[...languages.keys()].join(", ")}`
      );
    }
    return languages.get(language).filter((entry) => !allow.includes(entry.id));
  });
}

const phrasesRule = {
  names: ["ai-tone-phrases"],
  description: "Formulaic phrase that reads like unedited AI output",
  information,
  tags: ["ai-tone"],
  parser: "micromark",
  function: (params, onError) => {
    const entries = selectEntries(params.config);
    for (const { lineNumber, text, columns } of proseLines(params.parsers.micromark.tokens, params.lines)) {
      const lowerCaseText = text.toLowerCase();
      for (const { id, why, regex, lowerCasePhrases } of entries) {
        // Plain search is much faster than the regular expression, so it goes first.
        if (lowerCasePhrases && !lowerCasePhrases.some((phrase) => lowerCaseText.includes(phrase))) {
          continue;
        }
        for (const match of text.matchAll(regex)) {
          const first = columns[match.index];
          const last = columns[match.index + match[0].length - 1];
          onError({
            lineNumber,
            detail: `${id}: ${why}`,
            context: match[0],
            range: [first, last - first + 1]
          });
        }
      }
    }
  }
};

// The first paragraph of every item in a list, or undefined for an item that
// starts with something else.
function itemParagraphs(list) {
  const items = [];
  for (const [index, token] of list.children.entries()) {
    if (token.type === "listItemPrefix") {
      const next = list.children[index + 1];
      items.push(next?.type === "content" ? next.children.find((child) => child.type === "paragraph") : undefined);
    }
  }
  return items;
}

const isList = (token) => token.type === "listOrdered" || token.type === "listUnordered";
const isHeadingText = (token) => token.type === "atxHeadingText" || token.type === "setextHeadingText";

// Marks that carry meaning, such as a tick in a support list, are not decoration.
const openingEmoji =
  /^[*_[\s]*(?![✅❌❎✔✖☑⚠⛔🚫🚧❓❗⭕🔴🟠🟡🟢🔵⚪⚫])((?:\p{RI}{2}|\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F)[\p{Emoji_Modifier}\u200D\uFE0F\p{Extended_Pictographic}]*)/u;

const emojiRule = {
  names: ["ai-tone-emoji"],
  description: "Decorative emoji open several headings or list items",
  information,
  tags: ["ai-tone"],
  parser: "micromark",
  function: (params, onError) => {
    const found = [];
    for (const token of walk(params.parsers.micromark.tokens)) {
      const openers = isHeadingText(token) ? [token] : isList(token) ? itemParagraphs(token) : [];
      for (const opener of openers.filter(Boolean)) {
        const text = params.lines[opener.startLine - 1].slice(opener.startColumn - 1);
        const match = openingEmoji.exec(text);
        if (match) {
          const column = opener.startColumn + match[0].length - match[1].length;
          found.push({ lineNumber: opener.startLine, context: match[1], range: [column, match[1].length] });
        }
      }
    }
    if (found.length >= 3) {
      found.forEach((report) => onError(report));
    }
  }
};

module.exports = [phrasesRule, emojiRule];
