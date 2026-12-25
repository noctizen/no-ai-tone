// Runs both command-line tools the way a user would, with the package in node_modules.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const folder = mkdtempSync(join(tmpdir(), "ai-tone-test-"));
after(() => rmSync(folder, { recursive: true, force: true }));

mkdirSync(join(folder, "node_modules"));
symlinkSync(root, join(folder, "node_modules", "markdownlint-rule-ai-tone"), "junction");
writeFileSync(join(folder, "sample.md"), "# Title\n\nLet's dive in.\n\n备份的重要性不言而喻。\n");
const config = { "ai-tone-phrases": { allow: ["lets-dive-in"] } };
writeFileSync(
  join(folder, ".markdownlint-cli2.jsonc"),
  JSON.stringify({ customRules: ["markdownlint-rule-ai-tone"], config })
);
writeFileSync(join(folder, "config.json"), JSON.stringify(config));

const tools = {
  "markdownlint-cli2": ["markdownlint-cli2/markdownlint-cli2-bin.mjs", "sample.md"],
  "markdownlint-cli": [
    "markdownlint-cli/markdownlint.js", "--rules", "markdownlint-rule-ai-tone", "--config", "config.json", "sample.md"
  ]
};
for (const [name, [script, ...args]] of Object.entries(tools)) {
  test(`${name} loads the package and its options`, () => {
    const { status, stderr } = spawnSync(process.execPath, [join(root, "node_modules", script), ...args], {
      cwd: folder,
      encoding: "utf8"
    });
    assert.equal(status, 1, stderr);
    assert.match(stderr, /sample\.md:5:4 .*ai-tone-phrases .*goes-without-saying/);
    assert.doesNotMatch(stderr, /lets-dive-in/);
  });
}
