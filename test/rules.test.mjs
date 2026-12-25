import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { lint } from "markdownlint/promise";
import rules from "../index.cjs";

async function check(text, config = { "ai-tone-phrases": true }) {
  const results = await lint({ strings: { text }, config: { default: false, ...config }, customRules: rules });
  return results.text;
}

// [line, column, length] of each report
const places = (reports) => reports.map(({ lineNumber, errorRange }) => [lineNumber, ...errorRange]);

test("code, comments, link targets, front matter and quotes are skipped", async () => {
  const skipped = [
    "---\ntitle: let's dive in\n---\n\nText.",
    "```text\nlet's dive in\n```",
    "Text.\n\n    let's dive in",
    "Run `let's dive in` now.",
    "<!-- let's dive in -->",
    "Text <!-- let's dive in --> text.",
    "<!--\nlet's dive in\n-->",
    "[text](<let's dive in> \"let's dive in\")",
    "[text][a]\n\n[a]: <let's dive in> \"let's dive in\"",
    "<https://example.com/game-changer/is-a-game-changer>",
    "> let's dive in",
    "> - let's dive in\n>   > let's dive in",
    "- item\n\n  > let's dive in"
  ];
  for (const text of skipped) {
    assert.deepEqual(await check(text), [], text);
  }
});

test("prose is checked wherever it is", async () => {
  const checked = [
    "# Let's dive in",
    "Let's dive in\n=====",
    "1. one\n   - let's dive in",
    "| a | b |\n| - | - |\n| c | let's dive in |",
    "[let's dive in](https://example.com)",
    "Let’s dive in.",
    "LET'S DIVE IN",
    "**Let's** dive *in*.",
    "Text[^1]\n\n[^1]: let's dive in"
  ];
  for (const text of checked) {
    assert.equal((await check(text)).length, 1, text);
  }
});

test("phrases match whole words and do not cross code or table cells", async () => {
  assert.deepEqual(await check("Let's dive into2 and outlet's dive in."), []);
  assert.deepEqual(await check("Let's `x` dive in."), []);
  assert.deepEqual(await check("| let's | dive in |\n| - | - |"), []);
  assert.equal((await check("作为一个AI语言模型，我不知道。")).length, 1);
});

test("line and column are exact", async () => {
  assert.deepEqual(places(await check("---\na: b\n---\n\nReady? Let's dive in!")), [[5, 8, 13]]);
  assert.deepEqual(places(await check("Now **let's** dive in.")), [[1, 7, 15]]);
  assert.deepEqual(places(await check("Text\r\n\r\n-\tlet's dive in\r\n")), [[3, 3, 13]]);
  assert.deepEqual(places(await check("😀 `x` let's dive in")), [[1, 8, 13]]);
  assert.deepEqual(places(await check("第一行\n備份的重要性不言而喻。")), [[2, 4, 7]]);
  assert.deepEqual(places(await check("Let's dive in. Let's dive in.")), [[1, 1, 13], [1, 16, 13]]);
});

test("a report names the entry, the reason and the words", async () => {
  const [report] = await check("Let's dive in.");
  assert.match(report.errorDetail, /^lets-dive-in: \S/);
  assert.equal(report.errorContext, "Let's dive in");
});

test("options: languages and allow", async () => {
  const text = "Let's dive in.\n\n备份的重要性不言而喻。";
  const lines = async (options) => (await check(text, { "ai-tone-phrases": options })).map((r) => r.lineNumber);
  assert.deepEqual(await lines(true), [1, 3]);
  assert.deepEqual(await lines({ languages: ["en"] }), [1]);
  assert.deepEqual(await lines({ languages: ["zh"] }), [3]);
  assert.deepEqual(await lines({ allow: ["lets-dive-in"] }), [3]);
  await assert.rejects(lines({ languages: ["xx"] }), /unknown language "xx", available: en, zh/);
  await assert.rejects(lines({ allow: "lets-dive-in" }), /must be lists/);
});

test("inline comments switch the rule off", async () => {
  assert.deepEqual(await check("<!-- markdownlint-disable ai-tone-phrases -->\n\nLet's dive in."), []);
  assert.deepEqual(await check("Let's dive in. <!-- markdownlint-disable-line ai-tone-phrases -->"), []);
});

test("emoji are reported from the third heading or list item on", async () => {
  const emoji = { "ai-tone-emoji": true };
  assert.deepEqual(places(await check("# 🚀 A\n\n- ✨ b\n- **🔥 c**", emoji)), [[1, 3, 2], [3, 3, 1], [4, 5, 2]]);
  const quiet = [
    "# 🚀 A\n\n- ✨ b\n- c",
    "# A 🚀\n\n- b ✨\n- c 🔥",
    "- ✅ a\n- ❌ b\n- ⚠️ c",
    "🚀 a\n\n✨ b\n\n🔥 c",
    "> - 🚀 a\n> - ✨ b\n> - 🔥 c",
    "- `🚀` a\n- `✨` b\n- `🔥` c",
    "- 1 a\n- © b\n- # c\n- ↔ d"
  ];
  for (const text of quiet) {
    assert.deepEqual(await check(text, emoji), [], text);
  }
});

test("this repository's own Markdown passes", async () => {
  const root = new URL("../", import.meta.url);
  const names = readdirSync(root).filter((name) => name.endsWith(".md"));
  assert.ok(names.includes("README.md"));
  for (const name of names) {
    const text = readFileSync(new URL(name, root), "utf8");
    assert.deepEqual(await check(text, { "ai-tone": true }), [], name);
  }
});
