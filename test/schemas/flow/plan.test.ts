import "./plan-instruction.ts";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { schema } from "../../../factory/plant.ts";
import { planInstruction } from "../../../schemas/spec-plan/schema.ts";

async function sagaPlanningInstruction(): Promise<string> {
  const { definition } = await schema.loadSchema("clean-backend");
  const plan = definition.artifacts.find(({ id }) => id === "plan");
  const instruction = plan?.instruction ?? "";
  const start = instruction.indexOf("When a backend change adds or changes a saga");

  expect(start).toBeGreaterThanOrEqual(0);
  return instruction.slice(start).split("\n\n")[0]!;
}

describe("Rule: A backend change draws its sagas in Mermaid while planning", () => {
  it("a change that `adds a saga` draws `a Mermaid flowchart` and asks `1` question(s) about the engine", async () => {
    const instruction = await sagaPlanningInstruction();

    expect(instruction).toContain("the affected sequence in Mermaid");
    expect(instruction).toContain("flowchart` for the happy path and dashed error edges, with a table of compensations beside it");
    expect(instruction).toContain("The first saga of a product opens a question naming the proposed saga engine.");
  });

  it("a change that `changes a saga's compensation` draws `a Mermaid flowchart of that part` and asks `0` question(s) about the engine", async () => {
    const instruction = await sagaPlanningInstruction();

    expect(instruction).toContain("adds or changes a saga, draw the affected sequence in Mermaid");
    expect(instruction).toContain("flowchart");
    expect(instruction).toContain("Later changes use the engine the project already chose.");
  });

  it("a change that `changes no saga` draws `nothing` and asks `0` question(s) about the engine", async () => {
    const instruction = await sagaPlanningInstruction();

    expect(instruction).toMatch(/^When a backend change adds or changes a saga,/);
    expect(instruction.match(/opens a question/g)).toHaveLength(1);
    expect(instruction).toContain("The first saga of a product opens a question");
  });
});

describe("Rule: Planning stands on what is consolidated, and the archive is history", () => {
  const skill = readFileSync(new URL("../../../schemas/shared/phases/plan/SKILL.md", import.meta.url), "utf8");
  const guidance = [skill, planInstruction()];

  it("planning with `a consolidated decision and an older archived change that disagrees` takes `the consolidated decision` as the rule", () => {
    for (const text of guidance) {
      expect(text).toContain("Take as reference only what stands: the consolidated specs under `openspec/specs` the intention touches, and the decisions and procedures under `openspec/adr` and `openspec/runbooks`.");
      expect(text).toContain("When the topic is consolidated, the consolidated artifact governs");
    }
  });

  it("planning with `two archived changes that disagree, neither consolidated` takes `the newer archived change, cited as context` as the rule", () => {
    for (const text of guidance) {
      expect(text).toContain("Read archived changes under `openspec/changes/archive` only for context");
      expect(text).toContain("Never cite an archived change as the rule a change follows.");
      expect(text).toContain("When two archived changes disagree on something that was never consolidated, the newer one wins, because it was written knowing the older; cite it as context.");
      expect(text).toContain("Archived changes are immutable. The write guard refuses every write to the archive.");
    }
  });

  it("planning with `a consolidated decision the intention contradicts` takes `a block that modifies the consolidated one` as the rule", () => {
    for (const text of guidance) {
      expect(text).toContain("When the topic is consolidated, the consolidated artifact governs, and a change that disagrees with it must modify it.");
    }
  });

  it("in a project whose artifacts live in `the local folder`, how a module came to stand is read in `the archive of the repository`", () => {
    for (const text of guidance)
      expect(text).toContain("Read archived changes under `openspec/changes/archive` only for context, to learn how something came to stand.");
  });

  it("in a project whose artifacts live in `GitHub`, how a module came to stand is read in `the archived plans marked with that module`", () => {
    for (const text of guidance)
      expect(text).toContain("In a project whose artifacts live in GitHub the archive is there: open the plan the `@origin` of a standing block links, or list those of a module with `gh issue list --label archived --label spec:<product>/<module> --state all`.");
  });
});

describe("Rule: The schema's question policy decides what reaches the person", () => {
  const policy = readFileSync(
    new URL("../../../schemas/spec-plan/questions/ask-on-commitment.md", import.meta.url), "utf8",
  );
  const migration = policy.split("\n").find((line) => line.startsWith("- **A migration that breaks much of a product.**"));
  const decisions = [
    { kind: "change-local", listed: "decided", guidance: "Change-local." },
    { kind: "behaviour the consolidated specs settle", listed: "decided", guidance: "Behaviour the consolidated specs settle." },
    { kind: "behaviour the consolidated specs leave open", listed: "open question", guidance: "Behaviour the consolidated specs leave open." },
    { kind: "binds future changes", listed: "open question", guidance: "a rule future changes inherit" },
    { kind: "replaces a standing decision", listed: "open question", guidance: "Every `@replaces` and every `@removes`" },
  ];

  for (const { kind, listed, guidance } of decisions) {
    it(`under \`ask-on-commitment\` a \`${kind}\` decision is listed as \`${listed}\``, () => {
      const [ask, decide] = policy.split("Decide alone");
      expect(listed === "open question" ? ask : decide).toContain(guidance);
    });
  }

  it("under \`ask-on-commitment\` a \`migrates a product a new schema breaks much of\` decision is listed as \`open question\`", () => {
    expect(policy.split("Decide alone")[0]).toContain(migration);
    expect(migration).toContain("Adapt it in place or rebuild it beside a legacy product");
  });

  it("under \`ask-on-commitment\` a \`deletes or keeps a legacy product\` decision is listed as \`open question\`", () => {
    expect(migration).toContain("delete the legacy product or keep it because it serves production");
  });
});

// Spec flow/plan: Requirement "Each session works its change in a worktree of its own".
describe("Rule: Each session works its change in a worktree of its own", () => {
  const instruction = readFileSync(
    new URL("../../../schemas/shared/instructions/flow.md", import.meta.url), "utf8",
  );

  it("the flow instruction keeps each session in its own worktree", () => {
    expect(instruction).toContain("a git worktree of its own");
    expect(instruction).toContain("Never switch the branch of a checkout another session may be using");
    expect(instruction).toContain("`pnpm exec factory equipment inspect --fix`");
    expect(instruction).toContain("`~/.worktrees/<repo>/<branch>`");
    expect(instruction).toContain("the `.env` of the original checkout");
    expect(instruction).toContain("never beside the original checkout or inside it");
    expect(instruction).toContain("`git worktree remove`");
  });
});

// Spec flow/plan: Requirement "What serves one run is deleted when that run ends".
describe("Rule: What serves one run is deleted when that run ends", () => {
  const instruction = readFileSync(
    new URL("../../../schemas/shared/instructions/flow.md", import.meta.url), "utf8",
  );

  it("the flow instruction leaves nothing behind", () => {
    expect(instruction).toContain("leave nothing behind that served one run or one investigation");
    expect(instruction).toContain("Delete it in the turn that stops needing it, also when the run fails");
    expect(instruction).toContain("Git ignoring a file does not remove it");
    expect(instruction).toContain("`factory-state/<worktree folder>-*`");
    expect(instruction).toContain("Ask before you delete what a person gave you, what another session uses or what exists nowhere else");
  });
});

// Spec flow/plan: Requirement "What the schema gives no place or kind is never written somewhere else".
describe("Rule: What the schema gives no place or kind is never written somewhere else", () => {
  const instruction = readFileSync(
    new URL("../../../schemas/shared/instructions/flow.md", import.meta.url), "utf8",
  );

  it("the flow instruction keeps the agent from parking a file aside", () => {
    expect(instruction).toContain("When what you are about to write has no place or no kind in the schema, or breaks one of its rules, never write it somewhere else.");
    expect(instruction).toContain("Hand your reason for leaving the rule to a separate agent to review");
    expect(instruction).toContain("only if the reason stands, ask the person, saying what the thing is, the name you propose for it and the evidence that the design should change");
  });
});

// Spec flow/plan: Requirement "A backend change that adds or changes an entry carries the end-to-end tests of every call it answers".
describe("Rule: A backend change that adds or changes an entry carries the end-to-end tests of every call it answers", () => {
  const skill = readFileSync(new URL("../../../schemas/shared/phases/plan/SKILL.md", import.meta.url), "utf8");

  async function backendInstruction(): Promise<string> {
    const { definition } = await schema.loadSchema("clean-backend");

    return definition.artifacts.find(({ id }) => id === "plan")?.instruction ?? "";
  }

  async function teachesTheTests(): Promise<string> {
    const instruction = await backendInstruction();

    expect(instruction).toContain("A change that adds or changes a route or another entry carries one `backend-framework` task per entry, for `src/<module>/test/e2e/<entry>.e2e.ts`");
    expect(instruction).toContain("one test per call that entry answers, each with the answer it gives, refusals included");
    expect(skill).toContain("A backend change that adds or changes a route or another entry carries the end-to-end tests of that entry, spiked or not");

    return instruction;
  }

  it("a backend change that `adds a route` in a product whose runbooks `hold no local-run procedure` carries `the end-to-end tasks of the route, the local-run procedure and the fixture`", async () => {
    expect(await teachesTheTests()).toContain("The first change that writes an end-to-end test carries that procedure (`@purpose:setup @topic:local-run`");
    expect(await backendInstruction()).toContain("a task for the product's `e2e.config.ts`, whose target has no engine, and a task for each fixture");
    expect(skill).toContain("When the product has no procedure of purpose `setup` and topic `local-run` in `openspec/runbooks`, write one in the plan (the command that serves the product on in-memory infrastructure, and how it is called)");
    expect(skill).toContain("one for the fixture of each transport, which starts the product with that command");
  });

  it("a backend change that `changes a command` in a product whose runbooks `hold the local-run procedure` carries `the end-to-end tasks of the command`", async () => {
    await teachesTheTests();
    // the procedure is written only when the product has none
    expect(skill).toContain("When the product has no procedure of purpose `setup` and topic `local-run`");
    expect(skill).toContain("one `backend-framework` task per entry, for one test per call it answers");
  });

  it("a backend change that `changes only a use case` in a product whose runbooks `hold the local-run procedure` carries `no end-to-end task`", async () => {
    // only a change that adds or changes an entry carries them
    expect(await backendInstruction()).toContain("A change that adds or changes a route or another entry carries");
    expect(skill).toContain("A backend change that adds or changes a route or another entry carries");
  });

  it("the backend plan instruction gives `the core` `acceptance and unit tests`", async () => {
    expect(await backendInstruction()).toContain("The core keeps its acceptance and unit tests.");
  });

  it("the backend plan instruction gives `infrastructure` `integration tests, one per repository implementation and one contract test per adapter`", async () => {
    expect(await backendInstruction()).toContain("Infrastructure keeps its integration tests: one per repository implementation, and one contract test per adapter against the real system.");
  });

  it("the backend plan instruction gives `the framework` `end-to-end tests, one per call each entry answers`", async () => {
    const instruction = await backendInstruction();

    expect(instruction).toContain("The framework keeps its end-to-end tests, the same kind a web product has.");
    expect(instruction).toContain("one test per call that entry answers");
    expect(instruction).not.toContain("no kind of test");
  });

  it("the backend plan instruction says an end-to-end test `knows only how the product is called`", async () => {
    expect(await backendInstruction()).toContain("An end-to-end test knows only how the product is called: it imports the test library and fixtures, nothing from the product's source.");
  });

  it("the backend plan instruction says an end-to-end test `shares its server and makes its own data`", async () => {
    const instruction = await backendInstruction();

    expect(instruction).toContain("which starts the product once per worker on in-memory infrastructure with the command of the product's `local-run` procedure");
    expect(instruction).toContain("the tests share that server, so each test makes its own data and relies on no clean state and no order");
  });

  it("the backend plan instruction says an end-to-end test `leaves to a production-walk procedure only what needs the deployed product`", async () => {
    const instruction = await backendInstruction();

    expect(instruction).toContain("What can be proved only against the deployed product is a step of a procedure `@purpose:operate @topic:production-walk @env:prod`");
    expect(instruction).toContain("what can run locally is an end-to-end test, never a step of a procedure");
    expect(skill).toContain("What can be proved only against the deployed product is a procedure of topic `production-walk` tagged `@env:prod`");
  });
});

// Spec flow/plan: Requirement "A web change's screens are spiked while planning".
describe("Rule: A web change's screens are spiked while planning", () => {
  const skill = readFileSync(new URL("../../../schemas/shared/phases/plan/SKILL.md", import.meta.url), "utf8");
  const spike = readFileSync(new URL("../../../schemas/shared/phases/plan/references/spike.md", import.meta.url), "utf8");

  async function webInstruction(): Promise<string> {
    const { definition } = await schema.loadSchema("clean-react");
    return definition.artifacts.find(({ id }) => id === "plan")?.instruction ?? "";
  }

  it("a screen `a standing screen of the product` is approved by `the agent` and leaves `0` open question(s)", async () => {
    const instruction = await webInstruction();

    expect(instruction).toContain("the agent approves one a convention or a standing screen settles, and says so in the screen's text");
    expect(skill).toContain("approve it yourself (`@approved:<today>`) from a spike with one variant and say so in the screen's text");
  });

  it("a screen `the person's judgment` is approved by `nobody yet` and leaves `1` open question(s)", async () => {
    const instruction = await webInstruction();

    expect(instruction).toContain("the person approves the others, as open questions, with the spike open");
    expect(skill).toContain("otherwise give its spike variants and ask the person, with the spike open, as an open question");
  });

  it("a screen settled by `a standing screen of the product` is spiked with `1` variant(s), and `that variant` kept once approved", () => {
    expect(spike).toContain("A screen a convention or a standing screen settles gets one variant.");
    expect(skill).toContain("from a spike with one variant");
  });

  it("a screen settled by `the person's judgment` is spiked with `3` variant(s), and `the variant the person chose` kept once approved", () => {
    expect(spike).toContain("A screen that is the person's decision gets 3 variants by default, at most 5, each structurally different");
    expect(spike).toContain("Once the person approves one, the spike keeps only that variant");
    expect(skill).toContain("keeping only the variant they approved");
  });

  it("spiking `orders-list` in a product that `already serves other screens` writes `spikes/orders.html` and no product file", () => {
    expect(skill).toContain("A spike is a throwaway HTML page in the change; the plan writes no product code and no end-to-end test");
    expect(skill).toContain("Write each spike under `openspec/changes/<name>/spikes/`");
    expect(skill).toContain("and its journeys in plain words");
  });

  it("spiking `invoices-list` in a product that `has no source yet` writes `spikes/invoices.html` and no product file", () => {
    expect(skill).toContain("a product with no source yet is spiked like any other");
    expect(spike).toContain("A product with no source yet gets a plain, restrained page");
  });

  it("a screen whose page calls `1` operation(s) lists `1` failure state(s)", async () => {
    await listsFailureStates();
  });

  it("a screen whose page calls `3` operation(s) lists `3` failure state(s)", async () => {
    await listsFailureStates();
  });

  async function listsFailureStates(): Promise<void> {
    const instruction = await webInstruction();

    // each screen lists, after its journeys, what its page shows when each operation fails, and its spike paints each state
    expect(instruction).toContain("Each screen lists, after its journeys, what its page shows when each operation it calls fails, and its spike paints each of those states.");
    expect(skill).toContain("After its journeys, list what its page shows when each operation it calls fails, and paint each of those failure states in its spike.");
  }
});

// Spec flow/plan: Requirement "A web change carries the walk of every action of the app".
describe("Rule: A web change carries the walk of every action of the app", () => {
  const skill = readFileSync(new URL("../../../schemas/shared/phases/plan/SKILL.md", import.meta.url), "utf8");

  async function webInstruction(): Promise<string> {
    const { definition } = await schema.loadSchema("clean-react");
    return definition.artifacts.find(({ id }) => id === "plan")?.instruction ?? "";
  }

  async function teachesTheWalk(): Promise<string> {
    const instruction = await webInstruction();

    // the procedure, its tags and what its steps list
    expect(instruction).toContain("`@purpose:operate @topic:local-walk @env:local`");
    expect(instruction).toContain("whose steps are every action of every page of the app with the result each one leaves");
    expect(instruction).toContain("in development mode against the local API; verify carries it out on the real local app");
    expect(skill).toContain("the product's procedure of purpose `operate`, topic `local-walk` and `@env:local`");
    expect(skill).toContain("against the local API and the data it already holds, never in `e2e`");

    return instruction;
  }

  it("a change with `1` screen(s) in a product whose runbooks `hold no local-walk procedure` carries `the local-walk procedure tagged @adds`", async () => {
    const instruction = await teachesTheWalk();

    expect(instruction).toContain("(`@adds` on the first web change, `@modifies` after)");
    expect(skill).toContain("tagged `@adds` when `openspec/runbooks` holds none");
  });

  it("a change with `2` screen(s) in a product whose runbooks `hold the local-walk procedure` carries `the local-walk procedure tagged @modifies:local-walk`", async () => {
    const instruction = await teachesTheWalk();

    expect(instruction).toContain("(`@adds` on the first web change, `@modifies` after)");
    expect(skill).toContain("`@modifies:<slug>` with its `@base` otherwise");
    expect(skill).toContain("with the actions of this change's screens added or changed");
  });

  it("a change with `0` screen(s) in a product whose runbooks `hold the local-walk procedure` carries `no local-walk procedure`", async () => {
    const instruction = await webInstruction();

    // only a change that lists screens carries it
    expect(instruction).toContain("Every change that lists screens carries the product's procedure");
    expect(skill).toContain("12. For a change spiked in step 11");
    expect(skill).toContain("Validation reports the change not ready while a plan that lists screens lacks it");
  });
});

// Spec flow/plan: Requirement "Each answer updates the artifacts at once".
describe("Rule: Each answer updates the artifacts at once", () => {
  const skill = readFileSync(new URL("../../../schemas/shared/phases/plan/SKILL.md", import.meta.url), "utf8");
  const atOnce = "Write each decision in the artifacts in the step that receives it, before you ask or show anything else; never gather them for a synthesis or for the approval.";

  const recordsEachAnswer = () => {
    expect(skill).toContain(atOnce);
    expect(planInstruction()).toContain(atOnce);
    expect(skill).toContain("record each answered decision in its artifact, tagged `@by:person`, and remove its question in that same update");
  };

  it("answering `1` of `2` leaves `1` open", recordsEachAnswer);

  it("answering `2` of `2` leaves `0` open", recordsEachAnswer);

  const places = ["the local folder", "GitHub"];
  const channels = ["the conversation", "a design session's page"];

  for (const place of places) {
    for (const channel of channels) {
      const readable = place === "GitHub" ? "the plan's file and its issue" : "the plan's file";

      it(`a decision taken in \`${channel}\` with artifacts in \`${place}\` is in \`${readable}\` before the next question`, () => {
        recordsEachAnswer();

        if (channel === "a design session's page") {
          expect(skill).toContain("open the change before its first one and write each question under Open questions");
          expect(skill).toContain("Each answer of a design session is written, and published in a GitHub project, before the next change of its page");
        }

        if (place === "GitHub") expect(skill).toContain("run `pnpm exec factory artifact publish <name>` after every update of the change's artifacts");
      });
    }
  }
});

// Spec flow/plan: Requirement "An intention with several parts is decided in one session before any change opens".
describe("Rule: An intention with several parts is decided in one session before any change opens", () => {
  const skill = readFileSync(new URL("../../../schemas/shared/phases/plan/SKILL.md", import.meta.url), "utf8");
  const chooseSchema = skill.split("\n").find((line) => line.startsWith("3. Count the slices")) ?? "";
  const severalParts = skill.slice(skill.indexOf("When the intention has several parts to resolve"), skill.indexOf("4. Open the change"));

  it("an intention with the parts `a bug, a redesign, tests and telemetry` is decided in `1` session(s) and opens `4` change(s) linked to `the same synthesis`", () => {
    expect(chooseSchema).not.toBe("");
    expect(severalParts).toContain("so that it would open more than one change (a bug, a redesign, tests and telemetry), open none yet.");
    expect(severalParts).toContain("Take every decision of every part with the person in one `hash-it-out` session, never planning one part and leaving the others for another session");
    expect(severalParts).toContain("write each decision in that session's synthesis the moment it is taken");
    expect(severalParts).toContain("Once the person approves the synthesis, which covers every part, open the linked changes from it: each cites the synthesis");
    expect(skill).toContain("`x-linked: [<change>, <change>]`, in every one of them");
    expect(severalParts).toContain("build them one after another in the background, each as `pnpm exec factory work-order dispatch <name>` says");
  });

  it("an intention with the parts `a new behaviour` is decided in `1` session(s) and opens `1` change(s) linked to `no synthesis`", () => {
    expect(severalParts).toContain("An intention with one part goes on as below.");
    expect(skill).toContain("For an intention with one part, when the questions go to a design session, open the change before its first one and write each question under Open questions");
    expect(severalParts).not.toMatch(/runner/i);
  });

  it("an intention with the parts `a behaviour of the api and its page in the web` is decided in `1` session(s) and opens `1` change(s) linked to `no synthesis`", () => {
    expect(severalParts).toContain("What each product builds of one functionality is one part, not several.");
  });
});

// Spec flow/plan: Requirement "A change is opened with the schema its intention calls for".
describe("Rule: A change is opened with the schema its intention calls for", () => {
  const skill = readFileSync(new URL("../../../schemas/shared/phases/plan/SKILL.md", import.meta.url), "utf8");
  const choice = skill.slice(skill.indexOf("3. Count the slices"), skill.indexOf("4. Open the change"));

  it.each([
    ["add a behaviour to the service", "clean-cli", "Pick the one whose use covers the intention."],
    ["record how to diagnose an outage", "spec-plan", "Pick the one whose use covers the intention."],
    ["add a behaviour to the service and to the application", "clean-cli, clean-react", "In a project without products, when the intention needs two schemas, open one change per schema."],
    ["add a behaviour to the service", "none", "When no schema covers the intention, open no change: tell the person which schemas the project has and stop."],
  ])("an intention to `%s` opens changes with the schemas `%s`", (_intention, _opened, sentence) => {
    expect(choice).toContain(sentence);
  });

  it("an intention to `fix a label of the web and rotate the logs of the api` opens linked changes for the products `web, api`", () => {
    expect(choice).toContain("Open linked changes only for what is really several things, each worth delivering on its own, in one product or in several.");
    expect(skill).toContain("`x-linked: [<change>, <change>]`, in every one of them");
  });

  it.each([
    ["add a behaviour to the api", "api", ["the product it builds: `x-product: <product>`"]],
    ["add a field the api returns and the worker reads", "api, contracts, worker", [
      "Cut by functionality, never by product",
      "an intention that crosses several active products is one change that names every product it builds, made with the schema of the first one it names",
      "under one plan, one approval, one branch and one pull request",
      "the one whose schema made the change first: `x-product: [<product>, <product>]`",
    ]],
  ])("an intention to `%s` opens one change for the products `%s`", (_intention, _opened, sentences) => {
    for (const sentence of sentences) expect(skill).toContain(sentence);
  });
});

// Spec flow/plan: Requirement "The approval fixes the scenarios and the number of changes".
describe("Rule: The approval fixes the scenarios and the number of changes", () => {
  const skill = readFileSync(new URL("../../../schemas/shared/phases/plan/SKILL.md", import.meta.url), "utf8");

  it.each([
    ["the scenarios", ["The approval fixes two things: the scenarios of the delta specs, which are what done means", "After it neither moves without the person."]],
    ["the number of changes", ["and the number of changes, which is known before building and does not move afterwards", "How many changes an intention needs is not known before planning."]],
  ])("the approval fixes `%s`", (_fixed, sentences) => {
    for (const sentence of sentences) expect(skill).toContain(sentence);
    expect(planInstruction()).toContain("It fixes the scenarios, which are what done means, and how many changes there are.");
  });
});

// Spec flow/plan: Requirement "The slices of an intention are counted before anything is written".
describe("Rule: The slices of an intention are counted before anything is written", () => {
  const skill = readFileSync(new URL("../../../schemas/shared/phases/plan/SKILL.md", import.meta.url), "utf8");
  const step = (n: number) => skill.split("\n").find((line) => line.startsWith(`${n}. `)) ?? "";
  const counted = step(3);
  const instruction = planInstruction();

  it("the count opens the step that decides how many changes there are", () => {
    expect(counted).toMatch(/^3\. Count the slices of the intention before you open a change or write an artifact, and tell the person the count, naming each slice by what it delivers\./);
    expect(instruction).toContain("Count them before you write anything and tell the person the count, naming each by what it delivers");
  });

  it.each([
    ["a plan", "1", "one change", "1", ["One slice is one change"]],
    ["a plan", "3", "three changes, each by what it delivers", "3", ["naming each slice by what it delivers", "several slices are several linked changes, also when the person asked for one plan"]],
    ["three plans", "1", "one change", "1", ["one slice is one change also when they asked for several"]],
    ["a plan that crosses a server and a client", "1", "one change", "1", [
      "A slice is a functionality that can be delivered and used by itself, across the products it needs",
      "Cut by functionality, never by product",
    ]],
  ])("asked for `%s` over an intention of `%s` slice(s), the plan phase tells the person `%s` and opens `%s` change(s)", (_asked, _slices, _told, _opened, sentences) => {
    for (const sentence of sentences) expect(counted).toContain(sentence);
    expect(counted).toContain("it is what this skill calls a part");
    expect(instruction).toContain("each is a slice, a functionality that can be delivered and used by itself, across the products it needs, and one slice is one change, whatever number of plans the person asked for");
  });

  it.each([
    ["not yet approved", "splitting it into linked changes, or saying in the plan what makes it one", "While the plan is not approved, split the change into linked changes, each a slice, or end the sentence of the plan, above its phases, that says what the change delivers by itself with `@one-slice`."],
    ["already approved", "saying in the plan what makes it one", "Once the plan is approved the number of changes no longer moves, so only that sentence answers it."],
  ])("a change that validation finds too large, `%s`, is answered by `%s`", (_approved, _answer, sentence) => {
    expect(step(13)).toContain("A finding of the rule `change-is-one-slice` says the change is too large for one slice: in one product, its plan has 85 tasks or more or the change holds 9 delta specs or more.");
    expect(step(13)).toContain(sentence);
    expect(instruction).toContain("Validation reports a change not ready when, in one product, its plan has 85 tasks or more or the change holds 9 delta specs or more: split it into linked changes, or end the sentence of the plan, above its phases, that says what it delivers by itself with `@one-slice`. Once the plan is approved, only that sentence answers it.");
  });
});

// Spec flow/plan: Requirement "A change of several products carries the walk of its crossing".
describe("Rule: A change of several products carries the walk of its crossing", () => {
  const skill = readFileSync(new URL("../../../schemas/shared/phases/plan/SKILL.md", import.meta.url), "utf8");
  const walk = skill.split("\n").find((line) => line.includes("carries the walk of its crossing")) ?? "";

  it("a change of `api, worker` that lists `0` screen(s) carries `the walk of the crossing`", () => {
    expect(walk).toContain("A change that names several products that run carries the walk of its crossing, spiked or not");
    expect(walk).toContain("each naming in `@product` the products it proves (`@product:<product>,<product>`), which prove among them every product of the change that runs");
    expect(walk).toContain("A product runs whatever its schema or its platform");
    expect(walk).toContain("one that serves nothing (documents, contracts) says so with `entry: []`");
    expect(walk).toContain("none is replaced by a double");
  });

  it("a change of `api, web` that lists `1` screen(s) carries `the walk of the app with the steps of the crossing`", async () => {
    const { definition } = await schema.loadSchema("clean-react");

    expect(walk).toContain("When the change lists screens, these steps join the walk of the app that shows them.");
    expect(definition.artifacts.find(({ id }) => id === "plan")?.instruction).toContain("the steps that cross from one product to another join the walk of the app that shows them, and each walk names in `@product` the products it proves");
    expect(skill).toContain("spike its screens now, those of each such product apart,");
    expect(definition.artifacts.find(({ id }) => id === "plan")?.instruction).toContain("one of topic `local-walk` carries `@product` too, with the products it proves (`@product:api,web`)");
  });

  it("a change of `api` that lists `0` screen(s) carries `no walk`", () => {
    expect(walk).toMatch(/^ {3}A change that names several products that run carries/);
    expect(skill).toContain("12. For a change spiked in step 11");
  });

  it("a crossing joined by `a call` is walked `from what starts it to what it leaves in the last product`", () => {
    expect(walk).toContain("from what starts it (a person, a call, a message, a schedule) to what it leaves in the last product");
    expect(walk).toContain("over what really joins them on this machine (a call, an event, a queue, a schedule, a shared store)");
  });

  it("a crossing joined by `an event, a queue, a schedule` is walked `waiting for its effect, with where it is seen and how long to wait`", () => {
    expect(walk).toContain("When an effect does not come at once, the step says where it is seen (a record, a log line, a screen), how long to wait for it and, for a schedule, how to bring it forward.");
  });
});

// Spec flow/plan: Requirement "The skills name where the upgrade guide is".
describe("Rule: The skills name where the upgrade guide is", () => {
  const text = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8");
  const lineOf = (path: string, start: string) => text(path).split("\n").find((line) => line.startsWith(start)) ?? "";
  const guide = "`node_modules/factory/docs/upgrading.md`";

  it("the `plan skill` names the upgrade guide where it says `what an outdated line is`", () => {
    const step = lineOf("schemas/shared/phases/plan/SKILL.md", "1. ");

    expect(step).toContain("An `outdated` line is a rule the last update added or changed and the code breaks");
    expect(step).toContain(`Read ${guide} first`);
  });

  it("the `setup skill` names the upgrade guide where it says `to pin the command at a new version`", () => {
    const step = lineOf("schemas/shared/skills/setup/SKILL.md", "1. ");

    expect(step).toContain("Pin the command");
    expect(step).toContain(`After pinning a newer version, read ${guide}`);
  });

  it("the `setup skill` names the upgrade guide where it says `to relay an outdated line`", () => {
    const step = lineOf("schemas/shared/skills/setup/SKILL.md", "3. ");

    expect(step).toContain("Relay every `outdated` line too");
    expect(step).toContain(`following the section of ${guide} that covers the rule`);
  });

  it("the `question policy ask-on-commitment` names the upgrade guide where it says `how to migrate a product`", () => {
    const migration = lineOf("schemas/spec-plan/questions/ask-on-commitment.md", "- **A migration that breaks much of a product.**");

    expect(migration).toContain(`(see ${guide})`);
    expect(text("schemas/spec-plan/questions/ask-on-commitment.md")).not.toContain("(see `docs/upgrading.md`)");
  });
});

// Spec flow/plan: Requirement "Nothing waits for the person with a machine on".
describe("Rule: Nothing waits for the person with a machine on", () => {
  const skill = readFileSync(new URL("../../../schemas/shared/phases/plan/SKILL.md", import.meta.url), "utf8");

  it("`a permission or a key` is settled `once, outside the machine, with the secret in the store of the environment`", () => {
    expect(skill).toContain("A permission or a key is given once, outside the machine that needs it, and its secret is kept in the store of the environment, never in an issue.");
  });

  it("`an opinion on something they have to see` is settled `over a spike, a screenshot, a video or the preview of the branch`", () => {
    expect(skill).toContain("is asked over what outlives the machine: a spike, a screenshot, a video or the preview of the branch at a stable address");
    expect(skill).toContain("Open a tunnel to a running machine only while the person is present.");
  });

  it("`a sign-in that comes back to the browser` is settled `while planning, with the person present`", () => {
    expect(skill).toContain("A live interaction, such as a sign-in that comes back through the browser, is done now, with the person present.");
  });

  it("`a sign-in, and the person is away` is settled `as an open question that says what to do and where, and the session ends`", () => {
    expect(skill).toContain("When they are away, do not try it: write an open question that says what to do and where, and end the session.");
  });

  it("the instruction every session reads says the principle", () => {
    const flow = readFileSync(new URL("../../../schemas/shared/instructions/flow.md", import.meta.url), "utf8");

    expect(flow).toContain("Nothing waits for the person with a machine on.");
    expect(flow).toContain("each of its phases and each of its delta specs a sub-issue of it");
  });
});

// Spec flow/plan: Requirement "What the probes observed is handed to the implementation".
describe("Rule: A runbook setup flags as suspect is investigated while planning", () => {
  const skill = readFileSync(new URL("../../../schemas/shared/phases/plan/SKILL.md", import.meta.url), "utf8");
  const investigated = "Find when what it runs left and what replaced it (`git log -S '<name>'`, the history of `package.json` and of the file), and write it in the plan.";
  const apart = "When the intention is unrelated and what you found is conclusive, open a change of its own with `spec-plan`, named after the runbook (`refresh-<slug>`), whose plan holds only that procedure so tagged, with `skip_specs: true` and no phase";

  it.each([
    ["local-run", "the intention moves the dev server to Vite", "the plan carries the procedure tagged @modifies:local-run", ["When this intention left it stale or touches its topic, carry the procedure in this plan tagged `@modifies` or `@replaces` with what replaced it"]],
    ["hot-reload", "what it served left with webpack, unrelated to the intent", "a change of its own carries the procedure tagged @removes:hot-reload", ["or `@removes` when what it served is gone", apart]],
    ["seed-local", "its script was renamed to scripts/load.mjs", "a change of its own carries the procedure tagged @modifies:seed-local", ["tagged `@modifies` or `@replaces` with what replaced it", apart]],
    ["e2e-run", "the script lives in a package setup does not read", "no change touches it and the person is told", ["Otherwise open nothing for it and tell the person what you found.", "When what doctor flagged exists where doctor does not look, report it too"]],
  ])("the suspect `%s`, found `%s`, ends with `%s`", (_slug, _finding, _outcome, sentences) => {
    for (const sentence of [investigated, ...sentences, "Never write `openspec/runbooks` yourself"]) expect(skill).toContain(sentence);
  });
});

describe("Rule: What the probes observed is handed to the implementation", () => {
  const skill = readFileSync(new URL("../../../schemas/shared/phases/plan/SKILL.md", import.meta.url), "utf8");

  const handsOver = () => {
    expect(planInstruction()).toContain("goes in the text of the phase that uses it, beside its task, with the command or the source it came from, what it really answered and the date, and never with a secret");
    expect(planInstruction()).toContain("That answer is what the implementation builds and tests against, on whatever machine it runs");
    expect(skill).toContain("write what you saw in the text of the phase that uses it");
  };

  it("`2` observed fact(s) leave `2` finding(s) with source and date", handsOver);

  it("`0` observed fact(s) leave `0` finding(s) with source and date", () => {
    // no list waits to be filled: a plan with nothing observed has no place that says so
    expect(planInstruction()).not.toContain("under Findings");
    expect(planInstruction()).toContain("no list of decisions or findings");
  });
});

// Spec flow/plan: Requirement "The flow instruction says that a plan is read in its pieces".
describe("Rule: The flow instruction says that a plan is read in its pieces", () => {
  const instruction = readFileSync(new URL("../../../schemas/shared/instructions/flow.md", import.meta.url), "utf8");
  const shown = instruction.split("\n\n").find((paragraph) => paragraph.startsWith("Before you show the person an artifact of `openspec/`")) ?? "";

  it("the flow instruction hands a plan over by piece", () => {
    expect(shown).toContain("Each line it prints names a text and, after `->`, the copy that translates it.");
    expect(shown).toContain("For the plan of a change it prints several: one for what the plan says, one for each phase and one for each delta spec, with the links between them already written.");
    expect(shown).toContain("it writes each copy in the language of its path from the text its line names");
    expect(shown).toContain("a link between the copies of one plan stays as written");
    expect(shown).toContain("a link to a heading of the same text (`#…`) goes to that heading as the copy translates it.");
    expect(shown).toContain("link the copies instead of the artifacts: of a plan, its own copy first, then each phase, each delta spec and each spike, one link each, never one file that holds them all.");
  });
});

// Spec flow/plan: Requirement "A correction changes its origin, never a private memory".
describe("Rule: A correction changes its origin, never a private memory", () => {
  const instruction = readFileSync(new URL("../../../schemas/shared/instructions/flow.md", import.meta.url), "utf8");
  const paragraphs = instruction.split("\n\n");
  const corrected = paragraphs.find((paragraph) => paragraph.startsWith("Keep nothing about this project")) ?? "";
  const outOfMemory = "Keep nothing about this project, or about how to work in it, in a private memory of your own: a note only you read leaves the next agent and the next project to make the same mistake.";
  const package_ = "What would hold in any project belongs to the package:";
  const project = "What is a fact of this project belongs to its decisions, its procedures or its own instructions, through a change.";

  it("the paragraph follows the one on what the schema gives no place", () => {
    expect(paragraphs[paragraphs.indexOf(corrected) - 1]).toMatch(/^A change holds only the artifacts and records its schema declares\./);
    expect(corrected).toContain("When the person corrects you, change where the mistake came from.");
    // A correction of a change that is open keeps the way the instruction already gives it.
    expect(instruction).toContain("- `feedback` when the person corrects a change that is open");
  });

  it.each([
    ["any project", "a project that installs the package", "a line in the project's list of requests for the package", [
      package_,
      "in a project that installs it, add a line to the project's list of requests for the package, under a heading of its own in `AGENTS.md`, outside the part the package writes, saying what happened and what the package should do;",
    ]],
    ["any project", "the package's own repository", "a change of the package", [package_, "in the package's own repository, plan a change."]],
    ["this project", "a project that installs the package", "the project's decisions, procedures or instructions, by a change", [project]],
    ["this project", "the package's own repository", "the project's decisions, procedures or instructions, by a change", [project]],
  ])("a correction that holds in `%s`, given in `%s`, goes to `%s`", (_holds, _where, _origin, sentences) => {
    for (const sentence of sentences) expect(corrected).toContain(sentence);
    expect(corrected).toContain(outOfMemory);
  });

  it.each([
    ["disagrees with", "the project's rules"],
    ["agrees with", "the project's rules"],
  ])("a private note that `%s` the project's rules leaves the agent following `%s`", () => {
    expect(corrected).toContain("Where a private note and the project's rules disagree, the rules win.");
    expect(corrected).toContain(outOfMemory);
    // The paragraph is the same in every project: it names no product, no schema and no place where changes live.
    expect(corrected).not.toMatch(/product|schema|GitHub/);
  });
});

// Spec flow/plan: Requirement "The person's approval is the plan's last question and shows the artifacts themselves".
describe("Rule: The person's approval is the plan's last question and shows the artifacts themselves", () => {
  const text = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8");
  const step = text("schemas/shared/phases/plan/SKILL.md").split("\n").find((line) => line.startsWith("14. ")) ?? "";
  const flow = text("schemas/shared/instructions/flow.md");
  const approval = planInstruction().split("\n\n").find((paragraph) => paragraph.startsWith("The last open question is always the person's approval")) ?? "";

  const asksLast = () => {
    expect(step).toContain("Ask the person the open questions, the way you ask the person anything, the approval always last.");
    expect(approval).toContain("The last open question is always the person's approval of the plan");
  };

  for (const [openBefore, otherAnswers] of [[1, "none"], [3, "as the plan proposed"]] as const) {
    it(`approving with \`${otherAnswers}\` leaves the plan \`approved\` and \`0\` open question(s)`, () => {
      asksLast();
      expect(step).toContain("When they approve, record `approved_at: <today>` in the plan's front matter and remove the approval");
      expect(approval).toContain("When the person approves, record `approved_at: <YYYY-MM-DD>` in the plan's front matter and remove the question");
      if (openBefore > 1) expect(step).toContain("record each answered decision in its artifact, tagged `@by:person`, and remove its question in that same update");
    });
  }

  it("approving with `one against the proposal` leaves the plan `not approved` and `1` open question(s)", () => {
    asksLast();
    expect(step).toContain("unless another answer given with it picked an option other than the one the plan proposed: then update the artifacts and ask for the approval again");
    expect(approval).toContain("unless an answer given with the approval picked another option than the plan proposed: then update the artifacts and ask for the approval again");
  });

  const artifacts = "The approval links the artifacts themselves, not a summary: `plan.md`, each delta spec and each spike, as Markdown links to their paths.";

  for (const [specs, spikes, links] of [[0, 0, 1], [2, 0, 3], [1, 2, 4]]) {
    it(`the approval of a change with \`${specs}\` delta spec(s) and \`${spikes}\` spike(s) links \`${links}\` artifact(s)`, () => {
      // one link for the plan, one for each delta spec and one for each spike
      expect(1 + specs! + spikes!).toBe(links);
      expect(step).toContain(artifacts);
      expect(approval).toContain("with a link to `plan.md`, to each delta spec and to each spike, so the person reads the artifacts and not a summary");
    });
  }

  const pieces = "When `pnpm exec factory artifact read` names copies, it links those instead, as the flow instruction says: the plan's copy first, then the copy of each phase and of each delta spec, and each spike, one link each, never one file that holds them all.";

  const rows = [
    { language: "Spanish", phases: 0, specs: 0, spikes: 0, linked: 1, first: "the plan's copy" },
    { language: "Spanish", phases: 2, specs: 2, spikes: 0, linked: 5, first: "the plan's copy" },
    { language: "Spanish", phases: 3, specs: 1, spikes: 2, linked: 7, first: "the plan's copy" },
    { language: "English", phases: 2, specs: 2, spikes: 0, linked: 3, first: "the plan" },
  ];

  for (const { language, phases, specs, spikes, linked, first } of rows) {
    it(`read in \`${language}\`, the approval of a plan with \`${phases}\` phase(s), \`${specs}\` delta spec(s) and \`${spikes}\` spike(s) links \`${linked}\` piece(s), \`${first}\` first`, () => {
      expect(step).toContain(`${artifacts} ${pieces}`);

      if (language === "English") {
        // no copy is named, so the plan is one link whatever its phases
        expect(1 + specs + spikes).toBe(linked);
        expect(flow).toContain("When it names none, show the artifacts as they are.");

        return;
      }

      // the plan's copy, then one link for each phase, each delta spec and each spike
      expect(1 + phases + specs + spikes).toBe(linked);
      expect(approval).toContain("Where the plan is read in copies, it links the plan's copy first, then the copy of each phase and of each delta spec, and each spike, one link each.");
      expect(flow).toContain("of a plan, its own copy first, then each phase, each delta spec and each spike, one link each, never one file that holds them all");
    });
  }

  // The sentences hold in any project: wherever its changes live, whatever its spikes are and wherever a delta spec's path puts it.
  it.each([
    ["a project whose changes live in GitHub also gets the plan's issue", step, "In a GitHub project it also links the plan's issue, whose address `artifact publish` prints."],
    ["a spike that is an HTML page is linked at its copy", flow, "The copy of an HTML spike translates only the text the page shows and keeps its markup, styles and scripts."],
    ["a spike that is an image, an audio or a video is linked as it is", flow, "A spike it reports `as is` (an image, an audio or a video) is linked as it is."],
    ["a delta spec is one link, with products or without", flow, "one for each delta spec"],
    ["no translation is written in the project", flow, "Never write a translation in the project."],
  ])("%s", (_case, said, sentence) => {
    expect(said).toContain(sentence);
  });
});

// Spec flow/plan: Requirement "A question is written in the words of what the person will see".
describe("Rule: A question is written in the words of what the person will see", () => {
  /** The policy as a schema hands it over: every schema of the package names `ask-on-commitment`. */
  const policyOf = async (name: string) => {
    const loaded = await schema.loadSchema(name);

    expect(loaded.definition.questions, name).toBe("ask-on-commitment");
    return loaded.questions;
  };
  const stated = "An open question states the decision in one line, the options, and the option you would pick with its reason.";
  const worded = "Write it in the words of what the person will see or get, so that someone who has not followed the work understands every word: never the name or the number of a change, a slug, a folder or the order of the build.";
  const yours = "What is built first, what a change or a file is called and where a refactor lives are yours: decide them and record the decision.";
  const again = "An answer the person gave only to go on is no answer: write the question again.";

  it.each([
    ["spec-plan", "a behaviour the person will see", "asked in the words of what they will see", worded],
    ["clean-backend", "a behaviour the person will see", "asked in the words of what they will see", worded],
    ["clean-react", "a behaviour the person will see", "asked in the words of what they will see", worded],
    ["spec-plan", "which change is built first", "decided by the agent and recorded", yours],
    ["spec-plan", "what a change, a folder or a file is called", "decided by the agent and recorded", yours],
    ["spec-plan", "where a refactor lives", "decided by the agent and recorded", yours],
  ])("under `%s`, a decision about `%s` is `%s`", async (name, _about, _outcome, sentence) => {
    const policy = await policyOf(name);

    // The wording follows the sentence that says how an open question is written, each rule once.
    expect(policy).toContain(`${stated} ${worded} ${yours} ${again}`);
    expect(policy.split(sentence)).toHaveLength(2);
  });

  it.each([
    ["names a change by its name or its number", "written again", "never the name or the number of a change"],
    ["names a slug or a folder", "written again", "a slug, a folder or the order of the build"],
    ["was answered by the person only to go on", "written again", again],
  ])("a question that `%s` is `%s`", async (_fault, _remedy, sentence) => {
    const policy = await policyOf("spec-plan");

    expect(policy).toContain(sentence);
    expect(policy).toContain("Write it in the words of what the person will see or get");
    expect(policy).toContain("write the question again");
  });
});

// Spec flow/plan: Requirement "Deciding with the person, the agent resolves their doubts and closes what it proposes".
describe("Rule: Deciding with the person, the agent resolves their doubts and closes what it proposes", () => {
  const skill = readFileSync(new URL("../../../schemas/shared/phases/plan/SKILL.md", import.meta.url), "utf8");
  const deciding = skill.split("\n\n").find((paragraph) => paragraph.startsWith("When you decide something with the person")) ?? "";

  it("the paragraph stands before the steps, for a design session as for the open questions", () => {
    expect(deciding).toMatch(/^When you decide something with the person, in a design session or over the open questions:/);
    expect(skill.indexOf(deciding)).toBeGreaterThan(0);
    expect(skill.indexOf(deciding)).toBeLessThan(skill.indexOf("\n1. `pnpm exec factory equipment inspect`"));
  });

  it.each([
    ["answers with several doubts", "list each doubt with how it is resolved before asking anything new", "list back each doubt they raise and say how it is resolved, before you ask anything new."],
    ["wants now what an earlier agreement of theirs excludes", "say what was agreed and ask whether it still stands", "Never use an earlier agreement of theirs as a premise against what they want now: say what was agreed and ask whether it still stands."],
    ["asks to close a design", "state each rule as a fact, with its evidence and its prior art", "When they ask to close a design, state each rule as a fact, with its evidence and the prior art it comes from;"],
    ["proposes an idea the evidence does not support", "say where the idea fails and by how much", "say where their idea fails and by how much."],
  ])("when the person `%s`, the plan skill has the agent `%s`", (_does, _respond, sentence) => {
    expect(deciding).toContain(sentence);
  });

  it.each([
    ["can fail and a rule prevents it", "the rule that prevents it", "For each way your own proposal can fail, give the rule that prevents it"],
    ["can fail and no rule prevents it", "the rule that says what happens then", "give the rule that prevents it or says what happens then;"],
    ["could not be verified", "an open point that says what would verify it", "leave open only what you could not verify, and say what would verify it."],
    ["rests on a doubtful rule", "the rule, measured before it is stated", "measure a doubtful rule before you state it"],
  ])("a point of the agent's own proposal that `%s` is written as `%s`", (_state, _written, sentence) => {
    expect(deciding).toContain(sentence);
  });
});

// Spec flow/plan: Requirement "An approved change goes on to its result without a question between phases".
describe("Rule: An approved change goes on to its result without a question between phases", () => {
  const text = (path: string) => readFileSync(new URL(`../../../schemas/shared/${path}`, import.meta.url), "utf8");
  const flow = text("instructions/flow.md");
  const carried = "Once the person approves a plan, carry the change to its result without asking between phases: implementation, verification, archive, and the delivery the project's own rules give it. Go back to them only with what a skill sends to the person.";

  it.each([
    ["its approval", "the implementation", "0", "instructions/flow.md", "an approved plan goes straight on to the implementation the project configures"],
    ["its implementation", "the verification", "0", "phases/implement/SKILL.md", "then verifies the change, without asking the person between phases"],
    ["its verification", "the archive", "0", "phases/verify/SKILL.md", "`verified`: the `archive` skill is next."],
    ["its archive", "the delivery the project's own rules give", "0", "instructions/flow.md", "and the delivery the project's own rules give it"],
  ])("after `%s` of an approved change, the agent goes on to `%s` and asks `%s` question(s)", (_phase, _next, _asked, path, sentence) => {
    expect(text(path)).toContain(sentence);
    // The sentence that joins them follows the list of the five skills.
    expect(flow).toContain(`sends one back.\n\n${carried}\n\n`);
  });

  it("the archive skill is used when a change is verified, and not only when the person asks", () => {
    const description = text("phases/archive/SKILL.md").split("\n").find((line) => line.startsWith("description: ")) ?? "";

    expect(description).toContain("Use when a change is verified, or when the person asks to archive, close or finish one.");
    expect(description).not.toContain("Use when the person asks to archive");
  });
});

// Spec flow/plan: Requirement "A change that creates or renames modules discovers the domain with the person first".
// Its first outline, on when the discovery runs, is proved beside the plan's instruction, in `plan-instruction.ts`.
describe("Rule: A change that creates or renames modules discovers the domain with the person first", () => {
  const skill = readFileSync(new URL("../../../schemas/shared/phases/plan/SKILL.md", import.meta.url), "utf8");
  const step = (n: number) => skill.split("\n").find((line) => line.startsWith(`${n}. `)) ?? "";
  /** The schemas whose products are not web: a server, or a product the package gives no workstreams. */
  const SERVERS = ["clean-backend", "spec-plan"];
  const instructionOf = async (name: string) =>
    (await schema.loadSchema(name)).definition.artifacts.find(({ id }) => id === "plan")?.instruction ?? "";
  const discoveryOf = async (name: string) =>
    (await instructionOf(name)).split("\n").find((paragraph) => paragraph.startsWith("When a change creates a product's modules")) ?? "";
  const context = "A module is a bounded context of the domain: a part of the business with its own words, where the same concepts change together.";
  const pageAlone = "A page of a client is not, by that alone, a module of a server.";
  const crossing = "In a change that crosses a server and a client, the page map cuts the client only: the server gets a module only for a context its own discovery finds.";

  it("the discovery says what a module is before it says what a module is not", async () => {
    for (const name of SERVERS) {
      const discovery = await discoveryOf(name);

      expect(discovery, name).toContain(`tagged \`@by:person\`. ${context} Never name one after who acts in it`);
      expect(discovery, name).toContain(`${pageAlone} Never name a module after a layer`);
    }
  });

  it.each([
    ["a context the discovery found with the person", "recorded as a module", "Record each module in the plan as one of the contexts agreed with the person, tagged `@by:person`.", "Use the agreed contexts as the modules and record each in the plan tagged `@by:person`."],
    ["who acts in it: a person, a role, an agent, a model", "refused: an actor sits behind a port", "Never name one after who acts in it (a person, a role, an agent, a model: an actor sits behind a port of the context it serves)", "never who acts in it (a person, a role, an agent, a model)"],
    ["a page of the client that shows it", "refused: a page alone is no module", `after a page or a screen of a client, or after how a part runs (slow or fast, in the background, with or without a model). ${pageAlone}`, "a page or a screen of a client"],
    ["how a part runs: slowly, or with a model", "refused: how a part runs is no context", "or after how a part runs (slow or fast, in the background, with or without a model).", "or how a part runs."],
    ["a layer", "refused: every module holds the layers", "Never name a module after a layer (`framework`, `domain`, `application`, `infrastructure`).", "A module is a bounded context of the domain"],
  ])("a module proposed for `%s` is `%s`", async (_reason, _outcome, instructed, skilled) => {
    for (const name of SERVERS) expect(await discoveryOf(name), name).toContain(instructed);
    expect(step(9)).toContain(skilled);
  });

  it.each([
    ["a server alone", "its bounded contexts", "nothing", ["clean-backend"], []],
    ["a server and a web client", "its bounded contexts", "its families of views", ["clean-backend"], ["clean-react"]],
    ["several servers", "the bounded contexts of each", "nothing", ["clean-backend", "clean-backend"], []],
    ["a server and an app the package has no schema for", "its bounded contexts", "nothing", ["clean-backend", "spec-plan"], []],
    ["a web client alone", "nothing", "its families of views", [], ["clean-react"]],
  ])("in a change of `%s`, the server is cut by `%s` and the client by `%s`", async (_products, _server, _client, servers, clients) => {
    // Each product of a change is planned with what its own schema asks of a plan, so each is cut by its own rule.
    expect(step(8)).toContain("In a change of several products, read them for each product, and also what its schema asks of a plan");
    for (const name of servers) {
      const discovery = await discoveryOf(name);

      expect(discovery, name).toContain(context);
      expect(discovery, name).toContain(pageAlone);
      expect(discovery, name).not.toContain("family of views");
    }
    for (const name of clients) {
      const pages = await discoveryOf(name);

      expect(pages, name).toContain("Cut one module per family of views over the same data");
      expect(pages, name).not.toContain("bounded context");
    }
    // The page map is asked of a web product alone, and where a client meets a server it cuts the client only.
    expect(step(9)).toContain("In a web product, ask the page map instead");
    expect(step(9)).toContain(crossing);
  });
});
