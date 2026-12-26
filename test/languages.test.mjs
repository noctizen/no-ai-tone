// Checks every languages/*.json file. New files are picked up automatically.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import { lint } from "markdownlint/promise";
import rules from "../index.cjs";

const folder = new URL("../languages/", import.meta.url);
const files = readdirSync(folder).map((name) => [name, JSON.parse(readFileSync(new URL(name, folder), "utf8"))]);

async function reportedIds(sentence) {
  const { text } = await lint({
    strings: { text: sentence },
    config: { default: false, "no-ai-tone-phrases": true },
    customRules: rules
  });
  return text.map((report) => report.errorDetail.split(":")[0]);
}

// Unlimited repeats are how a pattern becomes slow. {0,20} is fine, + is not.
const hasUnlimitedRepeat = (pattern) =>
  /[*+]|\{\d+,\}/.test(pattern.replace(/\\./gu, "").replace(/\[[^\]]*\]/gu, ""));

// The regular expression is stopped after one second, even in the middle of a match.
const runWithLimit = (pattern, line) =>
  vm.runInNewContext("[...line.matchAll(new RegExp(pattern, 'giu'))].length", { pattern, line }, { timeout: 1000 });

function hostileLines({ bad }) {
  const seeds = ["a", " ", "a ", "a, ", "no ", "的", "，", "不是", ...bad];
  for (const sentence of bad) {
    const words = sentence.includes(" ") ? sentence.split(" ") : [...sentence];
    for (let end = 1; end < words.length; end++) {
      seeds.push(`${words.slice(0, end).join(sentence.includes(" ") ? " " : "")} `);
    }
  }
  return seeds.map((seed) => `${seed.repeat(Math.ceil(20000 / seed.length))}!`);
}

for (const [name, entries] of files) {
  test(`${name}: file format`, () => {
    assert.match(name, /^[a-z]{2,3}(-[A-Za-z]+)?\.json$/);
    assert.equal(new Set(entries.map((entry) => entry.id)).size, entries.length, "every id must be unique");
    for (const { id, phrases, pattern, why, bad, good, ...others } of entries) {
      assert.match(id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
      assert.deepEqual(others, {}, `${id}: unknown field`);
      assert.ok(typeof why === "string" && why.length > 0 && why.length <= 100, `${id}: needs one short "why"`);
      assert.notEqual(phrases === undefined, pattern === undefined, `${id}: needs either "phrases" or "pattern"`);
      for (const [field, list, minimum] of [["phrases", phrases ?? ["-"], 1], ["bad", bad, 2], ["good", good, 2]]) {
        assert.ok(Array.isArray(list) && list.length >= minimum, `${id}: "${field}" needs at least ${minimum}`);
        assert.ok(list.every((item) => typeof item === "string" && item.trim() === item && item), `${id}: "${field}"`);
        assert.equal(new Set(list).size, list.length, `${id}: the same text twice in "${field}"`);
      }
      if (pattern) {
        assert.ok(!hasUnlimitedRepeat(pattern), `${id}: use a limit such as {0,20} instead of *, + or {1,}`);
        assert.doesNotMatch("", new RegExp(pattern, "iu"), `${id}: the pattern matches empty text`);
      }
    }
  });

  test(`${name}: every bad sentence is reported by its own entry`, async () => {
    for (const { id, bad } of entries) {
      for (const sentence of bad) {
        assert.ok((await reportedIds(sentence)).includes(id), `${id} does not report: ${sentence}`);
      }
    }
  });

  test(`${name}: no good sentence is reported by any entry`, async () => {
    for (const { id, good } of entries) {
      for (const sentence of good) {
        assert.deepEqual(await reportedIds(sentence), [], `under ${id}: ${sentence}`);
      }
    }
  });

  test(`${name}: every pattern is fast on long hostile lines`, () => {
    for (const entry of entries.filter(({ pattern }) => pattern)) {
      for (const line of hostileLines(entry)) {
        assert.doesNotThrow(() => runWithLimit(entry.pattern, line), `${entry.id} is slow on: ${line.slice(0, 60)}`);
      }
    }
  });
}

test("the speed checks catch a slow pattern", () => {
  assert.throws(() => runWithLimit("(a+)+$", `${"a".repeat(20000)}!`), /timed out/);
  assert.ok(hasUnlimitedRepeat("(a+)+$"));
  assert.ok(hasUnlimitedRepeat("a{2,}"));
  assert.ok(!hasUnlimitedRepeat("a{2,5}[+*]\\+"));
});
