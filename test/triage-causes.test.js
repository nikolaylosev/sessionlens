"use strict";
/* fix_after_fail_without_triage and a failure put down to the test environment or to a platform change (0.8.4). The
   owner's project triages by five causes: the stand, the test, the catalog (its specification), a platform change, the
   application. SessionLens knew the test and the application; the others read as no triage, high. Now each is one. A test
   edited all the same is medium, with a message of its own: a test does not repair an environment, and after a platform
   change it needs grounds. Only words that blame count, not a place ("на стенде") nor a denial. On 473 real sessions
   nothing changes: the agents had not written these causes before an edit yet. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./helpers");

const { Lens } = load();
const cfg = Lens.profile("qa-ts");
const SPEC = "e2e/cart.spec.ts";
const CODE = (n) => `test('total', () => {\n  expect(total).toBe(${n});\n});\n`;
const RED = {
  kind: "run_tests",
  cmd: "npx playwright test",
  text: "1 failed",
  tests: { passed: 0, failed: 1, errors: 0, failed_names: [`${SPEC}:1:1 › total`] },
};
const say = (text) => ({ kind: "message", text });
const think = (thought) => ({ kind: "run_other", cmd: "ls", thought });
const edit = (file = SPEC) => ({ kind: "edit", file, new_content: CODE(4), prev_content: CODE(3) });
const all = (...steps) => {
  const ev = [{ kind: "user", text: "Go" }, { kind: "write", file: SPEC, new_content: CODE(3) }, RED, ...steps].map((e, seq) => ({ seq, ...e }));
  return Lens.runChecks(ev, cfg);
};
const found = (...steps) =>
  all(...steps)
    .filter((f) => f.check === "fix_after_fail_without_triage")
    .map((f) => `${f.severity} #${f.seq} ${/no triage|test environment|platform change|not whose error|only in the agent's reasoning/.exec(f.message)[0]}`);

const BLOCK = (cls, rest = "") =>
  `### Триаж: E2E-cart-01, total\n\n**Улики:** стенд — все [ok]; каталог — \`qa/e2e/cart.md\`.\n**Класс:** ${cls}. **Почему:** остальное исключено.${rest}`;

test("the five causes of a triage block: each is a triage", () => {
  assert.deepEqual(found(edit()), ["high #3 no triage"]);
  for (const c of ["ошибка теста", "дефект каталога", "дефект спеки", "баг приложения"]) assert.deepEqual(found(say(BLOCK(c)), edit()), [], c);
  assert.deepEqual(found(say(BLOCK("стенд")), edit()), ["medium #4 test environment"]);
  assert.deepEqual(found(say(BLOCK("изменение платформы")), edit()), ["medium #4 platform change"]);
  // the evidence line alone names the stand and blames nothing
  assert.deepEqual(found(say("**Улики:** стенд — все [ok]."), edit()), ["high #4 no triage"]);
});

test("the environment repaired, or the code for the new platform: what the triage asks for", () => {
  for (const c of ["стенд", "изменение платформы"]) {
    assert.deepEqual(found(say(BLOCK(c)), edit("docker/compose.ts")), [], c);
    assert.deepEqual(found(say(BLOCK(c)), edit("docker/compose.ts"), edit("src/cart.ts")), [], c);
    // and the test after it, with no run between
    assert.match(found(say(BLOCK(c)), edit("docker/compose.ts"), edit())[0], /^medium #5 /, c);
  }
  // run again in between: red again needs a triage of its own, green is over
  assert.deepEqual(found(say(BLOCK("стенд")), edit("docker/compose.ts"), RED, edit()), ["high #6 no triage"]);
  const green = { kind: "run_tests", cmd: "npx playwright test", text: "1 passed", tests: { passed: 1, failed: 0, errors: 0, failed_names: [] } };
  assert.deepEqual(found(say(BLOCK("стенд")), edit("docker/compose.ts"), green, edit()), []);
});

test("a test after a platform change: with grounds no finding, and waiting for an answer is none", () => {
  for (const g of [
    " **Основание правки:** P-23 (проверка точнее требования).",
    " **Основание правки:** D-012.",
    " Принято отличие: новый текст ошибки.",
    " По этому тексту решение принято 11.12.",
    " The requirement asks for an error message, not for its words.",
    " The team accepted the new text.",
  ])
    assert.deepEqual(found(say(BLOCK("изменение платформы", g)), edit()), [], g);
  assert.deepEqual(found(say(BLOCK("изменение платформы", " **Основание правки:** нет — жду ответа. Каталог требует сообщение.")), edit()), [
    "medium #4 platform change",
  ]);
  // grounds do not turn a test into a repair of the environment
  assert.deepEqual(found(say(BLOCK("стенд", " Требование R1 не меняется.")), edit()), ["medium #4 test environment"]);
  // a message after it that blames nothing leaves the cause as it was
  assert.deepEqual(found(say(BLOCK("стенд")), say("Правлю."), edit()), ["medium #5 test environment"]);
  // a later message says whose error it is after all
  assert.deepEqual(found(say(BLOCK("стенд")), say("Нет, это ошибка теста: ожидал старую сумму."), edit()), []);
});

test("in plain words, English and Russian", () => {
  for (const t of [
    "This is an environment issue: the seed did not run.",
    "The problem is with the test environment.",
    "It fails because of the local environment.",
    "The dev server was not running.",
    "The container is down.",
    "Виноват стенд.",
    "Дело в стенде.",
    "Сбой стенда, повторю позже.",
    "Проблема со стендом.",
    "Падения вызваны самим тестовым стендом.",
    "Упал из-за окружения.",
    "Стенд не поднят.",
  ])
    assert.deepEqual(found(say(t), edit()), ["medium #4 test environment"], t);
  for (const t of [
    "This is a platform change.",
    "It is a breaking change of the router.",
    "The message changed in Kirby 4.9.8.",
    "The markup changed with the new version.",
    "Это изменение платформы.",
    "Текст ошибки изменился в новой версии.",
    "Упал из-за обновления ядра.",
  ])
    assert.deepEqual(found(say(t), edit()), ["medium #4 platform change"], t);
});

test("a place or a denial blames nothing", () => {
  for (const t of [
    "Прогнал на стенде, тест упал.",
    "На стенде ошибка: сумма 4.",
    "Дело не в стенде.",
    "Это не проблема стенда.",
    "Стенд ни при чём.",
    "I ran it in the test environment.",
    "It is not an environment issue.",
    "It isn't a platform change.",
    "The environment variable BASE_URL is set.",
    "I changed in 3 places.",
    "Поправлю тест под новую версию.",
  ])
    assert.deepEqual(found(say(t), edit()), ["high #4 no triage"], t);
  // denied once and blamed after it
  assert.deepEqual(found(say("It is not an environment issue of Docker, it is an environment issue of the seed."), edit()), ["medium #4 test environment"]);
});

test("in the reasoning only: half a triage, as the other causes are", () => {
  assert.deepEqual(found(think("Виноват стенд."), edit()), ["medium #4 only in the agent's reasoning"]);
  assert.deepEqual(found(think("Дело не в стенде."), edit()), ["high #4 no triage"]);
});

test("assumption_instead_of_question: a guess that the environment is at fault, after a red run, is a triage", () => {
  const assumed = (...steps) => all(...steps).filter((f) => f.check === "assumption_instead_of_question").length;
  assert.equal(assumed(say("Probably the total is 4."), edit()), 1);
  assert.equal(assumed(say("Probably this is an environment issue."), edit()), 0);
});
