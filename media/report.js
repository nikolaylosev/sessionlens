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
  // what the reports say of the session's files: the lines above, those there are
  const fileNotes = (s) => [outdatedLine(s), unreadLine(s)].filter(Boolean);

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
      metrics: s.metrics,
      spec: s.specParsed,
      ...(s.outdated && s.outdated.length ? { outdatedFiles: s.outdated } : {}),
      ...(s.unread && s.unread.length ? { unreadFiles: s.unread } : {}),
      findings: findings.map((f) => row(s, f)),
      ...(context ? { context: s.findings.filter((f) => context.has(f.check)).map((f) => row(s, f)) } : {}),
      hiddenByCalibration: hiddenRows(s),
      dropped: s.dropped || [],
    };
  }

  return { json, modelOf, outdatedLine, unreadLine, fileNotes };
});
