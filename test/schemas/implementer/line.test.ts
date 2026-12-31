import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { project, rules } from "../../../factory/plant.ts";
import { ProcessAdapter } from "../../../factory/shared/infrastructure/adapters/process.adapter.ts";
import backend from "../../../schemas/clean-backend/workstreams/backend-framework/workstream.ts";
import react from "../../../schemas/clean-react/workstreams/react-framework/workstream.ts";
import modules from "../../../schemas/shared/cores/clean-core/workstreams/modules/workstream.ts";
import { linkTypeTooling, scratchProject, typeSection, write } from "../support/factory-fixtures.ts";

const { self } = new ProcessAdapter();

const roots: string[] = [];
const scratch = () => {
  const root = scratchProject("implementer-line-");
  roots.push(root);
  return root;
};
const check = (root: string, ...args: string[]) => self(root, ["line", "check", ...args]);

afterAll(() => {
  for (const root of roots) rmSync(root, { recursive: true, force: true });
});

describe("Rule: A workstream can be checked alone", () => {
  it.each([
    ["app-domain", "entity-validates-with-schema"],
    ["infrastructure", "repository-depends-on-adapter-interface"],
    ["adapters", "adapter-implements-interface"],
    ["modules", "modules-are-isolated"],
    ["modules", "entity-validates-with-schema"],
  ])("`%s` evaluates `%s`", (workstream, rule) => {
    expect(rules.ruleIds(project.architecture, workstream)).toContain(rule);
  });

  it.each([
    ["app-domain", "repository-implements-interface"],
    ["infrastructure", "use-case-is-class-with-execute"],
    ["infrastructure", "adapter-implements-interface"],
    ["adapters", "repository-depends-on-adapter-interface"],
  ])("`%s` leaves `%s` out", (workstream, rule) => {
    expect(rules.ruleIds(project.architecture, workstream)).not.toContain(rule);
  });

  it("`app-domain` checked on module `billing`", () => {
    const root = scratch();
    for (const module of ["billing", "orders"])
      write(root, `src/${module}/domain/entities/order.entity.ts`, "import { z } from 'zod';\nexport const id = z.string();\n");
    const result = check(root, "--workstream", "app-domain", "--module", "billing");
    expect(result.status, result.output).toBe(1);
    expect(result.output).toContain("src/billing/domain/entities/order.entity.ts");
    expect(result.output).not.toContain("src/orders/");
  });

  it("the unknown workstream `nothing`", () => {
    const result = check(scratch(), "--workstream", "nothing");
    expect(result.status, result.output).toBe(2);
    expect(result.output).toContain("Workstreams: app-domain, infrastructure, adapters, modules, backend-framework");
  });
});

describe("Rule: Module rules hold whatever the module root contains", () => {
  it.each([0, 1, 3])("the module rules exist with `%i` modules", (count) => {
    const root = scratch();
    mkdirSync(join(root, "src"));
    for (let i = 0; i < count; i++) mkdirSync(join(root, "src", `module${i}`));
    const back = process.cwd();
    process.chdir(root);
    try {
      const ids = [...rules.ownRuleIds(project.architecture, "modules")];
      expect(ids).toEqual(expect.arrayContaining(["modules-are-isolated", "shared-imports-no-module"]));
    } finally {
      process.chdir(back);
    }
  });
});

describe("Rule: Whole-product checks belong to no workstream", () => {
  const checks = ["no-unused-files", "no-unused-exports", "duplication-below-threshold", "no-type-errors"];
  const commands = [
    { command: "factory line check --workstream modules", args: ["--workstream", "modules"], evaluated: "no" },
    { command: "factory line check", args: [], evaluated: "yes" },
  ];
  const output = new Map<string, string>();
  beforeAll(() => {
    const root = scratch();
    linkTypeTooling(root);
    write(root, "src/shared/framework/router/cli.ts", "export {};\n");
    write(root, "src/main.ts", 'import "./shared/framework/router/cli.ts";\nexport const main = () => 42;\n');
    for (const { command, args } of commands) {
      const result = check(root, ...args);
      expect(result.status, result.output).toBe(0);
      output.set(command, result.output);
    }
  });
  it.each(commands.flatMap((command) => checks.map((rule) => ({ ...command, rule }))))(
    "`$command` evaluates `$rule` `$evaluated`",
    ({ command, rule, evaluated }) => {
      expect(output.get(command)?.includes(`${rule} (whole product)`)).toBe(evaluated === "yes");
    },
  );
});

describe("the workstreams that prove more than a module", () => {
  it("are the one whose rules read every module, and each framework with its end-to-end tests", () => {
    expect(modules).toMatchObject({ acrossModules: true });
    expect([backend, react]).toMatchObject([{ tests: ["e2e"] }, { tests: ["e2e"] }]);
  });
});

describe("Rule: Whole-product checks see the same product the zones see", () => {
  const tools = "tools/build.ts";
  const unit = "test/unit/orders/domain/order.entity.test.ts";
  const reports = new Map<boolean, string>();
  beforeAll(() => {
    for (const ignore of [true, false]) {
      const root = scratch();
      write(root, "factory.config.ts", `export default { schema: "clean-backend", transports: ["cli"], ignore: ${JSON.stringify(ignore ? ["tools/**"] : [])} };\n`);
      write(root, "src/main.ts", "export const main = () => 42;\n");
      write(root, tools, "export const build = () => 'build';\n");
      write(root, unit, "export const orderId = 'order-1';\n");
      reports.set(ignore, check(root, "--whole").output);
    }
  });
  const cases = [
    { file: tools, rule: "no-unused-files", ignore: true, reported: "no" },
    { file: tools, rule: "no-unused-exports", ignore: true, reported: "no" },
    { file: tools, rule: "duplication-below-threshold", ignore: true, reported: "no" },
    { file: tools, rule: "no-unused-files", ignore: false, reported: "yes" },
    { file: unit, rule: "no-unused-files", ignore: false, reported: "no" },
  ];
  for (const { file, rule, ignore, reported } of cases) {
    it(`\`${file}\` is reported by \`${rule}\` as \`${reported}\``, () => {
      const report = reports.get(ignore) ?? "";
      const heading = `▶ ${rule} (whole product)`;
      expect(report).toContain(heading);
      const inspection = report.split(heading)[1]!.split("▶ ")[0]!;
      expect(inspection.includes(file)).toBe(reported === "yes");
    });
  }
});

const WRONG = "export const total: string = 42;\n";

describe("Rule: Type errors fail the whole-product check", () => {
  const reports = new Map<string, string>();
  const cases = [
    { ignore: "nothing", path: "src/orders/domain/order.entity.ts", reported: "yes" },
    { ignore: "nothing", path: "test/unit/orders/domain/order.entity.test.ts", reported: "yes" },
    { ignore: "nothing", path: "test/acceptance/orders/get-order.feature.test.ts", reported: "no" },
    { ignore: "tools/**", path: "tools/build.ts", reported: "no" },
  ];
  beforeAll(() => {
    for (const ignore of ["nothing", "tools/**"]) {
      const root = scratch();
      linkTypeTooling(root);
      const ignored = ignore === "nothing" ? [] : [ignore];
      write(root, "factory.config.ts", `export default { schema: "clean-backend", transports: ["cli"], ignore: ${JSON.stringify(ignored)} };\n`);
      write(root, "src/main.ts", "export const main = () => 42;\n");
      for (const { path } of cases.filter((each) => each.ignore === ignore)) write(root, path, WRONG);
      reports.set(ignore, check(root).output);
    }
  });
  for (const { ignore, path, reported } of cases)
    it(`\`${path}\` holding a type error is reported by \`no-type-errors\` as \`${reported}\``, () => {
      const section = typeSection(reports.get(ignore) ?? "");
      expect(section.includes(path)).toBe(reported === "yes");
    });
});
