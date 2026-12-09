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
      expect(discovery, name).toContain("under Decisions as one of the contexts agreed with the person, tagged `@by:person`");
      expect(discovery, name).toContain("Never name a module after a layer (`framework`, `domain`, `application`, `infrastructure`)");
    }

    expect(skill).toMatch(/^9\. .*light domain discovery.*events, the commands, the concepts and the bounded contexts.*before writing the artifacts.*Decisions tagged `@by:person`/m);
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

describe("Rule: The plan instruction names a delta spec by its path", () => {
  it("the plan instruction names a delta spec by its path", async () => {
    for (const name of SCHEMAS) {
      const instruction = await planInstructionOf(name);

      // it says to name each delta spec by its path under specs/ without /spec.md
      expect(instruction, name).toContain("each as its path under `specs/` without `/spec.md`");
      // it says to leave the line out when the phase proves no delta spec
      expect(instruction, name).toContain("leave the line out of a phase that proves none");
      // it no longer teaches a path that is wrong in a project with products
      expect(instruction, name).not.toContain("**Proves** <module>/<use-case>");
    }
  });
});

describe("Rule: The plan instruction says how verify proves a task", () => {
  it("the plan instruction says how verify proves a task", async () => {
    for (const name of SCHEMAS) {
      const instruction = await planInstructionOf(name);

      // it says a task may name what it reads and verify proves each kind of task by its evidence
      expect(instruction, name).toContain("may name what it follows or reads");
      expect(instruction, name).toContain("A change is proved when one path it names changed on the branch");
      // it says an artifact names the command that proves it
      expect(instruction, name).toContain("names in backticks the command that proves it, and is proved when verify runs that command and it exits 0");
      // it says a task that may change nothing ends with `@unchanged` and names its command
      expect(instruction, name).toContain("ends with `@unchanged` and names in backticks the command that checks it");
      // it says rewording a task proves nothing
      expect(instruction, name).toContain("Rewording or retagging a task proves nothing");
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
      expect(instruction, name).toContain("go in the plan, under Decisions");
      // it asks for the line that says who decided only on the requirements a delta spec adds or modifies
      expect(instruction, name).toContain("The first line of the text of each requirement the spec adds or modifies");
    }

    // the template says the same where it names the section
    expect(template).toContain("only each requirement's");
    expect(template).toContain("the reason goes in the plan");
  });
});
