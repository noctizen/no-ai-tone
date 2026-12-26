// Custom rules for markdownlint. The phrases live in languages/*.json, not here.
"use strict";

const { readdirSync, readFileSync } = require("node:fs");
const { join } = require("node:path");

const information = new URL("https://github.com/noctizen/no-ai-tone");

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
  const text = readFileSync(join(folder, name), "utf8").replaceAll("’", "'");
  let entries;
  try {
    entries = JSON.parse(text);
  } catch (error) {
    throw new Error(`languages/${name} has a punctuation mistake, such as a missing comma: ${error.message}`);
  }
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

// Every mistake in the options stops with a message, so that a typing error
// does not silently change what is checked. "severity" and "enabled" belong to
// markdownlint itself.
function checkOptionNames(rule, config, known) {
  for (const name of Object.keys(config)) {
    if (![...known, "severity", "enabled"].includes(name)) {
      throw new Error(`${rule}: unknown option "${name}", available: ${known.join(", ") || "none"}`);
    }
  }
}

function checkList(name, values, available) {
  if (!Array.isArray(values)) {
    throw new Error(`no-ai-tone-phrases: "${name}" must be a list`);
  }
  for (const value of values) {
    if (!available.includes(value)) {
      throw new Error(`no-ai-tone-phrases: unknown value "${value}" in "${name}", available: ${available.join(", ")}`);
    }
  }
}

function selectEntries(config) {
  checkOptionNames("no-ai-tone-phrases", config, ["languages", "allow"]);
  const { languages: wanted = [...languages.keys()], allow = [] } = config;
  checkList("languages", wanted, [...languages.keys()]);
  checkList("allow", allow, [...new Set([...languages.values()].flat().map((entry) => entry.id))]);
  return wanted.flatMap((language) => languages.get(language)).filter((entry) => !allow.includes(entry.id));
}

const phrasesRule = {
  names: ["no-ai-tone-phrases"],
  description: "Formulaic phrase that reads like unedited AI output",
  information,
  tags: ["no-ai-tone"],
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

const emoji = "(?:\\p{Emoji_Presentation}|\\p{Extended_Pictographic}\\uFE0F)[\\p{Emoji_Modifier}\\u200D\\uFE0F\\p{Extended_Pictographic}]*";
const taskBox = "(?:\\[[ xX]\\]\\s+)?";

// Marks that carry meaning are not decoration: ticks, signs, stars, plain
// shapes, and country flags in a list of languages.
const meaningful = "[✅❌❎✔✖☑⚠⛔🚫🚧❓❗⭕⭐➕➖🔴🟠🟡🟢🔵🟣🟤⚪⚫🟥🟧🟨🟩🟦🟪🟫⬛⬜🔺🔻\\p{RI}]";
const openingEmoji = new RegExp(`^${taskBox}[*_[\\s]*(?!${meaningful})(${emoji})`, "u");

const emojiRule = {
  names: ["no-ai-tone-emoji"],
  description: "Decorative emoji open several headings or list items",
  information,
  tags: ["no-ai-tone"],
  parser: "micromark",
  function: (params, onError) => {
    checkOptionNames("no-ai-tone-emoji", params.config, []);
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

// What may stand before a bold label: a task box, emoji or keycap numbers.
const beforeLabel = new RegExp(`^${taskBox}(?:${emoji}|\\p{RI}|[0-9]\\uFE0F?\\u20E3|\\s)*$`, "u");

// True for "**Label**: text", "**Label:** text", "**Label** - text" and
// "**Label.** text", also with full-width marks or a longer dash.
function hasBoldLabel(paragraph, lines) {
  const index = paragraph?.children.findIndex((child) => child.type === "strong") ?? -1;
  const label = paragraph?.children[index];
  if (!label || label.startLine !== paragraph.startLine) {
    return false;
  }
  const next = paragraph.children[index + 1];
  const before = lines[label.startLine - 1].slice(paragraph.startColumn - 1, label.startColumn - 1);
  return beforeLabel.test(before) &&
    (/[:：]\s*[*_]{2}$/.test(label.text) || (next && /[.。]\s*[*_]{2}$/.test(label.text)) ||
      (next?.type === "data" && /^(?:\s*[:：–—]|\s+-\s)/.test(next.text)));
}

const boldLabelsRule = {
  names: ["no-ai-tone-bold-labels"],
  description: "Most items of a list start with a bold label",
  information,
  tags: ["no-ai-tone"],
  parser: "micromark",
  function: (params, onError) => {
    checkOptionNames("no-ai-tone-bold-labels", params.config, ["min_items"]);
    const { min_items: minItems = 4 } = params.config;
    if (!Number.isInteger(minItems) || minItems < 2) {
      throw new Error("no-ai-tone-bold-labels: \"min_items\" must be a whole number, 2 or more");
    }
    for (const list of [...walk(params.parsers.micromark.tokens)].filter(isList)) {
      const items = itemParagraphs(list);
      const labelled = items.filter((paragraph) => hasBoldLabel(paragraph, params.lines)).length;
      if (items.length >= minItems && labelled >= items.length * 0.8) {
        const line = params.lines[list.startLine - 1];
        onError({
          lineNumber: list.startLine,
          detail: `${labelled} of ${items.length} items start with a bold label. ` +
            "Write plain sentences, or use a table or headings.",
          context: line.slice(list.startColumn - 1),
          range: [list.startColumn, line.length - list.startColumn + 1]
        });
      }
    }
  }
};

module.exports = [phrasesRule, emojiRule, boldLabelsRule];
