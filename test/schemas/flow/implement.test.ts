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

// Spec flow/implement: Requirement "Verify walks every call of a backend's entries on the real local product".
describe("Rule: Verify walks every call of a backend's entries on the real local product", () => {
  const verify = read("schemas/shared/phases/verify/SKILL.md");

  function walksTheRealProduct(): void {
    expect(verify).toContain("In a backend, a procedure of topic `local-walk` is the walk of its entries");
    expect(verify).toContain("make every call it lists against the real local product, never against a double, and compare each answer with the one the procedure names, refusals included");
  }

  it("a backend walk where `every call gave the answer the procedure names` records `--procedure local-walk@local=passed`", () => {
    walksTheRealProduct();
    expect(verify).toContain("Record that walk as passed only when every call gave the answer the procedure names");
    expect(verify).toContain("`--procedure local-walk@local=passed`");
  });

  it("a backend walk where `one call gave another answer` records `--procedure local-walk@local=failed`", () => {
    walksTheRealProduct();
    expect(verify).toContain("and as failed otherwise");
    expect(verify).toContain("`--procedure local-walk@local=failed`");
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
