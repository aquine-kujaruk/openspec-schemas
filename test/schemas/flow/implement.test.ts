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

  const stubKeepsWrites = () => {
    expect(framework).toContain("the stub keeps its literal data in local state and the action changes it, so that the journey's end-to-end test sees the result against the stubs");
    expect(framework).toContain("no store, no query cache, nothing else");
  };

  it("the stub behind `pay invoice 2` paints `Paid` once the action is done", stubKeepsWrites);

  it("the stub behind `cancel order O-1` paints `Cancelled` once the action is done", stubKeepsWrites);

  const failureTest = () => {
    // one test per operation the page calls, in the phase that replaces the stubs, at the page's failures file
    expect(framework).toContain("In the phase that replaces the stubs, after the real controllers are in, write for every page the change adds or changes its failure tests, at `src/<module>/test/e2e/<page>.failures.e2e.ts`: one test per operation the page calls.");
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

  it("the adapters skill teaches `an in-memory adapter`", () => {
    expect(adapters).toContain("give each in-memory adapter the set of its operations that fail: `constructor(private readonly failing: ReadonlySet<string> = new Set())`, and from each listed operation throw the module's domain exception with a `cause`");
  });

  it("the adapters skill teaches `the instance module`", () => {
    expect(adapters).toContain("the instance module picks the in-memory implementation, seeded with the approved spike's data, only in mode `e2e` (`import.meta.env.MODE === \"e2e\"`), and the HTTP adapter in every other mode, never on `DEV`");
    expect(adapters).toContain("The instance module builds that set, in mode `e2e`, from `globalThis.failingOperations`, which the end-to-end test of a page sets with `browser.addInitScript` before the page loads");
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
