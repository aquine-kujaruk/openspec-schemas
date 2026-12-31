import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BuilderTypeValueObject } from "../../../factory/maintenance/domain/value-objects/builder-type.value-object.ts";
import { build, BUILT, CHANGE, checkoutOf, DROP, NOT_CERTIFIED, NOT_CLOSED, opened, STALE } from "../support/implement-workflow.ts";
import { askedOf, INSPECT, judgedBy, verify } from "../support/verify-workflow.ts";

const read = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8");
const BUILDER = "schemas/shared/builders/builder.md";

// Spec flow/implement: Requirement "Every pending phase is built in one run, in order".
describe("Rule: Every pending phase is built in one run, in order", () => {
  const skill = read("schemas/shared/phases/implement/SKILL.md");

  const builder = read(BUILDER);
  const oneByOne = (pending: number) => [...Array.from({ length: pending }, (_phase, index) => opened(index + 1)), BUILT];

  it.each([3, 2, 1, 0])("a run on a change with `%i` pending phase(s) leaves `0`", async (pending) => {
    const { result, builders } = await build({ rounds: oneByOne(pending) });

    expect(result.state).toBe("built");
    expect(result.built).toHaveLength(pending);
    expect(builders).toHaveLength(pending);
    expect(skill).toContain("One run builds every pending phase, then verifies the change, without asking the person between phases.");
    expect(skill).toContain("You build nothing yourself");
  });

  it("a run whose phase `none` of `3` meets `nothing` builds `3` phase(s)", async () => {
    const { result, commands } = await build({ rounds: oneByOne(3) });

    expect(result.built).toHaveLength(3);
    expect(commands.filter((command) => command.startsWith("stage drop"))).toEqual([]);
  });

  it.each([
    [2, 3, "a decision the plan does not settle", 1, "A decision a user would notice, a signature the plan lacks or a rule future changes would inherit is the plan's."],
    [3, 3, "a key only the person can add", 2, "A key, or a step only the person can take, is theirs."],
    [1, 2, "a check the agent cannot make pass", 0, "do the same with a check you cannot make pass"],
  ] as const)("a run whose phase `%i` of `%i` meets `%s` builds `%i` phase(s)", async (stoppedAt, pending, _obstacle, phasesBuilt, says) => {
    const { result, commands } = await build({ rounds: oneByOne(pending), refused: stoppedAt, merges: [NOT_CLOSED] });

    expect(result).toMatchObject({ state: "stopped", phase: stoppedAt });
    expect(result.built).toHaveLength(phasesBuilt);
    expect(commands.filter((command) => command.startsWith("stage drop"))).toEqual([`stage drop ${CHANGE} --raise ${stoppedAt} --json`]);
    expect(builder).toContain(says);
    expect(builder).toContain("Leave the task unticked, raise what is missing and stop");
    expect(skill).toContain("Tell the person only what they alone can give.");
    expect(skill).toContain("Go on with every phase that does not depend on the answer");
  });

  it("once `0` phase(s) are left, the run `verifies the change`", async () => {
    expect((await build({ rounds: oneByOne(2) })).result.state).toBe("built");
    expect(skill).toContain("`built`: follow the `verify` skill.");
  });

  it.each([
    ["a ready change is to be built", "start the workflow factory-implement with the change", "Start the workflow `factory-implement` with `{ change }`"],
    ["the workflow answers built", "follow the verify skill", "`built`: follow the `verify` skill."],
    ["the order that started the build names models", "pass them to the workflow as models, unchanged", "when the order names models, those as `models`, unchanged"],
    ["the workflow answers stopped", "follow the feedback skill with what it raised", "`stopped`: follow the `feedback` skill with what it raised"],
    ["the session has no workflow tool", "run stage open, one helper per checkout and stage merge, by round", "With no workflow tool in this session, repeat this round by hand until `stage open` answers `built`"],
  ])("the implement skill the package installs tells the agent, when `%s`, to `%s`", (_situation, _action, says) => {
    expect(skill).toContain(says);
  });

  it("the round by hand is the one of the workflow: open, one helper per checkout, merge, and drop what cannot be closed", () => {
    for (const command of ["stage open <change> --json", "stage merge <change> <phase> --json", "stage drop <change> --raise <phase>"])
      expect(skill).toContain(`pnpm exec factory ${command}`);

    expect(skill).toContain("One helper of each `agentType` it names, all at once, on its `model` when it has one, whose prompt is three lines: the change, the phase and the checkout.");
  });

  it("holds in under 400 words only what the session in charge does", () => {
    expect(skill.replace(/^---\n[\s\S]*?\n---\n/, "").split(/\s+/).filter(Boolean).length).toBeLessThan(400);
    for (const ofTheBuilders of ["work-order route", "stage start", "module check", "stage brief"]) expect(skill).not.toContain(ofTheBuilders);
  });
});

// Spec flow/implement: Requirement "A builder holds its skill and reads its brief itself".
describe("Rule: A builder holds its skill and reads its brief itself", () => {
  const texts = Object.fromEntries(["builder", "seams", "phase", "step"].map((kind) => [kind, read(`schemas/shared/builders/${kind}.md`)]));
  const CORE_SKILL = read("schemas/shared/cores/clean-core/workstreams/app-domain/SKILL.md");
  const REACT_SKILL = read("schemas/clean-react/workstreams/react-framework/SKILL.md");
  const joined = { ...texts, "app-domain": `${texts.builder}\n${CORE_SKILL}`, "react-framework": `${texts.builder}\n${REACT_SKILL}` };
  const builders = BuilderTypeValueObject.allOf(joined, { declared: false, products: [{ name: "", root: ".", workstreams: ["app-domain", "react-framework"] }] });
  const fileOf = (name: string) => builders.find((builder) => builder.name === name)!.file;

  it.each([
    ["factory-app-domain", "tools", "Read, Edit, Write, Bash, Glob, Grep"],
    ["factory-app-domain", "disallowedTools", "mcp__*"],
    ["factory-app-domain", "omitClaudeMd", "true"],
    ["factory-step", "tools", "Bash"],
  ])("the builder `%s` has `%s` as `%s`", (name, field, value) => {
    expect(fileOf(name).split("\n")).toContain(`${field}: ${value}`);
  });

  it.each(["factory-app-domain", "factory-step"])("the builder `%s` has `model` as `absent`", (name) => {
    expect(fileOf(name)).not.toMatch(/^model:/m);
  });

  it.each([
    ["factory-app-domain", "text", "what every builder does, then the skill of app-domain", [texts.builder!.trim(), CORE_SKILL.trim()]],
    ["factory-app-domain", "first command", "factory stage brief of its change and phase", ["1. Run `cd <checkout> && pnpm exec factory stage brief <change> <phase>` first. What it prints is your whole task"]],
    ["factory-react-framework", "text", "what every builder does, then the skill of react-framework", [texts.builder!.trim(), REACT_SKILL.trim()]],
    ["factory-step", "text", "run the one command and answer what it printed", ["Run it once, exactly as it is written", "Then answer what it printed, unchanged"]],
    ["factory-seams", "text", "write each signature as its brief signs it", ["Write each signature exactly as the brief signs it", "Render first each of those that a signature you write imports and that does not exist yet, and no other"]],
  ])("the builder `%s` has `%s` as `%s`", (name, _field, _value, says) => {
    const places = says.map((part) => fileOf(name).indexOf(part));

    expect(places).not.toContain(-1);
    expect(places).toEqual(places.toSorted((one, other) => one - other));
  });

  it("no builder names a model by itself", () => {
    for (const { file } of builders) expect(file).not.toMatch(/^model:/m);
  });

  it("a builder reads its brief first, works only in its checkout and runs no git", () => {
    expect(texts.builder).toContain("1. Run `cd <checkout> && pnpm exec factory stage brief <change> <phase>` first. What it prints is your whole task");
    expect(texts.builder).toContain("Every command starts with `cd <checkout> &&`, and every path you read or write is absolute under it.");
    expect(texts.builder).toContain("Never run git.");
    expect(texts.builder).toContain("the completion gate checks the phase and writes the commit that closes it");
    expect(texts.builder).toContain('pnpm exec factory feedback manage <change> raise --from "the implement phase"');
    expect(texts.builder).not.toMatch(/`git |CLAUDE\.md|stage certify|stage merge/);
  });
});

// Spec flow/implement: Requirement "The implementer declares what a phase waits on before it yields".
describe("Rule: The implementer declares what a phase waits on before it yields", () => {
  const skill = read("schemas/shared/phases/implement/SKILL.md");

  it("the implement skill tells the agent to run `pnpm exec factory stage wait <change> --on person` when `the next task is one only the person takes`", () => {
    expect(skill).toContain("ask them, run `pnpm exec factory stage wait <change> --on person` and end the session");
    expect(skill).toContain("The wait ends when their task is ticked.");
    expect(skill).not.toContain("--on helper");
  });
});


// Spec flow/implement: Requirement "The spike workstream builds the approved screens and writes their end-to-end tests".
describe("Rule: The spike workstream builds the approved screens and writes their end-to-end tests", () => {
  const framework = read("schemas/clean-react/workstreams/react-framework/SKILL.md");
  const implement = read(BUILDER);

  it("the journey `cancel a pending order` is `passing against the stub controllers` once `react-framework, its screens against stubs` is built", () => {
    expect(framework).toContain("Run `pnpm exec factory gauge run e2e` until they pass against the stubs");
    expect(implement).toContain("write the end-to-end test of each journey the screen lists, passing against the stubs");
  });

  it("the journey `cancel a pending order` is `passing against the in-memory adapters` once `react-framework, its real controllers after the core` is built", () => {
    expect(framework).toContain("The body of each stub is replaced by queries, mutations, stores and view-models, keeping the shape the JSX reads.");
    expect(framework).toContain("The end-to-end tests written against the stubs are the proof of both parts.");
    expect(framework).toContain("the same rows, totals and messages show once the real controllers are behind the screens");
    expect(implement).toContain("The tests keep passing as the real code takes their place.");
  });

  it("the screens start once the core of their product is closed, with no wait before the real controllers", () => {
    expect(framework).toContain("The phase starts with the phases of the core closed.");
    expect(framework).toContain("the real controllers, follows with no wait between");
    expect(implement).toContain("their phase begins with its own `#### Screen` blocks");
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
  const builder = read(BUILDER);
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

  it("the `builder` skill tells the agent `to close a phase that has an end-to-end task with the end-to-end gauge, screens or not`", () => {
    expect(builder).toContain("A phase with an end-to-end task closes with `pnpm exec factory gauge run e2e` passing, whether or not the plan lists screens.");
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

  it("a walk where `every action reached its result` records `every cell of the walk answered clear`", () => {
    walksTheRealApp();
    expect(verify).toContain("The steps of the procedures of the plan are the cells of the checkpoint `walk`");
    expect(verify).toContain("Each action is one cell: `clear` only when it reached the result the procedure names");
  });

  it("a walk where `one action did not reach its result` records `a finding in the cell of that action`", () => {
    walksTheRealApp();
    expect(verify).toContain("and a finding in the cell of that action otherwise, which makes the change not verified");
  });
});

// Spec flow/implement: Requirement "Verify proves the crossing of several products on the real local ones".
describe("Rule: Verify proves the crossing of several products on the real local ones", () => {
  const verify = read("schemas/shared/phases/verify/SKILL.md");

  it.each([
    ["every scenario reached its end", "every cell of the walk answered clear", "Each step is one cell: `clear` only when it reached what the walk names"],
    ["one scenario stopped, or met a double", "a finding in the cell of that step", "and a finding in the cell of that step when it stopped, met a double"],
    ["an effect did not come in the time it gives", "a finding in the cell of that step", "left no effect in the time it had"],
    ["a product it names was never reached", "a finding in the cell of that step", "or never reached a product the walk names"],
  ])("a crossing where `%s` records `%s`", (_reached, _outcome, sentence) => {
    expect(verify).toContain("serve together the products it names, each with its `local-run` procedure in development mode, over what really joins them (a call, an event, a queue, a schedule, a shared store) and none replaced by a double");
    expect(verify).toContain("wait for it where the walk says it is seen, for as long as the walk gives it");
    expect(verify).toContain("The checks and tests of each product alone never stand for it");
    expect(verify).toContain(sentence);
  });
});

// Spec flow/implement: Requirement "Verification is run by a saved workflow of the package".
describe("Rule: Verification is run by a saved workflow of the package", () => {
  const run = () => verify({
    checkpoints: {
      "code-follows-plan": { families: { "spec-gap": { opens: [3, 0] }, interleaving: { opens: [16, 16, 0], raises: [9, 0] } } },
      walk: { kind: "walk", families: { "walk-step": { opens: [6, 0] } } },
      audit: { kind: "audit", warnings: 2 },
    },
  });

  it("the saved workflow of verification `asks `work-order inspect --json` first and last`", async () => {
    const { commands, calls } = await run();

    expect(commands.at(0)).toBe(INSPECT);
    expect(commands.at(-1)).toBe(INSPECT);
    expect(calls.at(-1)!.agentType).toBe("factory-step");
  });

  it("the saved workflow of verification `starts the finders of the families of one pass at once`", async () => {
    const { calls } = await run();
    const first = calls.findIndex(({ agentType }) => agentType === "factory-finder");

    expect(askedOf(calls.slice(first, first + 3))).toEqual(["spec-gap 1", "interleaving 1", "walk-step 1"]);
  });

  it("the saved workflow of verification `gives each finder the command `checkpoint brief` of its family`", async () => {
    const { finders } = await run();

    for (const { prompt } of finders) {
      const [change, brief, answer, ...rest] = prompt.split("\n");

      expect([change, rest]).toEqual([CHANGE, []]);
      expect(brief).toMatch(new RegExp(`^pnpm exec factory checkpoint brief ${CHANGE} code-follows-plan --family (?:spec-gap|interleaving) --part 1$`));
      expect(answer).toBe(`pnpm exec factory checkpoint answer ${CHANGE} code-follows-plan --from -`);
    }
  });

  it("the saved workflow of verification `asks a family again while its last pass raised a new finding`", async () => {
    expect(askedOf((await run()).finders).toSorted()).toEqual(["interleaving 1", "interleaving 1", "spec-gap 1"]);
  });

  it("the saved workflow of verification `starts one refuter per batch of findings, never one per finding`", async () => {
    const { refuters } = await run();

    expect(refuters.map(({ prompt }) => judgedBy(prompt).length)).toEqual([8, 1, 2]);
  });

  it("the saved workflow of verification `starts the walk with the agent type of the walker`", async () => {
    const { walkers, finders } = await run();

    expect(askedOf(walkers)).toEqual(["walk-step 1"]);
    expect(askedOf(finders)).not.toContain("walk-step 1");
  });

  it("the saved workflow of verification `runs each command of the factory through the agent type factory-step`", async () => {
    const { calls } = await run();
    const typesOf = (isCommand: boolean) => [...new Set(calls.filter(({ prompt }) => prompt.startsWith("pnpm exec factory ") === isCommand).map(({ agentType }) => agentType))].toSorted();

    expect(typesOf(true)).toEqual(["factory-step"]);
    expect(typesOf(false)).toEqual(["factory-finder", "factory-refuter", "factory-walker"]);
  });

  it("the saved workflow of verification `returns the verdict the command printed`", async () => {
    const { result, printed } = await run();

    expect(result).toBe(printed.at(-1));
  });

  const texts = Object.fromEntries(["finder", "refuter", "walker"].map((kind) => [kind, read(`schemas/shared/builders/${kind}.md`)]));
  const types = BuilderTypeValueObject.allOf(texts, { declared: false, products: [] });
  const linesOf = (name: string) => types.find((type) => type.name === name)!.file.split("\n");

  it.each([
    ["factory-finder", "no tool that writes a file", "tools: Read, Glob, Grep, Bash"],
    ["factory-finder", "no instruction of the project", "omitClaudeMd: true"],
    ["factory-finder", "no tool of a connected server", "disallowedTools: mcp__*"],
    ["factory-refuter", "no tool that writes a file", "tools: Read, Glob, Grep, Bash"],
  ])("the agent type `%s` of verification has `%s`", (name, _has, line) => {
    expect(linesOf(name)).toContain(line);
  });

  it("the agent type `factory-walker` of verification has `the tools of the session, to drive the real app`", () => {
    expect(linesOf("factory-walker").filter((line) => /^(?:tools|disallowedTools):/.test(line))).toEqual([]);
  });

  it("each agent type says how it hands in, that it changes no file, and carries no front matter of its own", () => {
    for (const says of Object.values(texts)) {
      expect(says).not.toMatch(/^---/);
      expect(says).toContain("reads plain lines from the standard input");
      expect(says).toContain("Change no file");
    }
  });

  const skill = read("schemas/shared/phases/verify/SKILL.md");

  it.each([
    ["start the saved workflow of verification with the change", "a change with no task left", ["Start the workflow `factory-verify` with `{ change }`"]],
    ["run the same commands by hand, one helper per brief", "a session that cannot start a workflow", [
      "Run the same commands by hand, one helper per brief", "`pnpm exec factory work-order inspect <change> --json`", "`pnpm exec factory checkpoint brief <change> <checkpoint> --family <family> --part <number>`",
      "`pnpm exec factory checkpoint answer <change> <checkpoint> --from -`", "Whoever raised a finding never judges it.",
    ]],
    ["follow the archive skill", "the verdict is verified", ["`verified`: the `archive` skill is next."]],
    ["follow the feedback skill, which the command already raised it for", "the verdict is not verified", ["`not verified`: the command already raised feedback on the phase that owns each file.", "then follow the `feedback` skill"]],
  ])("the verify skill tells the agent to `%s` when `%s`", (_step, _situation, says) => {
    for (const said of says) expect(skill).toContain(said);
  });

  it("a step nobody could try stays open, and is neither clear nor refuted", () => {
    expect(read("schemas/shared/builders/walker.md")).toContain("hand in nothing for it, neither `clear` nor a finding");
    expect(read("schemas/shared/builders/walker.md")).toContain("serve on that data and on no other");
    expect(read("schemas/shared/builders/refuter.md")).toContain("nobody has seen that step work, so that finding stands");
    expect(skill).toContain("a step nobody tried stays open, and never counts as clear");
  });

  it("the skills after it take each finding with its file, and read the checkpoints from their commits", () => {
    expect(read("schemas/shared/phases/feedback/SKILL.md")).toContain("with one `--finding` for each");
    expect(read("schemas/shared/phases/archive/SKILL.md")).toContain("It reads each checkpoint from the commit that attests it: it runs none and writes no commit.");
  });
});

// Spec flow/implement: Requirement "What shows up while building is judged by the approved scenarios".
describe("Rule: What shows up while building is judged by the approved scenarios", () => {
  const builder = read(BUILDER);
  const feedback = read("schemas/shared/phases/feedback/SKILL.md");

  it.each([
    ["work an approved scenario needs", "a task or a step of this change, with no new approval", "When it does, it is a task or a step of this change: build it, with no new change and no new approval.", "What serves one is a task or a step of this change, with no new change and no new approval."],
    ["work no approved scenario needs", "a new intention, recorded outside this change, that nothing waits for", "When it does not, it is a new intention: record it outside this change, where the project keeps its intentions (its `AGENTS.md` says where), and go on. The work in progress never waits for it.", "What serves none is a new intention: record it outside this change, where the project keeps its intentions"],
    ["an approved scenario false or impossible", "a question for the person", "When an approved scenario turns out false or impossible, stop: that alters what the person approved, so raise it as above for them to answer.", "or an approved one turns out false or impossible, what they approved is altered: it is a question for the person"],
  ])("`%s` is treated as `%s`", (_found, _treatment, whileBuilding, whileTakingFeedback) => {
    expect(builder).toContain("does it serve an approved scenario?");
    expect(builder).toContain(whileBuilding);
    expect(feedback).toContain(whileTakingFeedback);
  });
});

// Spec flow/implement: Requirement "The implementer takes the change from where it lives".
describe("Rule: The implementer takes the change from where it lives", () => {
  const implement = read("schemas/shared/phases/implement/SKILL.md");

  it("an implementer whose checkout `lacks the change`, with artifacts in `GitHub`, starts from `the plan's issue`", () => {
    expect(implement).toContain("When the open changes live in GitHub and your checkout lacks the change, run `pnpm exec factory work-order take [<change>]` in a new worktree");
    expect(implement).toContain("then put that worktree on the branch it prints");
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
    expect(implement).toContain("When nothing is left to build without it, ask them, run `pnpm exec factory stage wait <change> --on person` and end the session.");
  });

  it("the implement skill says `it counts only when the person wrote it` about `an answer written in the issue`", () => {
    expect(implement).toContain("The answer counts only when the person wrote it: check who did");
  });
});

// Spec flow/implement: Requirement "Every pending phase is built in one run, in order".
describe("What a builder checks as it works", () => {
  const implement = read("schemas/shared/phases/implement/SKILL.md");
  const builder = read(BUILDER);

  it("each task is checked as it is done, and the close of a phase is left to the gate", () => {
    expect(builder).toContain("After each task, run the check the brief names for the module you touched. Tick the task in `openspec/changes/<change>/plan.md` of the checkout once it passes.");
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
    expect([skill, implement, builder].filter((text) => /\bvp run\b|Vite Plus/.test(text))).toEqual([]);
  });
});

// Spec flow/implement: Requirement "The seams of a phase exist before any workstream starts".
describe("Rule: The seams of a phase exist before any workstream starts", () => {
  it.each([3, 0])("a phase declaring `%i` seam(s) has them when its first workstream starts", () => {
    expect(read("schemas/shared/builders/seams.md")).toContain("They exist before any phase starts, so that every builder writes against the same ones.");
    expect(read(BUILDER)).toContain("What the phase reads of others is signed already: build against it and wait for nobody's code.");
  });
});

// Spec flow/implement: Requirement "The saved workflow walks what the factory opens".
describe("Rule: The saved workflow walks what the factory opens", () => {
  it("over a change whose rounds open `phase 0; phases 1, 2, 3; phase 4; phase 5; built`, the workflow starts the builders `one; three at once; one; one` and answers `built, with six merges`", async () => {
    const { result, builders, together, commands } = await build({ rounds: [opened(0), opened(1, 2, 3), opened(4), opened(5), BUILT] });

    expect(together).toEqual([1, 3, 1, 1]);
    expect(builders).toHaveLength(6);
    expect(result).toEqual({ state: "built", change: CHANGE, built: [0, 1, 2, 3, 4, 5].map((phase) => ({ phase, title: `Phase ${phase}`, commit: `c${phase}` })) });
    expect(commands.filter((command) => command.startsWith("stage merge"))).toHaveLength(6);
  });

  it("over a change whose rounds open `built`, the workflow starts the builders `none` and answers `built, with no merge`", async () => {
    const { result, builders, commands } = await build({ rounds: [BUILT] });

    expect(result).toEqual({ state: "built", change: CHANGE, built: [] });
    expect(builders).toEqual([]);
    expect(commands).toEqual([`stage open ${CHANGE} --json`]);
  });

  it("over a change whose rounds open `refused: the plan is not approved`, the workflow starts the builders `none` and answers `stopped, with the finding`", async () => {
    const { result, builders } = await build({ rounds: [{ state: "refused", findings: ["the plan is not approved"] }] });

    expect(result).toEqual({ state: "stopped", change: CHANGE, reason: "the plan is not approved", built: [] });
    expect(builders).toEqual([]);
  });
});

// Spec flow/implement: Requirement "The workflow sends a refused phase back, and stops when it cannot be closed".
describe("Rule: The workflow sends a refused phase back, and stops when it cannot be closed", () => {
  it.each([
    ["a first merge that answers not closed, then merged", "starts a second builder with the pending task in its prompt", NOT_CLOSED, "not done: write the order"],
    ["a first merge that answers not certified, then merged", "starts a second builder with the failing zone in its prompt", NOT_CERTIFIED, "app-domain of orders is stale"],
  ])("when `%s`, the workflow `%s` and answers `built`", async (_refusal, _acts, refusal, finding) => {
    const { result, ofPhaseTwo } = await build({ rounds: [opened(1, 2), BUILT], merges: [refusal, { state: "merged" }] });

    expect(ofPhaseTwo.map(({ prompt }) => prompt.includes(finding))).toEqual([false, true]);
    expect(new Set(ofPhaseTwo.map(({ prompt }) => prompt.split("\n")[2]))).toEqual(new Set([`/home/ana/${CHANGE}--2`]));
    expect(result.state).toBe("built");
  });

  it.each([
    ["two merges that answer not closed", "drops the change raising phase 2", NOT_CLOSED, 2],
    ["a merge that answers conflict", "drops the change raising phase 2, with no second builder", { state: "conflict", findings: ["src/order.ts"] }, 1],
  ])("when `%s`, the workflow `%s` and answers `stopped, at phase 2`", async (_refusal, _acts, merge, started) => {
    const { result, ofPhaseTwo, commands } = await build({ rounds: [opened(1, 2), BUILT], merges: [merge] });

    expect(ofPhaseTwo).toHaveLength(started);
    expect(commands.at(-1)).toBe(DROP);
    expect(result).toMatchObject({ state: "stopped", phase: 2, built: [{ phase: 1 }] });
    expect(result.reason).toContain(merge.findings[0]);
  });

  it("when `a zone left stale by its merge, certified by a step`, the workflow `starts no builder for it` and answers `built`", async () => {
    const { result, builders, commands } = await build({ rounds: [STALE, BUILT], certified: true });

    expect(commands).toEqual([`stage open ${CHANGE} --json`, `stage certify ${CHANGE} 2 --json`, `stage open ${CHANGE} --json`]);
    expect(builders).toEqual([]);
    expect(result.state).toBe("built");
  });

  it("when `a zone that fails after its merge, repaired once`, the workflow `opens phase 2 again and starts one builder with the findings` and answers `built`", async () => {
    const { result, ofPhaseTwo, commands } = await build({ rounds: [STALE, BUILT] });

    expect(commands).toContain(`stage open ${CHANGE} 2 --json`);
    expect(ofPhaseTwo.map(({ prompt }) => prompt.includes("app-domain of orders fails"))).toEqual([true]);
    expect(result.state).toBe("built");
  });

  it("when `a zone that still fails after two repairs`, the workflow `drops the change raising phase 2` and answers `stopped, at phase 2`", async () => {
    const { result, ofPhaseTwo, commands } = await build({ rounds: [STALE, STALE, STALE] });

    expect(ofPhaseTwo).toHaveLength(2);
    expect(commands.at(-1)).toBe(DROP);
    expect(result).toMatchObject({ state: "stopped", phase: 2, reason: "its checks still fail" });
  });
});

// Spec flow/implement: Requirement "The workflow passes on the models its order names".
describe("Rule: The workflow passes on the models its order names", () => {
  it.each<[string, string, string, string, Record<string, string> | undefined]>([
    ["none", "stage open add-orders --json", "no model", "no model", undefined],
    ["default: sonnet", "stage open add-orders --models default=sonnet --json", "sonnet", "no model", { default: "sonnet" }],
    ["default: sonnet, step: haiku", "stage open add-orders --models default=sonnet,step=haiku --json", "sonnet", "haiku", { default: "sonnet", step: "haiku" }],
  ])("the workflow started with the models `%s` asks `%s`, starts the builder of phase 1 on `%s` and its steps on `%s`", async (_models, opening, builderModel, stepModel, models) => {
    const answered = { ...opened(), open: [checkoutOf(1, models?.default)] };
    const { steps, builders, commands } = await build({ rounds: [answered, BUILT], ...(models ? { models } : {}) });

    expect(commands[0]).toBe(opening);
    expect(builders.map((call) => "model" in call ? call.model : "no model")).toEqual([builderModel]);
    expect(new Set(steps.map((call) => "model" in call ? call.model : "no model"))).toEqual(new Set([stepModel]));
  });
});
