// Synced by feat2test. Matching step implementations are preserved.

import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadSchema } from "factory/sdk";
import { expect, onTestFinished } from "vitest";
import { ChangeControlController } from "../../framework/controllers/change-control.controller.ts";
import { BaseController } from "../../../shared/framework/router/index.ts";
import { PACKAGE_ROOT } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { installStandInFactory, STAND_IN_REFUSAL, write } from "../../../../test/schemas/support/factory-fixtures.ts";
import { PlantAdapter } from "../../infrastructure/adapters/plant.adapter.ts";
import { AuthorizeWriteUseCase } from "../../application/use-cases/authorize-write.use-case.ts";
import { AuthorizeWriteSaga } from "../../framework/sagas/authorize-write.saga.ts";
import type { LineParams } from "../../domain/schemas/line.schema.ts";
import type { RestrictedAreaParams } from "../../domain/schemas/restricted-area.schema.ts";
import { AuthorizationValueObject } from "../../domain/value-objects/authorization.value-object.ts";
import { InMemoryPlantRepository } from "./repositories/in-memory-plant.repository.ts";

/** What each stand-in of the delta spec installs in the other checkout: the version it names and the status its command exits with. */
const INSTALLED: Record<string, { version?: string; status: number } | undefined> = {
  "no factory": undefined,
  "the session's version": { status: 2 },
  "another version that refuses every write": { version: "0.0.1", status: 2 },
  "another version that allows every write": { version: "0.0.1", status: 0 },
  "another version that fails": { version: "0.0.1", status: 1 },
};

/** A project with one product whose code is under `src`, as the factory reads it from any checkout. */
const registerOneProduct = (): void => BaseController.register({
  products: {
    projectProducts: async () => [{ name: "", root: ".", config: { acceptance: "test/acceptance" } }],
    legacyProducts: async () => [],
    readProjectConfig: async () => undefined,
    productRoots: () => ["src"],
  },
  buildingWorkOrders: async () => [],
});

export function createSteps() {
  const plant = new InMemoryPlantRepository();
  let home = "";
  let there = "";

  const scratch = (...files: string[]): string => {
    const root = mkdtempSync(join(tmpdir(), "checkout-"));
    onTestFinished(() => rmSync(root, { recursive: true, force: true }));
    for (const file of files) write(root, file, "x\n");

    return root;
  };

  const authorize = new AuthorizeWriteUseCase(plant);
  const configuredRoots = ["src", "test/acceptance", "test/integration", "test/unit"];
  let building = 0;
  let releasedOrderReads = 0;
  let made = "clean-backend";
  let active: string | undefined;
  let named: string[] = [];
  let declared: Array<LineParams & { process: string }> = [];
  const implicit: LineParams = { name: "", folder: ".", roots: configuredRoots, acceptance: "test/acceptance" };
  const additions: unknown[] = [];
  const restrictedAreas: RestrictedAreaParams[] = [];
  let authorization: AuthorizationValueObject;

  const declaredProduct = (name: string): LineParams => {
    const product = declared.find((line) => line.name === name);
    expect(product, name).toBeDefined();

    return product!;
  };

  const packageModules = (product: LineParams, modules: string): void => {
    const root = (kind: string) => `${modules}/{module}/test/${kind}`;

    product.tests = { unit: root("unit"), acceptance: root("acceptance"), integration: root("integration"), e2e: root("e2e") };
  };

  const judge = async (files: string[]): Promise<void> => {
    const lines = declared.length ? declared : [implicit];
    const root = "/plant";
    const layout = new PlantAdapter(root, root, { root, lines, additions, restrictedAreas });
    const definition = active ? (await loadSchema(made)).definition : undefined;

    const changes = active && definition ? {
      [active]: {
        artifacts: definition.artifacts.map(({ generates }) => generates),
        records: definition.records.map(({ generates }) => generates),
      },
    } : {};

    plant.seed(await layout.readConfiguration(), changes);

    const orders = Array.from({ length: building }, (_item, i) => ({
      name: i === 0 && active ? active : `change-${i + 1}`,
      process: made,
      builds: made !== "spec-plan",
      lines: named,
    }));

    authorization = await new AuthorizeWriteSaga({
      prepare: () => authorize.prepare(files),
      async listReleased() {
        releasedOrderReads++;

        return orders;
      },
    }).execute();
  };

  return {
    // Context
    productRoots(roots: string): void {
      implicit.roots = roots.split(", ").map((root) => root.replace(/\/\*$/, ""));
      for (const root of implicit.roots) expect([...configuredRoots, "factory"]).toContain(root);
    },
    changesInImplementation(changes: string): void {
      building = Number(changes);
    },
    activeChange(change: string): void {
      active = change;
    },
    changeInImplementationWithSchema(schema: string): void {
      building = 1;
      made = schema;
    },
    projectDeclaresProducts(products: string): void {
      declared = products.split(", ").map((product) => {
        const declaration = /^(\S+) at (\S+)(?:(?: with the schema (\S+))| (marked legacy))?$/.exec(product);
        expect(declaration, product).not.toBeNull();
        const [, name, folder, process = "clean-backend", marked] = declaration!;
        if (marked) return { name: name!, folder: folder!, roots: [folder!], acceptance: "", legacy: true, process: "spec-plan" };

        return {
          name: name!,
          folder: folder!,
          roots: configuredRoots.map((root) => `${folder}/${root}`),
          acceptance: `${folder}/test/acceptance`,
          process,
        };
      });
    },
    changeOfProductInImplementation(changeProduct: string): void {
      named = changeProduct.split(", ");
      const [first, ...others] = named.map((name) => declared.find((product) => product.name === name));
      expect(others.concat(first).every((product) => product !== undefined), changeProduct).toBe(true);
      building = 1;
      made = first!.process;
    },
    projectRestrictsArea(restricted: string): void {
      const declaration = /^(.+) at (\S+)$/.exec(restricted);
      expect(declaration, restricted).not.toBeNull();
      const [, name, path] = declaration!;

      restrictedAreas.push({ name: name!, paths: [path!], guidance: "open a change for this area" });
    },
    productIgnores(ignored: string): void {
      implicit.roots = ["src"];
      implicit.ignore = ignored.split(", ");
      packageModules(implicit, "src");
    },
    projectAddsProtectedArea(added: string): void {
      if (added !== "nothing") additions.push({ name: added, paths: [added], guidance: "the person handles infrastructure" });
    },
    projectRemovesHarnessPart(removed: string): void {
      additions.push({ name: removed, paths: [], guidance: "remove this protection", remove: true });
    },
    changesInImplementationWithSchema(changes: string, schema: string): void {
      building = Number(changes);
      made = schema;
    },
    productHasModulePackages(changeProduct: string, packages: string): void {
      const product = declaredProduct(changeProduct);
      expect(["on", "off"]).toContain(packages);
      if (packages === "on") packageModules(product, `${product.folder}/src`);
    },
    declaredProductIgnores(ignoring: string, ignored: string): void {
      const product = declaredProduct(ignoring);
      product.ignore = ignored.split(", ");
      packageModules(product, `${product.folder}/src`);
    },
    sessionStartedInCheckout(): void {
      registerOneProduct();
      home = scratch("openspec/config.yaml", "factory.config.ts");
    },
    checkoutWithInstalled(installed: string): void {
      expect(Object.keys(INSTALLED)).toContain(installed);
      there = scratch("openspec/config.yaml", "factory.config.ts");
      const standIn = INSTALLED[installed];
      const { version } = JSON.parse(readFileSync(join(PACKAGE_ROOT, "package.json"), "utf8")) as { version: string };
      if (standIn) installStandInFactory(there, standIn.version ?? version, standIn.status);
    },
    folderThatIs(folder: string): void {
      const folders: Record<string, () => string> = {
        "no project": () => scratch(),
        "a project that does not use the factory": () => scratch("openspec/config.yaml"),
        "the session's own checkout": () => home,
      };

      expect(Object.keys(folders)).toContain(folder);
      there = folders[folder]!();
    },

    // Action
    async aboutToWrite(path: string): Promise<void> {
      await judge([path]);
    },
    async aboutToWriteSeveral(paths: string): Promise<void> {
      await judge(paths.split(", "));
    },
    async aboutToWriteThere(path: string): Promise<void> {
      const answer = await ChangeControlController.authorizeWrite({
        command: "write authorize", args: [], input: { cwd: home, tool_input: { file_path: join(there, path) } }, workingDirectory: home, projectDirectory: home,
      });

      authorization = AuthorizationValueObject.answered([path], answer.warnings ?? []);
    },

    // Outcome
    writeVerdict(verdict: string): void {
      expect(authorization.allowed ? "allowed" : "refused", JSON.stringify(authorization.refusals)).toBe(verdict);
    },
    refusalNamesPhase(phase: string): void {
      expect(authorization.refusals.map(({ reason }) => reason).join("\n")).toContain(`\`${phase}\` phase`);
    },
    refusalNamesHarnessPart(part: string): void {
      if (part === "none") return expect(authorization.refusals).toEqual([]);

      expect(authorization.blockedBy?.name).toBe(part);
      expect(authorization.refusals.map(({ part }) => part)).toContain(part);
      expect(authorization.refusals.map(({ reason }) => reason).join("\n")).toContain(part);
    },
    workOrdersRead(reads: string): void {
      expect(releasedOrderReads).toBe(Number(reads));
    },
    refusalNamesArea(area: string): void {
      expect(authorization.refusals.map(({ reason }) => reason).join("\n")).toContain(` belongs to ${area} and `);
    },
    refusalNames(words: string): void {
      expect(authorization.refusals.map(({ reason }) => reason).join("\n")).toContain(words);
    },
    refusalTells(instruction: string): void {
      const said: Record<string, string> = {
        "not to move the file or rename it to pass": "Do not move the file and do not rename it to pass.",
        "to say what it was proving and which kind proves it": "Say what you were trying to prove and which kind proves it",
        "to stop and have a separate agent review its reason": "stop: have a separate agent review what took your work outside the design",
        "to ask the person only if the reason stands": "ask the person, with the evidence, only if that reason stands",
      };

      expect(Object.keys(said)).toContain(instruction);
      expect(authorization.refusals.map(({ reason }) => reason).join("\n")).toContain(said[instruction]);
    },
    writeJudgedBy(judge: string): void {
      const refusedThere = authorization.refusals.some(({ reason }) => reason.includes(STAND_IN_REFUSAL));

      expect(["the session's factory", "the factory installed there"]).toContain(judge);
      if (judge === "the factory installed there") expect(existsSync(join(there, "asked.json"))).toBe(true);
      expect(refusedThere).toBe(judge === "the factory installed there" && !authorization.allowed);
    },
    refusalNamesThatCheckout(): void {
      expect(authorization.refusals.map(({ reason }) => reason).join("\n")).toContain(`In the project at ${there}: `);
    },
  };
}
