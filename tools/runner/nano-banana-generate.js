#!/usr/bin/env node
"use strict";

// Keyless Nano Banana generation through the Google Antigravity CLI (`agy`).
// The CLI's built-in image-generator draws with Google's image model (gemini-nano-banana-3
// as of 2026-12). SpriteMake stores no key: `agy` uses the signed-in Google account.
//
// Usage:
//   node tools/runner/nano-banana-generate.js --batch output/<batch> --prompt PROMPT.md \
//     --out generated/<name>.png [--ref ref/a.png]... [--model gemini-4-neon-medium] [--tries 3]
// All paths after --batch are relative to the batch folder and must stay inside it.

const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const DEFAULT_MODEL = "gemini-4-neon-medium";
const DEFAULT_TRIES = 3;

function parseArgs(argv) {
  const opts = { refs: [], model: DEFAULT_MODEL, tries: DEFAULT_TRIES };
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i];
    const value = argv[i + 1];
    if (!["--batch", "--prompt", "--out", "--ref", "--model", "--tries"].includes(key)) throw new Error(`unknown option ${key}`);
    if (value === undefined) throw new Error(`${key} needs a value`);
    i += 1;
    if (key === "--ref") opts.refs.push(value);
    else if (key === "--tries") opts.tries = Math.max(1, Math.min(3, Number(value) || DEFAULT_TRIES));
    else opts[key.slice(2)] = value;
  }
  for (const required of ["batch", "prompt", "out"]) if (!opts[required]) throw new Error(`--${required} is required`);
  if (!/\.png$/i.test(opts.out)) throw new Error("--out must be a .png path");
  return opts;
}

function insideBatch(batchRoot, relative) {
  const full = path.resolve(batchRoot, relative);
  if (full !== batchRoot && !full.startsWith(`${batchRoot}${path.sep}`)) throw new Error(`${relative} is outside the batch folder`);
  return full;
}

function attemptName(out, n) {
  return n === 1 ? out : out.replace(/\.png$/i, `-${String(n).padStart(2, "0")}.png`);
}

function buildBrief({ prompt, refs, out, tries }) {
  const refText = refs.length
    ? `giving it these reference images in this order: ${refs.map((r) => `\`${r}\``).join(", ")}, plus the full prompt text`
    : "with the full prompt text";
  const retries = tries > 1
    ? `Regenerate (${[2, 3].slice(0, tries - 1).map((n) => `\`${attemptName(out, n)}\``).join(", then ")} at most) ONLY for hard failures: wrong view or pose, wrong number of characters or cells, the character redesigned (wrong colours/markings), or text/labels/arrows/boxes/grid copied from a guide image. A transparent background is good, never retry for it.`
    : "Do not regenerate.";
  return `You are generating raw sprite art for a SpriteMake batch (cwd = this batch folder).
Your job is ONLY to DRAW with your built-in image generation (generate_image / image-generator). Do NOT write scripts, do NOT crop/resize/edit pixels, do NOT touch files outside this folder.

1. Read \`${prompt}\`. Generate that image with the image generation tool, ${refText}. Ask for a transparent background (PNG with alpha) if the tool supports it.
2. Copy the raw generated image file (unchanged bytes) to \`${out}\`.
3. Look at it. ${retries}
4. Write \`${out.replace(/\.png$/i, ".report.md")}\`: the exact image model name/ID the image tool used (as the tool or subagent reports it; "unknown" if it does not say), whether the output had real transparency, attempts made, and one line of observations per attempt. Do not pick a winner; every attempt is reviewed by someone else.
`;
}

function buildAgyArgs(brief, model) {
  // --sandbox + --mode auto: same limits as a Codex workspace-write run; never skip permissions.
  return ["-p", brief, "--model", model, "--sandbox", "--mode", "auto", "--output-format", "text"];
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const projectRoot = path.resolve(__dirname, "..", "..");
  const outputRoot = path.join(projectRoot, "output");
  const batchRoot = path.resolve(projectRoot, opts.batch);
  if (!batchRoot.startsWith(`${outputRoot}${path.sep}`) || !fs.existsSync(batchRoot)) throw new Error("--batch must be an existing folder under output/");
  if (!fs.existsSync(insideBatch(batchRoot, opts.prompt))) throw new Error(`prompt not found: ${opts.prompt}`);
  for (const ref of opts.refs) if (!fs.existsSync(insideBatch(batchRoot, ref))) throw new Error(`reference not found: ${ref}`);
  const outFull = insideBatch(batchRoot, opts.out);
  fs.mkdirSync(path.dirname(outFull), { recursive: true });

  const agy = process.env.SPRITEMAKE_AGY_BIN || "agy";
  const status = spawnSync(agy, ["login", "--status"], { encoding: "utf8" });
  if (status.error) throw new Error(`Antigravity CLI not found (${agy}). Install it or set SPRITEMAKE_AGY_BIN.`);
  if (status.status !== 0) throw new Error("Antigravity CLI is not signed in. Run `agy login` (or `agy login --no-browser` from another device) first.");

  const brief = buildBrief(opts);
  const logPath = outFull.replace(/\.png$/i, ".agy.log");
  const run = spawnSync(agy, buildAgyArgs(brief, opts.model), { cwd: batchRoot, encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
  fs.writeFileSync(logPath, `${run.stdout || ""}${run.stderr || ""}`, "utf8");

  const made = [1, 2, 3].map((n) => attemptName(opts.out, n)).filter((rel) => fs.existsSync(path.resolve(batchRoot, rel)));
  const log = `${run.stdout || ""}${run.stderr || ""}`;
  process.stdout.write(`${JSON.stringify({ ok: made.length > 0, attempts: made, log: path.relative(batchRoot, logPath), exitCode: run.status }, null, 2)}\n`);
  if (!made.length) {
    if (/RESOURCE_EXHAUSTED|429|quota/i.test(log)) process.stderr.write("Image quota of the Google account is used up; the log says when it resets.\n");
    else if (/UNAVAILABLE|503|capacity/i.test(log)) process.stderr.write("Google image server had no capacity (503). Try again in a few minutes.\n");
    process.exitCode = 1;
  }
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    process.stderr.write(`nano-banana-generate: ${error.message}\n`);
    process.exitCode = 1;
  }
}

module.exports = { parseArgs, buildBrief, buildAgyArgs, attemptName };
