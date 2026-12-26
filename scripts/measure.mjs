// Prints how often the rules report on a folder of Markdown files.
// Usage: node scripts/measure.mjs <folder> [--hits]
// --hits also prints every report as one tab-separated line.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { lint } from "markdownlint/promise";
import rules from "../index.cjs";

const [folder, flag] = process.argv.slice(2);
if (!folder) {
  console.error("Usage: node scripts/measure.mjs <folder> [--hits]");
  process.exit(1);
}

const files = readdirSync(folder, { recursive: true, withFileTypes: true })
  .filter((file) => file.isFile() && file.name.endsWith(".md"))
  .map((file) => join(file.parentPath, file.name))
  .filter((file) => !/[\\/](?:\.git|node_modules)[\\/]/.test(file));

const config = { default: false };
for (const rule of rules) {
  config[rule.names[0]] = true;
}

let lineCount = 0;
let filesWithReports = 0;
const counts = new Map();
const filesByKey = new Map();
function count(key, file) {
  counts.set(key, (counts.get(key) ?? 0) + 1);
  filesByKey.set(key, (filesByKey.get(key) ?? new Set()).add(file));
}
for (const file of files) {
  const content = readFileSync(file, "utf8");
  const lines = content.split(/\r\n|\r|\n/);
  lineCount += lines.filter((line) => line.trim()).length;
  const results = await lint({ strings: { file: content }, config, customRules: rules, noInlineConfig: true });
  filesWithReports += results.file.length > 0 ? 1 : 0;
  for (const { ruleNames, errorDetail, lineNumber } of results.file) {
    const entry = ruleNames[0] === "no-ai-tone-phrases" ? errorDetail.split(":")[0] : undefined;
    count(ruleNames[0], file);
    if (entry) {
      count(`${ruleNames[0]} ${entry}`, file);
    }
    if (flag === "--hits") {
      console.log(["HIT", ruleNames[0], entry ?? "-", `${file}:${lineNumber}`, lines[lineNumber - 1].trim()].join("\t"));
    }
  }
}

console.log(`${files.length} files, ${filesWithReports} with reports, ${lineCount} non-blank lines`);
console.log("reports  per 1,000 lines  files with reports  rule and entry");
for (const rule of rules) {
  counts.set(rule.names[0], counts.get(rule.names[0]) ?? 0);
}
for (const [key, total] of [...counts].sort(([a], [b]) => (a < b ? -1 : 1))) {
  const rate = ((total / lineCount) * 1000 || 0).toFixed(3);
  const share = (((filesByKey.get(key)?.size ?? 0) / files.length) * 100 || 0).toFixed(1);
  console.log(`${String(total).padStart(7)}  ${rate.padStart(15)}  ${`${share}%`.padStart(18)}  ${key}`);
}
