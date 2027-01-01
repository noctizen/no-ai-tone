import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { lint } from "markdownlint/promise";
import rules from "../index.cjs";

async function check(text, config = { "no-ai-tone-phrases": true }) {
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

test("ordinary sentences that say no twice are not reported", async () => {
  const sentences = [
    "If no token is set, no request is sent.",
    "If there is no config file, no error is raised.",
    "The function takes no arguments, no options, and returns a string.",
    "The API returns no body, no headers beyond the status line.",
    "We found no errors, no warnings.",
    "There are no breaking changes, no deprecations in this release.",
    "If no port is given, no listener is started.",
    "The array has no elements; no loop runs.",
    "You need no plugin, no flag.",
    "When no key matches, no value is returned.",
    "Currently there is no Windows build, no ARM build, and no FreeBSD build.",
    "With no arguments, no output is produced.",
    "A node with no parent, no children and no siblings is a root.",
    "no newline at end of file, no trailing spaces",
    "If there is no lock file, no packages are pinned.",
    "With no flags, no files are written.",
    "with no Invariant Sections, no Front-Cover Texts, and no Back-Cover Texts.",
    "This table has no index, no primary key and no foreign keys.",
    "Rows with no id, no name are skipped.",
    "The user has no role, no group and no permissions, so the request is refused.",
    "No tests were found. No report was written.",
    "The old API had no paging. No client used it.",
    "本地开发时不需要域名，也不需要证书。",
    "不用担心，不用重启服务。",
    "不需要鉴权的接口，不需要传 token。",
    "该函数不依赖全局状态，不依赖调用顺序。",
    "不用的变量要删掉，不用的导入也要删掉。",
    "Windows 用户无需执行这一步，无需修改环境变量。",
    "如果使用 Docker，不需要安装 Node，不需要安装数据库。",
    "不用 sudo 时，不用修改权限。",
    "单元测试不依赖网络，不依赖数据库。",
    "升级补丁版本不需要迁移数据，不需要停机。",
    "这两个字段不用填，不用管它。",
    "不需要的文件可以删除，不需要备份。",
    "如果你不需要日志，不需要做任何事。",
    "不用框架也能写，不用框架反而更清楚。",
    "读取操作无需加锁，无需事务。",
    "对于静态页面，无需服务器渲染，无需数据库。",
    "不用客气，不用谢。",
    "如果不需要缓存，不需要配置这一项。",
    "手机不需要与模块处于同一局域网，也不需要长期连接。",
    "无需登录的页面，不需要检查权限。",
    "这一步不用重启，也不用重新登录。",
    "只读副本不需要写锁，不需要日志。",
    "如果没有改动，就不用提交，也不用推送。",
    "该模块不依赖数据库，也不依赖缓存。"
  ];
  const reported = [];
  for (const sentence of sentences) {
    reported.push(...(await check(sentence)).map(() => sentence));
  }
  assert.deepEqual(reported, []);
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
  const lines = async (options) => (await check(text, { "no-ai-tone-phrases": options })).map((r) => r.lineNumber);
  assert.deepEqual(await lines(true), [1, 3]);
  assert.deepEqual(await lines({ languages: ["en"] }), [1]);
  assert.deepEqual(await lines({ languages: ["zh"] }), [3]);
  assert.deepEqual(await lines({ allow: ["lets-dive-in"] }), [3]);
  await assert.rejects(lines({ languages: ["xx"] }), /unknown value "xx" in "languages", available: .*en/);
  await assert.rejects(lines({ allow: "lets-dive-in" }), /must be a list/);
});

test("inline comments switch the rule off", async () => {
  assert.deepEqual(await check("<!-- markdownlint-disable no-ai-tone-phrases -->\n\nLet's dive in."), []);
  assert.deepEqual(await check("Let's dive in. <!-- markdownlint-disable-line no-ai-tone-phrases -->"), []);
});

test("emoji are reported from the third heading or list item on", async () => {
  const emoji = { "no-ai-tone-emoji": true };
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

test("emoji: marks, shapes and flags are not decoration, task items count", async () => {
  const emoji = { "no-ai-tone-emoji": true };
  assert.equal((await check("- [x] 🚀 a\n- [ ] ✨ b\n- 🔥 c", emoji)).length, 3);
  for (const text of [
    "- 🇺🇸 English\n- 🇫🇷 Français\n- 🇯🇵 日本語",
    "- ⭐ a\n- ➕ b\n- ➖ c\n- 🟥 d\n- 🟩 e\n- 🔺 f"
  ]) {
    assert.deepEqual(await check(text, emoji), [], text);
  }
});

const labels = (options) => ({ "no-ai-tone-bold-labels": options });
const labelledList = (count) => "- **Label**: text\n".repeat(count);

test("bold labels: one report on the first item, with counts and advice", async () => {
  const reports = await check(`Text\n\n${labelledList(6)}`, labels(true));
  assert.deepEqual(places(reports), [[3, 1, 17]]);
  assert.equal(
    reports[0].errorDetail,
    "6 of 6 items start with a bold label. Write plain sentences, or use a table or headings."
  );
});

test("bold labels: every form of label counts", async () => {
  const forms = [
    "**Label**: text", "**Label:** text", "**Label** - text", "**Label** – text", "**Label** — text", "**Label**—text",
    "**标签**：文字", "**标签：** 文字", "🚀 **Label**: text", "✅ **Label** - text", "1️⃣ **Label**: text",
    "[x] **Label**: text", "__Label__: text", "**[Label](x)**: text", "**`label`**: text", "**Label.** text",
    "**标签。** 文字"
  ];
  for (const form of forms) {
    assert.equal((await check(`- ${form}\n`.repeat(4), labels(true))).length, 1, form);
    assert.equal((await check(`1. ${form}\n`.repeat(4), labels(true))).length, 1, form);
  }
  for (const form of ["**Label** text", "**Label**", "**Label.**", "[**Label**](x): text", "**Label**-text", "Some **label**: text", "*Label*: text"]) {
    assert.deepEqual(await check(`- ${form}\n`.repeat(4), labels(true)), [], form);
  }
});

test("bold labels: 80% of the items, at least min_items", async () => {
  const count = async (text, options = true) => (await check(text, labels(options))).length;
  assert.equal(await count(labelledList(4)), 1);
  assert.equal(await count(labelledList(3)), 0);
  assert.equal(await count(`- plain\n${labelledList(4)}`), 1);
  assert.equal(await count(`- plain\n- plain\n${labelledList(5)}`), 0);
  assert.equal(await count(labelledList(3), { min_items: 3 }), 1);
  assert.equal(await count(labelledList(5), { min_items: 6 }), 0);
  assert.equal(await count(labelledList(4).replaceAll("- ", "> - ")), 0);
});

test("bold labels: nested lists are judged on their own", async () => {
  const nested = "- one\n  - **a**: x\n  - **b**: x\n  - **c**: x\n  - **d**: x\n  - **e**: x\n- two\n";
  assert.deepEqual(places(await check(nested, labels(true))), [[2, 3, 10]]);
  const outer = "- **a**: x\n  - plain\n  - plain\n- **b**: x\n- **c**: x\n- **d**: x\n- **e**: x\n";
  assert.deepEqual(places(await check(outer, labels(true))), [[1, 1, 10]]);
});

test("mistakes in the options stop with a clear message", async () => {
  const cases = [
    [{ "no-ai-tone-phrases": { alow: [] } }, /unknown option "alow", available: languages, allow/],
    [{ "no-ai-tone-phrases": { allow: ["lets-dive"] } }, /unknown value "lets-dive" in "allow"/],
    [{ "no-ai-tone-emoji": { allow: [] } }, /no-ai-tone-emoji: unknown option "allow", available: none/],
    [labels({ minItems: 4 }), /unknown option "minItems", available: min_items/],
    [labels({ min_items: "4" }), /"min_items" must be a whole number, 2 or more/],
    [labels({ min_items: 1 }), /"min_items" must be a whole number, 2 or more/]
  ];
  for (const [config, message] of cases) {
    await assert.rejects(check("Text", config), message);
  }
  assert.equal((await check("Let's dive in.", { "no-ai-tone-phrases": { severity: "warning" } })).length, 1);
});

test("a punctuation mistake in a language file names the file", () => {
  const folder = mkdtempSync(join(tmpdir(), "no-ai-tone-test-"));
  try {
    copyFileSync(new URL("../index.cjs", import.meta.url), join(folder, "index.cjs"));
    mkdirSync(join(folder, "languages"));
    writeFileSync(join(folder, "languages", "en.json"), '[\n  { "id": "a" "why": "b" }\n]\n');
    assert.throws(() => createRequire(import.meta.url)(join(folder, "index.cjs")), /languages\/en\.json has a punctuation/);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test("this repository's own Markdown passes", async () => {
  const root = new URL("../", import.meta.url);
  const names = readdirSync(root).filter((name) => name.endsWith(".md"));
  assert.ok(names.includes("README.md"));
  for (const name of names) {
    const text = readFileSync(new URL(name, root), "utf8");
    assert.deepEqual(await check(text, { "no-ai-tone": true }), [], name);
  }
});

test("npm shows the English README", () => {
  // npm shows the first file it finds named README or README.*, so only one file may match.
  const names = readdirSync(new URL("../", import.meta.url)).filter((name) => /^readme(\.|$)/iu.test(name));
  assert.deepEqual(names, ["README.md"]);
});
