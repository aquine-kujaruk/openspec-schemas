import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("Rule: The implementer declares what a phase waits on before it yields", () => {
  const skill = readFileSync(new URL("../../../schemas/shared/phases/implement/SKILL.md", import.meta.url), "utf8");

  it("the implement skill tells the agent to run `pnpm exec factory stage wait <change> --on helper` when `a helper builds the phase`", () => {
    expect(skill).toContain("When you end a turn because a helper is building the phase, first run `pnpm exec factory stage wait <change> --on helper`.");
    expect(skill).toContain("The wait ends by itself when a helper finishes with the checks passing");
  });

  it("the implement skill tells the agent to run `pnpm exec factory stage wait <change> --on person` when `the next task is one only the person takes`", () => {
    expect(skill).toContain("ask them for it, then run `pnpm exec factory stage wait <change> --on person` before you end the turn.");
    expect(skill).toContain("it still reports a failing check");
    expect(skill).toContain("when the person's task is ticked");
  });
});

const read = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8");

// Spec flow/implement: Requirement "The spike workstream builds the approved screens and writes their end-to-end tests".
describe("Rule: The spike workstream builds the approved screens and writes their end-to-end tests", () => {
  const framework = read("schemas/clean-react/workstreams/react-framework/SKILL.md");
  const implement = read("schemas/shared/phases/implement/SKILL.md");

  it("the journey `cancel a pending order` is `passing against the stub controllers` once `react-framework, its screens against stubs` is built", () => {
    expect(framework).toContain("Run `pnpm exec factory gauge run e2e` until they pass against the stubs");
    expect(implement).toContain("writes the end-to-end test of each journey the screen lists under the end-to-end root of the screen's module (`src/<module>/test/e2e/` at the defaults), passing against the stubs");
  });

  it("the journey `cancel a pending order` is `passing against the in-memory adapters` once `react-framework, its real controllers after the core` is built", () => {
    expect(framework).toContain("The body of each stub is replaced by queries, mutations, stores and view-models, keeping the shape the JSX reads.");
    expect(framework).toContain("The end-to-end tests written against the stubs are the proof of both parts.");
    expect(framework).toContain("the same rows, totals and messages show once the real controllers are behind the screens");
    expect(implement).toContain("Those tests keep passing with `pnpm exec factory gauge run e2e` as the real code takes the stubs' place");
  });

  it("the screens start once the core of their product is closed, with no wait before the real controllers", () => {
    expect(framework).toContain("The phase starts with the phases of the core closed.");
    expect(framework).toContain("the real controllers, follows with no wait between");
    expect(implement).toContain("starts once the phases of the core of its product are closed, and begins with its own");
  });

  const stubKeepsWrites = () => {
    expect(framework).toContain("the stub keeps its literal data in local state and the action changes it, so that the journey's end-to-end test sees the result against the stubs");
    expect(framework).toContain("no store, no query cache, nothing else");
  };

  it("the stub behind `pay invoice 2` paints `Paid` once the action is done", stubKeepsWrites);

  it("the stub behind `cancel order O-1` paints `Cancelled` once the action is done", stubKeepsWrites);

  const failureTest = () => {
    // one test per operation the page calls, once the stubs are replaced, at the page's failures file
    expect(framework).toContain("At the end of the phase, after the real controllers are in, write for every page the change adds or changes its failure tests, at `src/<module>/test/e2e/<page>.failures.e2e.ts`: one test per operation the page calls.");
    // each test switches its operation to fail before the page loads and checks the state the screen lists
    expect(framework).toContain("Each test switches its operation to fail before the page loads, and checks the state the screen lists for that failure");
    expect(framework).toContain("browser.addInitScript((operations) => { globalThis.failingOperations = operations; }");
    expect(framework).toContain("A stub has no failure path");
  };

  it("the page `orders-list` failing on `listOrders` shows `the orders section says it could not load, with Retry`", failureTest);

  it("the page `orders-list` failing on `cancelOrder` shows `the order stays Pending and a notice says why`", failureTest);

  it("the react-framework skill places `the end-to-end test of a journey` at `src/<module>/test/e2e/<journey>.e2e.ts`", () => {
    expect(framework).toContain("write its end-to-end test at `src/<module>/test/e2e/<journey>.e2e.ts`, in the module of its screen");
    expect(framework).toContain("its `tests` as `src/*/test/e2e/**/*.e2e.ts`");
    expect(framework).not.toContain("`test/e2e/");
  });

  it("the react-framework skill places `the failure tests of a page` at `src/<module>/test/e2e/<page>.failures.e2e.ts`", failureTest);

  it("the react-framework skill places `a helper the journeys of several modules share` at `src/shared/test/e2e/<name>.fixture.ts`", () => {
    expect(framework).toContain("a helper the journeys of several modules share is a fixture at `src/shared/test/e2e/<name>.fixture.ts`");
    expect(framework).toContain("nothing lives in the product's own `test/` folder");
  });
});

// Spec flow/implement: Requirement "The adapters workstream proves each HTTP adapter against the real API".
describe("Rule: The adapters workstream proves each HTTP adapter against the real API", () => {
  const adapters = read("schemas/shared/cores/clean-core/workstreams/adapters/SKILL.md");

  it("the adapters skill teaches `an HTTP adapter`", () => {
    expect(adapters).toContain("write one contract test for each HTTP adapter the change adds or changes, at `test/integration/<module>/<x>-adapter.test.ts`, beside the adapter `<x>.adapter.ts` it proves");
    expect(adapters).toContain("The test runs the adapter against the real API, composed in-process when the repository holds the API and started locally otherwise.");
    expect(adapters).toContain("It seeds the API through the API's own routes, parses the records of every operation the adapter offers and expects each failure the adapter translates as its domain exception.");
    expect(adapters).not.toContain("No product tests for now");
  });

  it("the adapters skill teaches `the instance module`", () => {
    expect(adapters).toContain("the instance module picks the in-memory implementation only in mode `e2e` (`import.meta.env.MODE === \"e2e\"`), and the HTTP adapter in every other mode, never on `DEV`");
    expect(adapters).toContain("The instance module builds that set, in mode `e2e`, from `globalThis.failingOperations`, which the end-to-end test of a page sets with `browser.addInitScript` before the page loads");
  });
});

// Spec flow/implement: Requirement "The infrastructure workstream writes the in-memory adapters with the integration tests".
describe("Rule: The infrastructure workstream writes the in-memory adapters with the integration tests", () => {
  const infrastructure = read("schemas/shared/cores/clean-core/workstreams/infrastructure/SKILL.md");
  const adapters = read("schemas/shared/cores/clean-core/workstreams/adapters/SKILL.md");

  it("the infrastructure skill teaches `an in-memory adapter`", () => {
    expect(infrastructure).toContain("write its in-memory adapter once, in one file at `test/integration/<module>/adapters/in-memory-<x>.adapter.ts`");
    expect(infrastructure).toContain("never a class inside a test and never a file in the source");
    expect(adapters).toContain("This workstream writes no in-memory adapter");
  });

  it("the infrastructure skill teaches `an operation that fails`", () => {
    expect(infrastructure).toContain("it also takes the set of its operations that fail, `constructor(private readonly failing: ReadonlySet<string> = new Set())`, and throws the module's domain exception, with a `cause`, from each listed operation");
  });
});

// Spec flow/implement: Requirement "The framework workstream of a backend writes the end-to-end tests of its entries".
describe("Rule: The framework workstream of a backend writes the end-to-end tests of its entries", () => {
  const framework = read("schemas/clean-backend/workstreams/backend-framework/SKILL.md");
  const implement = read("schemas/shared/phases/implement/SKILL.md");
  const verify = read("schemas/shared/phases/verify/SKILL.md");

  it("the `backend-framework` skill tells the agent `where the end-to-end test of an entry lives`", () => {
    expect(framework).toContain("write `src/<module>/test/e2e/<entry>.e2e.ts` in the module of the entry: one test per call the entry answers");
    expect(framework).toContain("`src/<module>/test/e2e/` (the end-to-end tests of the module's entries and their fixtures)");
  });

  it("the `backend-framework` skill tells the agent `to import only the test library and fixtures`", () => {
    expect(framework).toContain("It imports the test library and fixtures, nothing from the product's source (`e2e-test-knows-only-the-call`)");
    expect(framework).not.toContain("Test requests with `app.fetch`");
  });

  it("the `backend-framework` skill tells the agent `to start the product once per worker from the fixture of its transport`", () => {
    expect(framework).toContain("How the product is called is one fixture per transport, `src/shared/test/e2e/<transport>.fixture.ts`, written from the product's `local-run` procedure");
    expect(framework).toContain("the tests of a worker share one product, started once per worker and never once per test");
    expect(framework).toContain("targets: [{ name: \"server\", platform: \"http\" }]");
  });

  it("the `implement` skill tells the agent `to close a phase that has an end-to-end task with the end-to-end gauge, screens or not`", () => {
    expect(implement).toContain("A phase with an end-to-end task closes with `pnpm exec factory gauge run e2e` passing, whether or not the plan lists screens.");
    expect(implement).toContain("In a backend, `backend-framework` writes the end-to-end tests of each entry the phase adds or changes");
  });

  it("the `verify` skill tells the agent `that a production-walk procedure is carried out only after the deploy`", () => {
    expect(verify).toContain("A backend has no local walk: its end-to-end tests are the local proof of its entries, and `work-order inspect` runs them whether or not the plan lists screens.");
    expect(verify).toContain("A procedure of topic `production-walk` is tagged `@env:prod`: review it by reading, and carry it out only after the deploy.");
  });
});

// Spec flow/implement: Requirement "The fixture a backend's skill shows stops what it starts".
describe("Rule: The fixture a backend's skill shows stops what it starts", () => {
  const framework = read("schemas/clean-backend/workstreams/backend-framework/SKILL.md");
  const start = framework.indexOf("// src/shared/test/e2e/http.fixture.ts");
  const fixture = framework.slice(start, framework.indexOf("```", start));

  it("the `backend-framework` skill shows a fixture that `starts the product in a process group of its own and stops the whole group`", () => {
    expect(fixture).toContain("detached: true");
    expect(fixture).toContain('process.kill(-group, "SIGTERM")');
    expect(fixture).not.toContain("product.kill()");
  });

  it("the `backend-framework` skill shows a fixture that `gives the product only the variables its command names`", () => {
    expect(fixture).toContain('env: { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "", PORT: String(port) }');
    expect(fixture).not.toContain("...process.env");
  });

  it("the `backend-framework` skill shows a fixture that `calls the product until it answers`", () => {
    expect(fixture).toContain('if (await call("/").catch(() => null)) return { call };');
    expect(fixture).toContain("the product stopped with ${ended} before it answered");
    expect(fixture).toContain("the product did not answer in 30 s");
    expect(fixture).not.toContain("stdout.once");
  });

  it("the `backend-framework` skill shows a fixture that `starts the product from the first test that asks for it`", () => {
    const body = fixture.slice(fixture.indexOf("export const test"));

    expect(body).toContain("started ??= start();");
    expect(fixture.slice(0, fixture.indexOf("export const test"))).not.toContain("= start()");
  });

  it("the `backend-framework` skill warns the agent `that the test library evaluates a fixture file in the runner too`", () => {
    expect(framework).toContain("The test library evaluates a fixture file in the runner as well as in each worker, so nothing may start at module level");
  });

  it("the `backend-framework` skill warns the agent `that a call which sets the host header goes through node:http`", () => {
    expect(framework).toContain("Node's `fetch` drops a `host` header, so a call that sets one goes through `node:http`.");
  });
});

// Spec flow/implement: Requirement "The framework skills say what the duplication limit counts among end-to-end files".
describe("Rule: The framework skills say what the duplication limit counts among end-to-end files", () => {
  it.each([
    ["backend-framework", "schemas/clean-backend/workstreams/backend-framework/SKILL.md"],
    ["react-framework", "schemas/clean-react/workstreams/react-framework/SKILL.md"],
  ])("the `%s` skill says the duplication limit `leaves end-to-end tests out and counts fixtures`", (_skill, path) => {
    expect(read(path)).toContain("`duplication-below-threshold` leaves every `*.e2e.ts` out and counts the fixtures");
  });
});

// Spec flow/implement: Requirement "Verify walks every action of a web product in the real local app".
describe("Rule: Verify walks every action of a web product in the real local app", () => {
  const verify = read("schemas/shared/phases/verify/SKILL.md");

  function walksTheRealApp(): void {
    expect(verify).toContain("A procedure of topic `local-walk` is the walk of a web product, and it runs on the real local app");
    expect(verify).toContain("serve the product with its `local-run` procedure in development mode, with its HTTP adapters against the local API and the data that API already holds, never in mode `e2e`, and perform every action the procedure lists");
  }

  it("a walk where `every action reached its result` records `--procedure local-walk@local=passed`", () => {
    walksTheRealApp();
    expect(verify).toContain("Record the walk as `--procedure local-walk@local=passed` only when every action reached the result the procedure names");
  });

  it("a walk where `one action did not reach its result` records `--procedure local-walk@local=failed`", () => {
    walksTheRealApp();
    expect(verify).toContain("and as `--procedure local-walk@local=failed` otherwise, which makes the change not verified");
  });
});

// Spec flow/implement: Requirement "Verify proves the crossing of several products on the real local ones".
describe("Rule: Verify proves the crossing of several products on the real local ones", () => {
  const verify = read("schemas/shared/phases/verify/SKILL.md");

  it.each([
    ["every scenario reached its end", "--procedure <slug>@local=passed", "Record it as `--procedure <slug>@local=passed` only when it reached every product it names and every scenario that crosses left its result in the last one"],
    ["one scenario stopped, or met a double", "--procedure <slug>@local=failed", "and as `--procedure <slug>@local=failed` when one stopped, met a double"],
    ["an effect did not come in the time it gives", "--procedure <slug>@local=failed", "left no effect in the time it had"],
    ["a product it names was never reached", "--procedure <slug>@local=failed", "or never reached a product the walk names"],
  ])("a crossing where `%s` records `%s`", (_reached, _outcome, sentence) => {
    expect(verify).toContain("serve together the products it names, each with its `local-run` procedure in development mode, over what really joins them (a call, an event, a queue, a schedule, a shared store) and none replaced by a double");
    expect(verify).toContain("wait for it where the walk says it is seen, for as long as the walk gives it");
    expect(verify).toContain("the checks and tests of each product alone never stand for it");
    expect(verify).toContain(sentence);
  });
});

// Spec flow/implement: Requirement "What shows up while building is judged by the approved scenarios".
describe("Rule: What shows up while building is judged by the approved scenarios", () => {
  const implement = read("schemas/shared/phases/implement/SKILL.md");
  const feedback = read("schemas/shared/phases/feedback/SKILL.md");

  it.each([
    ["work an approved scenario needs", "a task or a step of this change, with no new approval", "When it does, it is a task or a step of this change: add it to the phase of its workstream and build it, with no new change and no new approval.", "What serves one is a task or a step of this change, with no new change and no new approval."],
    ["work no approved scenario needs", "a new intention, recorded outside this change, that nothing waits for", "When it does not, it is a new intention: record it outside this change, where the project keeps its intentions, and go on. The work in progress never waits for it.", "What serves none is a new intention: record it outside this change, where the project keeps its intentions"],
    ["an approved scenario false or impossible", "a question for the person", "When an approved scenario turns out false or impossible, stop: that alters what the person approved, so raise it as above and ask them.", "or an approved one turns out false or impossible, what they approved is altered: it is a question for the person"],
  ])("`%s` is treated as `%s`", (_found, _treatment, whileBuilding, whileTakingFeedback) => {
    expect(implement).toContain("does it serve an approved scenario?");
    expect(implement).toContain(whileBuilding);
    expect(feedback).toContain(whileTakingFeedback);
  });
});

// Spec flow/implement: Requirement "The implementer takes the change from where it lives".
describe("Rule: The implementer takes the change from where it lives", () => {
  const implement = read("schemas/shared/phases/implement/SKILL.md");

  it("an implementer whose checkout `lacks the change`, with artifacts in `GitHub`, starts from `the plan's issue`", () => {
    expect(implement).toContain("When the open changes live in GitHub and your checkout lacks the change, take it from there before step 1");
    expect(implement).toContain("in a new worktree, run `pnpm exec factory work-order take [<change>]`");
    expect(implement).toContain("then put that worktree on the branch it prints");
    expect(implement).toContain("run `pnpm exec factory artifact publish <change>` now that the phase is closed");
  });

  const startsFromItsFiles = () => {
    expect(implement).toContain("A checkout that holds the change starts from the files it has.");
  };

  it("an implementer whose checkout `holds the change`, with artifacts in `GitHub`, starts from `the files it has`", startsFromItsFiles);

  it("an implementer whose checkout `holds the change`, with artifacts in `the local folder`, starts from `the files it has`", startsFromItsFiles);
});

// Spec flow/implement: Requirement "A phase that waits for the person leaves its question in the issue".
describe("Rule: A phase that waits for the person leaves its question in the issue", () => {
  const implement = read("schemas/shared/phases/implement/SKILL.md");

  it("the implement skill says `write it in the phase that needs it, with what to do and where, and publish` about `what to do with the question`", () => {
    expect(implement).toContain("Write the question in the text of the phase that needs it");
    expect(implement).toContain("what to do, where, and a link to what they have to look at");
    expect(implement).toContain("In a GitHub project, publish the change.");
  });

  it("the implement skill says `go on with every phase that does not depend on the answer` about `the other phases`", () => {
    expect(implement).toContain("Go on with every phase that does not depend on the answer");
  });

  it("the implement skill says `end the session instead of keeping the machine on` about `nothing left to build`", () => {
    expect(implement).toContain("Never keep a machine on for the person.");
    expect(implement).toContain("When nothing is left to build without the answer, declare the wait on the person, say what is missing and end the session.");
  });

  it("the implement skill says `it counts only when the person wrote it` about `an answer written in the issue`", () => {
    expect(implement).toContain("The answer counts only when the person wrote it, in the issue or in the conversation: check who wrote a comment before you follow it.");
  });
});

// Spec flow/implement: Requirement "Every pending phase is built in one run, in order".
describe("Rule: Every pending phase is built in one run, in order", () => {
  const implement = read("schemas/shared/phases/implement/SKILL.md");

  it("the implement skill asks the route, starts each phase by its number and hands a helper its brief", () => {
    expect(implement).toContain("`pnpm exec factory work-order route <change>` prints what each phase waits for");
    expect(implement).toContain("2. `pnpm exec factory stage start <change> <phase>`, with the number of a phase the route says may start");
    expect(implement).toContain("Hand that helper what `pnpm exec factory stage brief <change> <phase>` prints, never a text you compose");
  });

  it.each([3, 2, 1])("a run on a change with `%i` pending phase(s) leaves `0`", () => {
    expect(implement).toContain("One run builds every phase of the plan that has an unchecked task, then verifies the change, without asking the person between phases.");
    expect(implement).toContain("Phases that share only signatures already written may be built at the same time, each by a helper");
    expect(implement).toContain("they are closed in the plan's order, each by its verification task, and the last one starts only when every other is closed");
    expect(implement).toContain("it starts the next phase with unchecked tasks, and you go on from step 3");
  });

  it("checks what each task touched by its module and workstream, and leaves the close of a phase to the command", () => {
    expect(implement).toContain("run `pnpm exec factory module check <module> --workstream <workstream>` for the module you touched");
    expect(implement).toContain("close it with `pnpm exec factory stage certify <change> <phase>`");
    expect(implement).toContain("Never write that commit, or its trailers, by hand.");
    expect(implement).toContain("merge its branch with its commits intact, never squashed or rebased, and run `pnpm exec factory stage certify <change>`");
    expect(read("schemas/shared/phases/verify/SKILL.md")).toContain("A closing commit is written by the command and never by hand");
    expect(read("schemas/shared/phases/feedback/SKILL.md")).toContain("Reopening a phase removes no commit");
    expect(read("schemas/shared/instructions/flow.md")).toContain("The branch of a change reaches `main` with its commits intact, by a merge commit, never squashed or rebased");
  });

  it.each([
    ["app-domain", "schemas/shared/cores/clean-core/workstreams/app-domain"],
    ["infrastructure", "schemas/shared/cores/clean-core/workstreams/infrastructure"],
    ["adapters", "schemas/shared/cores/clean-core/workstreams/adapters"],
    ["modules", "schemas/shared/cores/clean-core/workstreams/modules"],
    ["backend-framework", "schemas/clean-backend/workstreams/backend-framework"],
    ["react-framework", "schemas/clean-react/workstreams/react-framework"],
  ])("the skill of `%s` names its own check, and no command of another tool", (workstream, folder) => {
    const skill = read(`${folder}/SKILL.md`);

    expect(skill).toContain(`pnpm exec factory module check <module> --workstream ${workstream}`);
    expect([skill, implement].filter((text) => /\bvp run\b|Vite Plus/.test(text))).toEqual([]);
  });

  it("a run on a change with `0` pending phase(s) leaves `0`", () => {
    expect(implement).toContain("When it prints that every task is done, follow the `verify` skill.");
  });

  it("a run whose phase `none` of `3` meets `nothing` builds `3` phase(s)", () => {
    expect(implement).toContain("The run stops early only when feedback is raised, when a check keeps failing and you cannot make it pass, or when something only the person can give is missing");
  });

  it("a run whose phase `2` of `3` meets `a decision the plan does not settle` builds `1` phase(s)", () => {
    expect(implement).toContain("When a task needs one the plan does not settle, stop the phase with the plan and the delta specs as they are, and raise it");
  });

  it("a run whose phase `3` of `3` meets `a key only the person can add` builds `2` phase(s)", () => {
    expect(implement).toContain("when something only the person can give is missing (a key, approval to read `prod`): then tell the person exactly what it is.");
    expect(implement).toContain("Go on with every phase that does not depend on the answer");
    expect(implement).toContain("The last phase, which joins the others, waits with the one that is blocked.");
  });

  it("a run whose phase `1` of `2` meets `a check the agent cannot make pass` builds `0` phase(s)", () => {
    expect(implement).toContain("when a check keeps failing and you cannot make it pass");
    expect(implement).toContain("run the check of the workstream it names and tick it when it passes");
  });

  it("once `0` phase(s) are left, the run `verifies the change`", () => {
    expect(implement).toContain("When it prints that every task is done, follow the `verify` skill.");
  });
});

// Spec flow/implement: Requirement "The seams of a phase exist before any workstream starts".
describe("Rule: The seams of a phase exist before any workstream starts", () => {
  const implement = read("schemas/shared/phases/implement/SKILL.md");

  it.each([3, 0])("a phase declaring `%i` seam(s) has them when its first workstream starts", () => {
    expect(implement).toContain("Before the first task of the first phase starts, write every seam the phases of the plan declare, signed exactly as the plan signs it: from then on no phase waits for another's signature.");
  });
});
