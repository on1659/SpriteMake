"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { parseArgs, buildBrief, buildAgyArgs, attemptName } = require("../tools/runner/nano-banana-generate");

test("nano banana runner parses options and keeps defaults", () => {
  const opts = parseArgs(["--batch", "output/demo", "--prompt", "PROMPT.md", "--out", "generated/a.png", "--ref", "ref/1.png", "--ref", "ref/2.png"]);
  assert.deepEqual(opts.refs, ["ref/1.png", "ref/2.png"]);
  assert.equal(opts.model, "gemini-4-neon-medium");
  assert.equal(opts.tries, 3);
  assert.throws(() => parseArgs(["--batch", "output/demo", "--prompt", "P.md", "--out", "a.jpg"]), /\.png/);
  assert.throws(() => parseArgs(["--batch", "output/demo", "--out", "a.png"]), /--prompt/);
});

test("nano banana runner never skips agy permissions", () => {
  const args = buildAgyArgs("brief", "gemini-4-neon-low");
  assert.ok(args.includes("--sandbox"));
  assert.deepEqual(args.slice(args.indexOf("--mode"), args.indexOf("--mode") + 2), ["--mode", "auto"]);
  assert.ok(!args.some((a) => /dangerously/.test(a)));
});

test("nano banana brief names the references, output and retry files", () => {
  const brief = buildBrief({ prompt: "PROMPT.md", refs: ["ref/1.png"], out: "generated/a.png", tries: 3 });
  assert.match(brief, /`ref\/1\.png`/);
  assert.match(brief, /`generated\/a\.png`/);
  assert.match(brief, /`generated\/a-02\.png`, then `generated\/a-03\.png`/);
  assert.match(brief, /generated\/a\.report\.md/);
  assert.equal(attemptName("generated/a.png", 1), "generated/a.png");
});
