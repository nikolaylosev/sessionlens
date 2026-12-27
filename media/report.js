// @ts-check
/* The review of one analyzed session as data: the Report .json (schema sessionlens/finding@1) the panel exports and the
   CLI prints with --json, built in one place so both give the same file. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else /** @type {any} */ (root).LensReport = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const L = () => (typeof Lens !== "undefined" ? Lens : require("./lens.js"));
  const I = () => (typeof I18N !== "undefined" ? I18N : require("./i18n.js"));

  // which model found a model finding, and which one verified it (0.1.115); nothing for the other sources
  const modelOf = (f) => Object.assign({}, f.model ? { model: f.model } : {}, f.verifier ? { verifier: f.verifier } : {});

  /* 0.1.116: what calibration hides is in the reports too, so a green report does not read as "nothing found".
     Each hidden finding carries the record that hid it (s.suppressed: precision and verdicts of its check and source). */
  function hiddenRows(s) {
    const why = new Map((s.suppressed || []).map((x) => [x.check + "|" + x.source, x]));
    return (s.calibHidden || []).map((f) => {
      const src = f.source || "formal",
        w = why.get(f.check + "|" + src);
      return {
        check: f.check,
        severity: f.severity,
        seq: f.seq,
        message: f.message,
        source: src,
        precision: w ? w.precision : null,
        verdicts: w ? w.n : null,
        verdict: (s.verdicts || {})[L().fkey(f)] || null,
      };
    });
  }

  const row = (s, f) => ({
    check: f.check,
    severity: f.severity,
    seq: f.seq,
    message: f.message,
    evidence: f.evidence || null,
    source: f.source || "formal",
    ...modelOf(f),
    ...(f.stack ? { stack: f.stack } : {}), // a second stack's finding: the profile whose code checks found it (0.8.12)
    verdict: (s.verdicts || {})[L().fkey(f)] || null,
  });

  /* "2 files were changed by commands …: a.ts (known as of step 47, changed at 49, 50), …" for the reports (0.8.4), or ""
     when the log shows every file as the session left it; at most OUTDATED_SHOWN files are named */
  const OUTDATED_SHOWN = 5;
  function outdatedLine(s) {
    const list = s.outdated || [];
    if (!list.length) return "";
    const names = list.slice(0, OUTDATED_SHOWN).map((f) => I().t("outdated_file", { f: f.file, k: f.known, steps: f.steps.join(", ") }));
    if (list.length > OUTDATED_SHOWN) names.push(I().t("outdated_more", { n: list.length - OUTDATED_SHOWN }));
    return I().t("outdated_files", { n: list.length, list: names.join("; ") });
  }

  /* "11 code files … were not reviewed: …" (0.8.4), or "": the code the session wrote that its profile does not read */
  const UNREAD_SHOWN = 3;
  function unreadLine(s) {
    const groups = s.unread || [];
    if (!groups.length) return "";
    const list = groups.map(({ profile, files }) => {
      const names = files.slice(0, UNREAD_SHOWN).join(", ");
      const more = files.length > UNREAD_SHOWN ? ` ${I().t("outdated_more", { n: files.length - UNREAD_SHOWN })}` : "";
      return I().t("unread_group", { p: profile, list: names + more });
    });
    return I().t("unread_files", { n: groups.reduce((n, g) => n + g.files.length, 0), p: s.profile, list: list.join("; ") });
  }
  /* "2 code files of another language were checked with … as well …: qa-php for a.php, b.php" (0.8.12), or "": a second
     stack's files, which its profile's code checks read (Lens.secondStacks) */
  function stacksLine(s) {
    const groups = s.stacks || [];
    if (!groups.length) return "";
    const list = groups.map(({ profile, files }) => {
      const names = files.slice(0, UNREAD_SHOWN).join(", ");
      const more = files.length > UNREAD_SHOWN ? ` ${I().t("outdated_more", { n: files.length - UNREAD_SHOWN })}` : "";
      return I().t("unread_group", { p: profile, list: names + more });
    });
    return I().t("stacks_files", { n: groups.reduce((n, g) => n + g.files.length, 0), p: s.profile, list: list.join("; ") });
  }
  /* Whether the profile saw a test run or code it reads (Lens.sawWork), or something to report all the same: not a missing
     plan or specification, which says nothing of the work. In the owner's session of 14.12 the tests were Python and the
     profile qa-ts: "green", no findings, and the orchestrator took the work as checked (0.8.9). */
  const OF_THE_TASK = new Set(["no_spec", "stop_markers_missing"]);
  const checked = (s) =>
    [...(s.findings || []), ...(s.calibHidden || [])].some((f) => !OF_THE_TASK.has(f.check)) || L().sawWork(s.events, L().profile(s.profile));
  /* "This session looks like qa-python, not qa-ts: …" (Lens.profileHint, with no manifests), or "" */
  function profileLine(s) {
    const hint = s.profile === "qa-generic" ? null : L().profileHint(s.events, s.profile); // qa-generic reads any stack's runs
    if (!hint) return "";
    const why = hint.reasons.map((r) => I().t(r.kind === "run" ? "guess_run" : "guess_file", { x: r.text })).join("; ");
    return I().t("guess_report", { p: hint.profile, cur: s.profile, why });
  }
  const uncheckedLine = (s) => (checked(s) ? "" : I().t("unchecked", { p: s.profile }));
  /* The word for a report's verdict: "Not checked" when nothing was. The verdict itself stays a colour in the JSON, with
     checked: false beside it, as --fail-on and the list of sessions go by it */
  const verdictLabel = (r) => I().t("verdict_" + (r.checked === false ? "unchecked" : r.verdict));
  // what the reports say of the session's files: the lines above, those there are
  const fileNotes = (s) => [uncheckedLine(s), profileLine(s), outdatedLine(s), unreadLine(s), stacksLine(s)].filter(Boolean);

  /* "New tests: 12: 3 seen failing and passing, …" (0.9.1), or "": the tests the session added and what the log shows of each */
  function newTestsLine(s) {
    const list = s.newTests || [];
    if (!list.length) return "";
    const n = (red, green) => list.filter((x) => (x.failed != null) === red && (x.passed != null) === green).length;
    const parts = [
      ["nt_both", n(true, true)],
      ["nt_green", n(false, true)],
      ["nt_red", n(true, false)],
      ["nt_unknown", n(false, false)],
    ];
    return I().t("nt_line", {
      n: list.length,
      list: parts
        .filter(([, k]) => k)
        .map(([key, k]) => I().t(String(key), { n: k }))
        .join(", "),
    });
  }

  /* opts.context (the CLI's --ci): check names whose findings describe where the session ran, not how the agent worked.
     They leave findings for a list of their own, "context", and do not count in the verdict. */
  function json(s, opts = {}) {
    const context = opts.context || null;
    const findings = context ? s.findings.filter((f) => !context.has(f.check)) : s.findings;
    return {
      schema: "sessionlens/finding@1",
      session: s.name,
      task: s.task,
      profile: s.profile,
      created: s.created,
      verdict: L().verdict(findings),
      ...(checked(s) ? {} : { checked: false }), // "green" of nothing (0.8.9)
      metrics: s.metrics,
      spec: s.specParsed,
      ...(s.outdated && s.outdated.length ? { outdatedFiles: s.outdated } : {}),
      ...(s.unread && s.unread.length ? { unreadFiles: s.unread } : {}),
      ...(s.stacks && s.stacks.length ? { stacks: s.stacks } : {}),
      ...(s.newTests && s.newTests.length ? { newTests: s.newTests } : {}),
      findings: findings.map((f) => row(s, f)),
      ...(context ? { context: s.findings.filter((f) => context.has(f.check)).map((f) => row(s, f)) } : {}),
      hiddenByCalibration: hiddenRows(s),
      dropped: s.dropped || [],
    };
  }

  return { json, checked, modelOf, outdatedLine, unreadLine, stacksLine, profileLine, uncheckedLine, verdictLabel, fileNotes, newTestsLine };
});
