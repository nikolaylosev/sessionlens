// @ts-check
/* One analysis of a session, shared by the panel (src/webview/analysis.js) and the CLI (phase 11): the checks, the
   specification check, the lint engines, calibration and the Rules tab's overrides, in that order. No window and no
   panel state: what the panel keeps in its state comes in as options, so the same session gives the same findings in
   both. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else /** @type {any} */ (root).LensAnalyze = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const L = () => (typeof Lens !== "undefined" ? Lens : require("./lens.js"));
  const S = () => (typeof LensSpec !== "undefined" ? LensSpec : require("./spec.js"));
  const LI = () => (typeof LensLint !== "undefined" ? LensLint : require("./lint.js"));
  const R = () => (typeof LensRules !== "undefined" ? LensRules : require("./rules.js"));

  /* s: a session ({ profile, events, spec, findings, verdicts, task }). It gets findings, coverage, specParsed,
     suppressed, calibHidden, metrics, outdated, stacks and unread (only when there are such files), newTests (when there are
     any), task, lintNote / lintWhy / lintLog,
     and lintPending while a lint engine is still loading (not a final result). opts.settings: lint on or off and the
     engines' settings; opts.calibStats: verdict counts per check and source (Lens.calibrate); opts.overrides: the Rules
     tab's edits, as a rules.json gives them; opts.newTests: false leaves the list of new tests out (0.9.2), for the
     agents' hooks, which do not show it. */
  function analyze(s, opts = {}) {
    const lens = L();
    const settings = opts.settings || {};
    const overrides = opts.overrides || {};
    const cfg = lens.profile(s.profile);
    lens.recountUnittest(s); // a session imported before 0.8.6: the assertions of Python's unittest
    cfg.spec_text = s.spec || ""; // what the task says, beside the messages (peeked_at_src_before_plan, 0.8.9)
    // the session's own profile reads its steps without the text of another stack's files (0.8.12, ownEvents)
    const own = { ...s, events: lens.ownEvents(s.events, cfg) };
    const formal = lens.runChecks(own.events, cfg);
    const gherkin = lens.gherkinChecks(s.events); // profile-agnostic: runs on any .feature file regardless of s.profile
    const spec = S().parse(s.spec || "");
    const sc = S().checks(spec, own.events, cfg.language);
    const ai = (s.findings || []).filter((f) => f.source === "ai");
    let base = formal;
    s.lintNote = "";
    delete s.lintPending;
    if (settings.lint !== false) {
      const lr = LI().run(own, cfg, settings);
      s.lintNote = lr.note;
      s.lintWhy = lr.why || [];
      s.lintLog = lr.log || [];
      if (lr.pending) s.lintPending = true; // the engine is still loading here: not a final result
      if (lr.ran) base = LI().merge(formal, lr.findings, lens.lintLanguage(cfg)); // supersede only when the linter actually parsed
    }
    /* a second stack (0.8.12): the code files of another stack's language get its code checks and its lint engine, each
       finding marked with that profile (stack). An engine still loading here is asked for, and the analysis is not final
       until it has run (lintPending), as with the session's own engine. */
    const stacks = lens.secondStacks(s.events, cfg);
    const mine = new Set(base.map((f) => lens.fkey(f)));
    for (const st of stacks) {
      const c2 = lens.stackCfg(st.profile, cfg);
      const ev2 = lens.stackEvents(s.events, c2);
      let f2 = lens.runChecks(ev2, c2);
      if (settings.lint !== false) {
        const lang = lens.lintLanguage(c2);
        const lr = LI().run({ ...s, events: ev2 }, c2, settings);
        if (lr.pending) {
          s.lintPending = true;
          if (typeof LI().ensure === "function") LI().ensure(lang);
        }
        if (lr.ran) f2 = LI().merge(f2, lr.findings, lang);
      }
      for (const f of lens.temporaryFindings(f2, ev2, c2)) if (!mine.has(lens.fkey(f))) base.push({ ...f, stack: st.profile });
    }
    if (stacks.length) s.stacks = stacks;
    else delete s.stacks;
    // phase 8: calibration per check and source, after the merge (a superseded regex finding is gone before it) and
    // before the Rules tab's overrides
    // a test file the agent made, ran green and deleted is its own check, not what the session leaves (0.1.140)
    // a skip with a condition and a reason is medium, the linter's finding on it too (0.8.13)
    const kept = lens.lowerReasonedSkips(lens.temporaryFindings([...base, ...gherkin, ...sc.findings, ...ai], own.events, cfg), s.events);
    const cal = lens.calibrate(kept, opts.calibStats, overrides);
    s.findings = lens.sortFindings(R().apply(cal.findings, overrides));
    s.coverage = sc.coverage;
    s.specParsed = { n: spec.requirements.length, oos: spec.outOfScope.length, hasIds: spec.requirements.some((r) => !r.auto) };
    s.suppressed = cal.suppressed;
    s.calibHidden = cal.hidden; // what an "off" check found: counted for calibration, never shown
    lens.carryVerdicts(s); // a verdict on a finding the new version words differently stays with it (0.1.116)
    // the steps of an Import again, new numbers for old (0.8.11): until an analysis with every engine has moved the verdicts
    if (!s.lintPending) delete s.renumbered;
    s.metrics = lens.metrics(own.events, cfg);
    // the files whose text at the end the log does not show: a command changed them after the last one it does (0.8.4)
    const outdated = lens.outdatedFiles(own.events, cfg);
    if (outdated.length) s.outdated = outdated;
    else delete s.outdated;
    // and the code files of another stack, which this profile does not read (0.8.4), unless a second stack checked them
    const unread = lens.unreadFiles(own.events, cfg).filter((g) => !stacks.some((x) => x.profile === g.profile));
    if (unread.length) s.unread = unread;
    else delete s.unread;
    // the tests it added, and whether the log shows each green and red (0.9.1): a reference, no finding
    const added = opts.newTests === false ? [] : S().newTests(own.events, cfg);
    if (added.length) s.newTests = added.slice(0, 1000);
    else delete s.newTests;
    s.task = s.task || lens.taskId(s.events);
    return s;
  }

  return { analyze };
});
