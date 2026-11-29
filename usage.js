// @ts-check
"use strict";
/* The tokens of SessionLens's own requests to a model (0.1.142), for Settings → Statistics. No require("vscode"):
   tested directly (test/token-usage.test.js).

   The host writes one line per request it made or ran (an HTTP provider, or a CLI): when, what for (the task), the
   provider and model, whether it answered, how long it took, and the tokens the answer reported. Never the request or
   the answer. Where: <global storage>/usage/<YYYY-MM>.jsonl, the local month; every window appends to the same file.
   Months older than KEEP_MONTHS are removed when the extension starts. */

const fs = require("fs");
const path = require("path");

const KEEP_MONTHS = 13;
const FILE_RX = /^(\d{4})-(\d{2})\.jsonl$/;
const num = (v) => (typeof v === "number" && isFinite(v) && v >= 0 ? Math.round(v) : 0);
const str = (v, n) => (typeof v === "string" ? v.slice(0, n) : "");

function month(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/* One line as it is kept. e: { task, provider, model, ok, ms, usage: { input, cached, cacheWrite, output } | null,
   error (a code) }. A request whose answer reported no tokens is kept too: it counts as a request. */
function entry(e, t) {
  const u = (e && e.usage) || {};
  const out = {
    t: new Date(t).toISOString(),
    task: str(e && e.task, 40),
    provider: str(e && e.provider, 40),
    model: str(e && e.model, 100),
    ok: !!(e && e.ok),
    ms: num(e && e.ms),
    input: num(u.input),
    cached: num(u.cached),
    cacheWrite: num(u.cacheWrite),
    output: num(u.output),
    counted: !!(e && e.usage),
  };
  if (e && e.error) out.error = str(e.error, 40);
  return out;
}

/* → { dir, record(e), entries({ since }), flush(), clean() }. opts: { dir, now, onError } */
function createUsageLog(opts) {
  const dir = opts.dir;
  const now = opts.now || Date.now;
  let chain = Promise.resolve();
  function record(e) {
    const t = now();
    const line = JSON.stringify(entry(e, t)) + "\n";
    const f = path.join(dir, month(t) + ".jsonl");
    chain = chain.then(async () => {
      try {
        await fs.promises.mkdir(dir, { recursive: true });
        await fs.promises.appendFile(f, line, "utf8");
      } catch (err) {
        if (opts.onError) opts.onError(err);
      }
    });
    return chain;
  }
  // the lines since `since` (ms; 0: all), oldest first; a line that is not one of ours is skipped
  async function entries({ since = 0 } = {}) {
    await chain;
    let names = [];
    try {
      names = fs.readdirSync(dir).filter((n) => FILE_RX.test(n));
    } catch {
      return [];
    }
    const first = since ? month(since) : "";
    const out = [];
    for (const n of names.sort()) {
      if (first && n.slice(0, 7) < first) continue; // a month before `since`: not read at all
      let text = "";
      try {
        text = fs.readFileSync(path.join(dir, n), "utf8");
      } catch {
        continue;
      }
      for (const l of text.split("\n")) {
        if (!l.trim()) continue;
        let r;
        try {
          r = JSON.parse(l);
        } catch {
          continue;
        }
        const t = r && typeof r.t === "string" ? Date.parse(r.t) : NaN;
        if (isNaN(t) || t < since) continue;
        out.push(r);
      }
    }
    return out;
  }
  // removes the months before the last KEEP_MONTHS; → how many files
  function clean() {
    let names = [];
    try {
      names = fs.readdirSync(dir);
    } catch {
      return 0;
    }
    const d = new Date(now());
    const oldest = month(new Date(d.getFullYear(), d.getMonth() - (KEEP_MONTHS - 1), 1).getTime());
    let gone = 0;
    for (const n of names) {
      if (!FILE_RX.test(n) || n.slice(0, 7) >= oldest) continue;
      try {
        fs.unlinkSync(path.join(dir, n));
        gone++;
      } catch {
        /* another window removed it */
      }
    }
    return gone;
  }
  return { dir, record, entries, flush: () => chain, clean };
}

/* The lines added up by what they were for and who answered: [{ task, provider, model, requests, counted (the ones
   whose answer reported tokens), errors, input, cached, cacheWrite, output, ms }], the most tokens first. */
function summarize(list) {
  const rows = new Map();
  for (const e of list || []) {
    const key = [e.task || "", e.provider || "", e.model || ""].join("\n");
    let r = rows.get(key);
    if (!r)
      rows.set(
        key,
        (r = {
          task: e.task || "",
          provider: e.provider || "",
          model: e.model || "",
          requests: 0,
          counted: 0,
          errors: 0,
          input: 0,
          cached: 0,
          cacheWrite: 0,
          output: 0,
          ms: 0,
        }),
      );
    r.requests++;
    if (e.counted) r.counted++;
    if (!e.ok) r.errors++;
    for (const k of ["input", "cached", "cacheWrite", "output", "ms"]) r[k] += num(e[k]);
  }
  return [...rows.values()].sort((a, b) => b.input + b.output - (a.input + a.output) || b.requests - a.requests);
}

module.exports = { createUsageLog, entry, summarize, KEEP_MONTHS };
