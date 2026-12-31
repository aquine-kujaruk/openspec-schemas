import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, afterEach, describe, expect, it } from "vitest";
import { startDecisionModel } from "../../../shared/test/integration/decision-model.fixture.ts";
import { projectOf } from "../../../plant.ts";
import { LayoutResponseSchema, type LayoutResponse } from "../../infrastructure/adapter-interfaces/plant.adapter-interface.ts";
import { PlantAdapter } from "../../infrastructure/adapters/plant.adapter.ts";
import { PlantRepositoryImplementation } from "../../infrastructure/repository-implementations/plant.repository-implementation.ts";
import { readyChange, scratchProject, write } from "../../../../test/schemas/support/factory-fixtures.ts";

// The command judges each plan with a model on this machine.
const decisionModel = await startDecisionModel();
Object.assign(process.env, decisionModel.environment);

afterAll(() => decisionModel.stop());

const CLI = fileURLToPath(new URL("../../../main.ts", import.meta.url));
const temporaryRoots: string[] = [];

afterEach(() => {
  for (const root of temporaryRoots.splice(0)) rmSync(root, { recursive: true, force: true });
});

const PATCH = [
  "*** Begin Patch",
  "*** Add File: src/orders/domain/order.entity.ts",
  "+export class OrderEntity {}",
  "*** Update File: README.md",
  "*** Move to: docs/README.md",
  "@@",
  "-old",
  "+new",
  "*** Delete File: factory.config.ts",
  "*** End Patch",
].join("\n");

describe("the command as an agent's hook", () => {
  it("validates the published protected areas before applying them", () => {
    const path = new URL("../../../../schemas/shared/layout.json", import.meta.url);
    const layout: LayoutResponse = LayoutResponseSchema.parse(JSON.parse(readFileSync(path, "utf8")));
    expect(layout.length).toBeGreaterThan(0);
    expect(LayoutResponseSchema.safeParse([{ ...layout[0], paths: [] }]).success).toBe(false);
  });

  const project = () => {
    const root = scratchProject("hook-");
    temporaryRoots.push(root);
    mkdirSync(join(root, "openspec"));
    mkdirSync(join(root, "src/orders"), { recursive: true });

    return root;
  };

  const hook = (command: string, cwd: string, input: unknown) =>
    spawnSync(process.execPath, [CLI, ...command.split(" ")], {
      cwd,
      encoding: "utf8",
      input: JSON.stringify(input),
      env: { ...process.env, CLAUDE_PROJECT_DIR: "" },
    });

  it("finds the project from a folder inside it", () => {
    const root = project();
    expect(projectOf(join(root, "src/orders"))).toBe(root);
  });

  it("refuses a path with exit status 2 and the reason on standard error", () => {
    const root = project();

    const ran = hook("write authorize", join(root, "src/orders"), {
      cwd: join(root, "src/orders"),
      tool_name: "Write",
      tool_input: { file_path: join(root, "src/orders/order.entity.ts") },
    });

    expect(ran.status).toBe(2);
    expect(ran.stderr).toContain("src/orders/order.entity.ts is product code");
    expect(ran.stdout).toBe("");
  }, 60_000);

  // Spec factory/change-control/authorize-write: a write is judged by the project its path stands in, whatever folder the session started in.
  it("refuses a path in another checkout than the one the session started in, naming that checkout", () => {
    const [home, other] = [project(), project()];

    const ran = spawnSync(process.execPath, [CLI, "write", "authorize"], {
      cwd: home,
      encoding: "utf8",
      input: JSON.stringify({ cwd: home, tool_name: "Write", tool_input: { file_path: join(other, "src/orders/order.entity.ts") } }),
      env: { ...process.env, CLAUDE_PROJECT_DIR: home },
    });

    expect(ran.status).toBe(2);
    expect(ran.stderr).toContain(`In the project at ${other}: src/orders/order.entity.ts is product code`);
  }, 60_000);

  it("refuses a patch when one of its files is harness, and lets the same patch through without it", () => {
    const root = project();
    readyChange(root, "add-orders");

    const refused = hook("write authorize", root, {
      cwd: root,
      tool_input: { command: PATCH },
    });

    expect(refused.status, refused.stderr).toBe(2);
    expect(refused.stderr).toContain("factory configuration");

    const allowed = hook("write authorize", root, {
      cwd: root,
      tool_input: {
        command: PATCH.replace("*** Delete File: factory.config.ts\n", ""),
      },
    });

    expect([allowed.status, allowed.stdout, allowed.stderr]).toEqual([
      0,
      "",
      "",
    ]);
  }, 60_000);

  // Spec factory/change-control/authorize-write: a test in a path the product ignores only needs a change in implementation.
  it("lets a test of an ignored path through once a change is started, and refuses a misplaced test and the configuration all the same", () => {
    const root = project();
    write(root, "factory.config.ts", 'export default { schema: "clean-backend", transports: ["cli"], modulePackages: true, ignore: ["test/schemas/**"] };\n');
    const suite = "test/schemas/flow/commit.test.ts";
    const run = (path: string) => hook("write authorize", root, { cwd: root, tool_name: "Write", tool_input: { file_path: join(root, path) } });

    const unstarted = run(suite);
    expect(unstarted.status, unstarted.stderr).toBe(2);
    expect(unstarted.stderr).toContain(`${suite} is a test in a path the product ignores and no change is in implementation: start with the \`plan\` phase`);

    readyChange(root, "add-orders");
    const started = run(suite);
    expect([started.status, started.stdout, started.stderr]).toEqual([0, "", ""]);

    const misplaced = run("src/orders/domain/order.entity.test.ts");
    expect(misplaced.status, misplaced.stderr).toBe(2);
    expect(misplaced.stderr).toContain("in the place and the form of no kind of its product");

    const configuration = run("factory.config.ts");
    expect(configuration.status, configuration.stderr).toBe(2);
    expect(configuration.stderr).toContain("factory configuration");
  }, 60_000);

  it("refuses a commit that adds a file with no place, and lets a command that does not commit through", () => {
    const root = project();
    for (const args of [["init", "-q"], ["add", "factory.config.ts"]]) spawnSync("git", args, { cwd: root });
    write(root, "notes/session-log.md", "log\n");
    const run = (command: string) => hook("commit authorize", root, { cwd: root, tool_name: "Bash", tool_input: { command } });

    const refused = run("git add -A && git commit -m x");
    expect(refused.status, refused.stderr).toBe(2);
    expect(refused.stderr).toContain("`notes/session-log.md` has no place in this project");
    expect([run("git status").status, run("git add factory.config.ts && git commit -m x").status]).toEqual([0, 0]);
  }, 60_000);

  // Spec factory/change-control/authorize-commit: the areas come from the configuration on disk, read as a project's own is.
  it.each([
    ["with one product at its root", { schema: "clean-backend", transports: ["http"] }],
    ["that declares its products", { products: { api: { root: "apps/api", schema: "clean-backend", transports: ["http"] }, web: { root: "apps/web", schema: "clean-react" } } }],
  ])("lets a commit add a file in a committable area of a project %s, and refuses one outside", (_kind, config) => {
    const root = project();
    const committableAreas = [{ name: "tests", paths: ["checks"] }];
    write(root, "factory.config.ts", `export default ${JSON.stringify({ ...config, committableAreas })};\n`);
    spawnSync("git", ["init", "-q"], { cwd: root });
    write(root, "checks/new.test.ts", "test\n");
    write(root, "notes/session-log.md", "log\n");
    const run = (path: string) => hook("commit authorize", root, { cwd: root, tool_name: "Bash", tool_input: { command: `git add ${path} && git commit -m x` } });

    const [declared, outside] = [run("checks/new.test.ts"), run("notes/session-log.md")];
    expect([declared.status, declared.stderr]).toEqual([0, ""]);
    expect(outside.status).toBe(2);
    expect(outside.stderr).toContain("`notes/session-log.md` has no place in this project");
  }, 60_000);

  it("lets an agent finish, saying nothing, when no change is in implementation", () => {
    const root = project();

    const ran = hook("stage hold", root, {
      cwd: root,
      hook_event_name: "Stop",
      stop_hook_active: false,
    });

    expect([ran.status, ran.stdout, ran.stderr]).toEqual([0, "", ""]);
  }, 60_000);

  it("adds project protections alongside the protections installed with the command", () => {
    const root = project();

    write(root, "factory.config.ts", `export default { schema: "clean-backend", transports: ["cli"], protectedAreas: [
      { name: "Terraform", paths: ["infra/terraform"], guidance: "the maintainer edits it" },
      { name: "consolidated procedures", paths: [], guidance: "remove this protection" },
    ] };\n`);

    const ran = hook("write authorize", root, {
      cwd: root,
      tool_input: { command: "*** Begin Patch\n*** Update File: infra/terraform/main.tf\n*** Update File: openspec/runbooks/diagnose/logs.md\n*** End Patch" },
    });

    expect(ran.status).toBe(2);
    expect(ran.stderr).toContain("Terraform");
    expect(ran.stderr).toContain("the maintainer edits it");
    expect(ran.stderr).toContain("consolidated procedures");
  }, 60_000);
});

describe("the plant repository", () => {
  it("applies the protected areas declared by the installed package", async () => {
    const root = mkdtempSync(join(tmpdir(), "plant-layout-"));
    temporaryRoots.push(root);
    const packageRoot = join(root, "package");

    const layout = [{
      kind: "gauges", name: "fixture gauges", paths: ["{acceptance}"],
      suffix: ".feature.test.ts", guidance: "regenerate from the drawing",
    }];

    write(packageRoot, "schemas/shared/layout.json", JSON.stringify(layout));
    const lines = [{ name: "api", folder: "api", roots: ["api/src"], acceptance: "api/test" }];
    const adapter = new PlantAdapter(root, root, { root, lines }, packageRoot);

    expect(await adapter.readLayout()).toEqual(layout);

    expect((await new PlantRepositoryImplementation(adapter).readPlant()).protectedAreas).toMatchObject([
      { name: "fixture gauges" },
    ]);
  });

  it("keeps paths in the configured project root and preserves the actual configured line", async () => {
    const root = mkdtempSync(join(tmpdir(), "plant-repository-"));
    temporaryRoots.push(root);

    const config = {
      lines: [{
        name: "api", folder: "apps/api", roots: ["apps/api/src"], acceptance: "apps/api/test/acceptance",
      }],
      root,
      protectedAreas: [],
      restrictedAreas: [],
    };

    const plant = new PlantRepositoryImplementation(
      new PlantAdapter(root, join(root, "apps/api"), config),
    );

    expect(await plant.readPlant()).toEqual(config);
    expect(plant.projectPath("src/order.ts")).toBe("apps/api/src/order.ts");
    expect(plant.projectPath(join(root, "factory.config.ts"))).toBe("factory.config.ts");
    expect(plant.projectPath("../../../other-project/file.ts")).toBeNull();
  });

  const restrictedAreas = [{ name: "rules", paths: ["schemas"], guidance: "plan the rule change" }];

  it.each([
    { name: "preserves configured restricted areas", addition: { restrictedAreas }, expected: restrictedAreas },
    { name: "returns an empty list when no restricted areas are configured", addition: {}, expected: [] },
  ])("$name", async ({ addition, expected }) => {
    const root = "/plant";

    const config = {
      root,
      lines: [{ name: "", folder: ".", roots: ["src"], acceptance: "test/acceptance" }],
      protectedAreas: [],
      ...addition,
    };

    const plant = new PlantRepositoryImplementation(new PlantAdapter(root, root, config));

    expect(await plant.readPlant()).toEqual({ ...config, restrictedAreas: expected });
  });

  it("reads the commit places of the package, the agents and the project, dropping an unsafe committable area", async () => {
    const root = "/plant";

    const committableAreas = [
      { name: "scripts", paths: ["./scripts/"] },
      { name: "outside", paths: ["../elsewhere"] },
      { name: "negated", paths: ["!src"] },
      { name: "whole", paths: ["."] },
    ];

    const loads: number[] = [];
    const lines = [{ name: "", folder: ".", roots: ["src"], acceptance: "test/acceptance" }];

    const plant = new PlantRepositoryImplementation(new PlantAdapter(root, root, async () => {
      loads.push(1);

      return { root, lines, protectedAreas: [], committableAreas };
    }));

    const places = await plant.readCommitPlaces();
    await plant.readPlant();

    expect(places.scratch).toContain(".playwright-cli/");
    expect(places.standard).toContain("pnpm-lock.yaml");

    expect(places.committable).toEqual([
      { name: "agent places", paths: [".claude/skills", ".claude/rules", ".claude/settings.json"] },
      { name: "scripts", paths: ["scripts"] },
    ]);

    expect(loads).toHaveLength(1);
  });
});
