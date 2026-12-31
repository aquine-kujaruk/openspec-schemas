import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { schema } from "../../../factory/plant.ts";

const SCHEMAS = ["clean-backend", "clean-react", "spec-plan"];

async function planInstructionOf(name: string): Promise<string> {
  const { definition } = await schema.loadSchema(name);
  return definition.artifacts.find(({ id }) => id === "plan")?.instruction ?? "";
}

describe("Rule: A plan lists one task per step a verifier checks", () => {
  it("the plan instruction teaches small tasks", async () => {
    for (const name of SCHEMAS) {
      const instruction = await planInstructionOf(name);

      // it says to write one task per file, object or command, naming it in backticks
      expect(instruction, name).toContain("Write one task per file, object, setting or command.");
      // the phase reads as one piece, with each task where its step belongs, for a possibly smaller implementer
      expect(instruction, name).toContain("it reads as one piece");
      expect(instruction, name).toContain("which may be a smaller model than you");
      expect(instruction, name).toContain("Say in plain words which tasks go in series and which may go in parallel.");
      expect(instruction, name).toContain("Each task names in backticks the one thing it changes and says what is true once it is done.");
      expect(instruction, name).toContain("The last task of a phase names in backticks the command that verifies it.");

      // it shows a broad task split into checkable tasks
      expect(instruction, name).toContain("Model Plant, Line and WorkOrder\" is too broad");
      for (const entity of ["`PlantEntity` in `…/plant.entity.ts`", "`LineEntity` in `…/line.entity.ts`", "`WorkOrderEntity` in `…/work-order.entity.ts`"])
        expect(instruction, name).toContain(entity);
    }
  });
});

describe("Rule: A decision better seen than read is decided on its spike", () => {
  const skill = readFileSync("schemas/shared/phases/plan/SKILL.md", "utf8");

  async function teaches(...phrases: string[]): Promise<void> {
    for (const name of SCHEMAS) {
      const instruction = await planInstructionOf(name);

      expect(instruction, name).toContain("is decided on its spike, in any schema");
      expect(instruction, name).toContain("Make it while the question is open, never after the decision is taken.");
      expect(instruction, name).toContain("on the design session's page or linked beside the question");
      for (const phrase of phrases) expect(instruction, name).toContain(phrase);
    }

    expect(skill).toContain("is decided on its spike");
    expect(skill).toContain("Never write a spike after the decision it shows.");
  }

  it("deciding `the sound the product plays on success` shows `spikes/success.mp3` and records it `with @spike:spikes/success.mp3 @by:person`", async () => {
    await teaches("or an image, an audio or a video when a page cannot show the decision", "@spike:spikes/<file> @by:person");
  });

  it("deciding `the layout of the order status diagram` shows `spikes/status.html` and records it `with @spike:spikes/status.html @by:person`", async () => {
    await teaches("a self-contained HTML page by default", "@spike:spikes/<file> @by:person");
  });

  it("deciding `how many times an import is retried` shows `no spike` and records it `as text @by:person`", async () => {
    await teaches("A decision better seen or heard than read");
    expect(skill).toContain("A decision better seen or heard than read");
  });
});

describe("Rule: A change that creates or renames modules discovers the domain with the person first", () => {
  const skill = readFileSync("schemas/shared/phases/plan/SKILL.md", "utf8");
  /** The schemas whose products are not web: their discovery asks for events. */
  const BACKENDS = ["clean-backend", "spec-plan"];

  async function teachesDiscovery(trigger: string): Promise<void> {
    for (const name of BACKENDS) {
      const instruction = await planInstructionOf(name);
      const discovery = instruction.split("\n").find((paragraph) => paragraph.startsWith("When a change creates a product's modules"));

      expect(discovery, name).toContain(trigger);
      expect(discovery, name).toContain("before naming any module in the plan");
      expect(discovery, name).toMatch(/events of the process.*commands cause them.*concepts change together.*bounded contexts do they group into/);
      expect(discovery, name).toContain("in the plan as one of the contexts agreed with the person, tagged `@by:person`");
      expect(discovery, name).toContain("Never name a module after a layer (`framework`, `domain`, `application`, `infrastructure`)");
    }

    expect(skill).toMatch(/^9\. .*light domain discovery.*events, the commands, the concepts and the bounded contexts.*before writing the artifacts.*in the plan tagged `@by:person`/m);
  }

  it("a change that `starts a product with no module yet` runs `the events, the commands, the concepts and the contexts` and records its modules `each one tagged @by:person`", async () => {
    await teachesDiscovery("creates a product's modules");
  });

  it("a change that `splits the module framework into its contexts` runs `the events, the commands, the concepts and the contexts` and records its modules `each one tagged @by:person`", async () => {
    await teachesDiscovery("adds a module or renames one");
  });

  it("a change that `adds a use case to the standing module desk` runs `nothing` and records its modules `not at all`", async () => {
    for (const name of SCHEMAS) {
      const instruction = await planInstructionOf(name);
      expect(instruction, name).toContain("A change that only works inside standing modules runs no discovery.");
    }

    expect(skill).toContain("A change inside standing modules runs no discovery.");
  });
});

describe("Rule: A web change that creates or renames modules asks the person the page map first", () => {
  const skill = readFileSync("schemas/shared/phases/plan/SKILL.md", "utf8");

  async function teachesPages(trigger: string): Promise<void> {
    const instruction = await planInstructionOf("clean-react");
    const pages = instruction.split("\n").find((paragraph) => paragraph.startsWith("When a change creates a product's modules"));

    // it asks the page map before any module is named, one question at a time
    expect(pages).toContain(trigger);
    expect(pages).toContain("ask the person for the page map before naming any module in the plan");
    expect(pages).toMatch(/What pages does the product have\?.*What does each one show, and what does it let the person do\?.*Which pages show the same data\?/);
    // it cuts one module per family of views, named after what they show, and keeps the shell, the router and the notices in shared
    expect(pages).toContain("Cut one module per family of views over the same data, and name it after what those views show, never after a layer");
    expect(pages).toContain("The shell with its navigation and quick actions, the router and the notices live in `shared`, never in a module.");
    expect(pages).toContain("record each family agreed with the person as a module, tagged `@by:person`");
    expect(pages).toContain("Never cut one module for the whole app.");
    // it leaves the events of a backend out, and the backend schemas keep theirs
    expect(pages).not.toContain("events of the process");
    for (const name of ["clean-backend", "spec-plan"]) expect(await planInstructionOf(name), name).not.toContain("page map");

    // the plan skill points a web product to the page map in step 9
    expect(skill).toMatch(/^9\. .*In a web product, ask the page map instead: the pages, what each one shows and lets the person do, and which pages show the same data.*`shared`.*tagged `@by:person`, never one module for the whole app/m);
  }

  it("a web change that `starts a web product with no module yet` asks `the pages, what each shows and does, and which show the same data` and records its modules `one per family of views, each one tagged @by:person`", async () => {
    await teachesPages("creates a product's modules");
  });

  it("a web change that `splits the one module of a web app by its pages` asks `the pages, what each shows and does, and which show the same data` and records its modules `one per family of views, each one tagged @by:person`", async () => {
    await teachesPages("adds a module or renames one");
  });

  it("a web change that `adds a page to the standing family tasks` asks `nothing` and records its modules `not at all`", async () => {
    expect(await planInstructionOf("clean-react")).toContain("A change that only works inside standing modules runs no discovery.");
    expect(skill).toContain("A change inside standing modules runs no discovery.");
  });
});

// Spec flow/plan: Requirement "A phase is laid out to be read".
describe("Rule: A phase is laid out to be read", () => {
  it.each([
    ["a step of the phase", "a heading that says what it leaves working", "Give each step of the phase a heading `####` that says what it leaves working"],
    ["an idea", "a paragraph of 80 words at most", "Write one idea per paragraph, in 80 words at most"],
    ["a command and what it answered", "a block of its own", "Put a command and what it answered in a block of code of its own"],
    ["several measures or facts alike", "a table or a list beside the task that uses them", "Put several measures, options or facts alike in a table or a list, beside the task that uses them."],
    ["a task", "one line of 50 words at most, with its reason above it", "Write a task in one line, 50 words at most. Why it is done goes in the text above it."],
    ["a tag", "a comment that holds only tags", "inside an HTML comment that holds only tags, `<!-- @adds @topic:money @by:person -->`"],
  ])("the plan instruction lays out `%s` as `%s`", async (_content, _layout, sentence) => {
    for (const name of SCHEMAS) expect(await planInstructionOf(name), name).toContain(sentence);
  });

  it("the plan skill hides the tags it asks for", () => {
    expect(readFileSync("schemas/shared/phases/plan/SKILL.md", "utf8")).toContain("write the tag inside an HTML comment that holds only tags, `<!-- @by:person -->`");
  });
});

// Spec flow/plan: Requirement "The plan says what changes and each phase says how it is built".
describe("Rule: The plan says what changes and each phase says how it is built", () => {
  it.each([
    ["what changes, why and when it is done", "the plan", "What changes, why, and when it is done: the plan."],
    ["what each phase does and how they join", "the plan", "What each phase does and how they join: the plan, in one or two sentences per phase."],
    ["a decision that changes the scope, the result or the delivery", "the plan", "A decision that changes the scope, the result or the delivery: the plan"],
    ["a decision or a finding that matters to one part", "the phase that uses it, beside the task", "A decision or a finding that matters to one part: the phase that uses it, beside the task that applies it."],
    ["an architecture decision, a procedure or a screen", "the phase that uses it", "An architecture decision, a procedure or a screen: the phase that uses it."],
    ["the walk that proves the parts joined", "the last phase", "The walk that proves the parts joined: the last phase."],
    ["a behaviour a user notices", "its delta spec", "A behaviour a user of the product notices: its delta spec."],
  ])("the plan instruction sends `%s` to `%s`", async (_content, _place, sentence) => {
    for (const name of SCHEMAS) expect(await planInstructionOf(name), name).toContain(sentence);
  });

  it("the plan instruction keeps the three kinds of text apart", async () => {
    for (const name of SCHEMAS) {
      const instruction = await planInstructionOf(name);

      expect(instruction, name).toContain("It has no task, no signature and no path, and no list of decisions or findings.");
      expect(instruction, name).toContain("Write a phase as you would explain it to whoever builds it");
      expect(instruction, name).toContain("No phase holds a delta spec or says that it proves one");
      expect(instruction, name).toContain("Write nothing twice");
      expect(instruction, name).not.toContain("**Proves**");
      expect(instruction, name).not.toContain("under Decisions");
      // a block stands in the phase that uses it, and a section of the plan holds it only when there is no phase
      expect(instruction, name).toContain("is a block one heading level down, `#### Decision: <slug> · <title>`");
      expect(instruction, name).toContain("In a plan with no phase each stands in its section");
      expect(instruction, name).not.toContain("a block under Screens");
      // what stands before the phases has a length and three headings
      expect(instruction, name).toContain("at most 800 words before its phases, open questions aside, under three headings");
    }
  });
});

// Spec flow/plan: Requirement "A decision is written to the artifact its scope picks".
describe("Rule: A decision is written to the artifact its scope picks", () => {
  it.each([
    ["user-visible", "the delta specs", "A behaviour a user of the product notices: its delta spec."],
    ["binds future changes", "the plan's architecture decisions", "A rule a future change must respect: an architecture decision."],
    ["operational", "the plan's procedures", "How the system is set up, reached, diagnosed or operated: a procedure."],
    ["this change's scope", "the plan", "A decision that changes the scope, the result or the delivery: the plan"],
    ["one part's building", "the phase that uses it", "A decision or a finding that matters to one part: the phase that uses it, beside the task that applies it."],
    ["any project", "outside the change", "What would hold in any project: out of the change, reported as a proposal for the schema's repository."],
  ])("a `%s` decision is written to `%s`", async (_scope, _destination, sentence) => {
    for (const name of SCHEMAS) expect(await planInstructionOf(name), name).toContain(sentence);
  });
});

// Spec flow/plan: Requirement "A change has one phase per workstream and a last one that joins them".
describe("Rule: A change has one phase per workstream and a last one that joins them", () => {
  for (const name of ["clean-backend", "clean-react"]) {
    it.each([
      ["one phase per workstream, and two of one workstream are two changes", ["Write one phase per workstream the change touches", "When a workstream would need two phases, they are two different things: split the change in two"]],
      ["the phases that wait for nothing are built at once, over shared signatures", ["The phases that wait for nothing are built at once, each in memory", "every seam is written before any phase starts"]],
      ["the framework waits for the core, and the last phase for every other", ["the phase of the framework waits for the phases of the core of its product, and the last phase waits for every other of its product", "A phase that waits starts once the phases it waits for are closed"]],
      ["a wait the schema cannot know is written under the heading of the phase", ["A wait the schema cannot know, on a phase of another product or of a phase that names no workstream, is one line under the heading of the phase that waits, `**Waits for** [Phase 2: …](#phase-2-…)`"]],
      ["a solid arrow of the drawing is a wait", ["In the drawing of the plan, a solid arrow is a wait", "a dotted arrow, with its words, is a signature the second phase uses and links in its text"]],
      ["each phase starts from its tests", ["Each phase starts from its tests, the acceptance tests in the core and the end-to-end tests in the framework.", "the task of a test comes before the task of the code it proves"]],
      ["the last phase joins the parts", ["The last phase joins the parts", "a test that needs two workstreams goes there"]],
      ["a change of several products has one phase per workstream of each", ["A change of several products has one phase per workstream of each product, every task written `<product>/<workstream>: <task>`", "the phases of each product link the seams of the others they reach: the call, the message or the record they share"]],
      ["once approved, what a workstream still needs joins its phase", ["Once the plan is approved the number of changes no longer moves: what a workstream still needs joins its phase."]],
      ...(name === "clean-react" ? [["the test against an API the change alters goes in the last phase", ["When the same change alters that API, the contract test needs the server built, so its task goes in the last phase of the product"]] as [string, string[]]] : []),
    ])(`the plan instruction of \`${name}\` says \`%s\``, async (_teaching, sentences) => {
      for (const sentence of sentences) expect(await planInstructionOf(name)).toContain(sentence);
    });
  }
});

// Spec flow/plan: Requirement "A web change's screens are spiked while planning".
describe("Rule: A web change's screens are spiked while planning", () => {
  it("each screen carries a picture of its spike, pushed before the person is asked", async () => {
    const skill = readFileSync("schemas/shared/phases/plan/SKILL.md", "utf8");
    const reference = readFileSync("schemas/shared/phases/plan/references/spike.md", "utf8");

    for (const name of SCHEMAS) expect(await planInstructionOf(name), name).toContain("with a picture of its spike embedded, `![<what it shows>](spikes/<name>.png)`");
    expect(skill).toContain("commit and push the spikes and their pictures before you publish the plan and ask");
    expect(reference).toContain("## Picture");
  });
});

describe("Rule: The plan instruction says how verify proves a task", () => {
  it("the plan instruction says how verify proves a task", async () => {
    for (const name of SCHEMAS) {
      const instruction = await planInstructionOf(name);

      // it says a task may name what it reads and verify needs one named path to change
      expect(instruction, name).toContain("may name what it follows or reads");
      expect(instruction, name).toContain("Verify proves a ticked task when one path it names changed on the branch");
      // it says a task that may change nothing ends with `@unchanged` and names its command
      expect(instruction, name).toContain("ends with `@unchanged` and names in backticks the command that checks it");
    }
  });
});

describe("Rule: The delta spec instruction says what a removed requirement holds", () => {
  it("the delta spec instruction says what a removed requirement holds", async () => {
    const template = readFileSync("schemas/spec-plan/templates/spec.md", "utf8");

    for (const name of SCHEMAS) {
      const { definition } = await schema.loadSchema(name);
      const instruction = definition.artifacts.find(({ id }) => id === "specs")?.instruction ?? "";

      // it says a removed requirement holds only its heading, its tags on a backticked line above it
      expect(instruction, name).toContain("holds only its `### Requirement:` heading, with its tags on a backticked line above the heading");
      // it says the reason a requirement is removed goes in the plan
      expect(instruction, name).toContain("and where its behaviour went, go in the plan.");
      // it asks for the line that says who decided only on the requirements a delta spec adds or modifies
      expect(instruction, name).toContain("The first line of the text of each requirement the spec adds or modifies");
    }

    // the template says the same where it names the section
    expect(template).toContain("only each requirement's");
    expect(template).toContain("the reason goes in the plan");
  });
});
