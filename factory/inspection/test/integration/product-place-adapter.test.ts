import { spawnSync } from "node:child_process";
import { expect, it } from "vitest";
import { defaults } from "../../../../schemas/spec-plan/schema.ts";
import { modulePackageProject } from "../../../shared/test/integration/module-packages.fixture.ts";
import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import { ProductPlaceAdapter, type ProductPlaceResources } from "../../infrastructure/adapters/product-place.adapter.ts";

const BILLING = "apps/api/src/billing";
const SHARED = "apps/api/src/shared";

const sourceOf: ProductPlaceResources["sourceOf"] = async (name) => name === "old" ? undefined : ({
  name: "api", root: "apps/api", config: { ...defaults, modules: "apps/api/src/*", ignore: [] }, elsewhere: ["apps/web/**"],
  workstreams: {
    "app-domain": { tests: ["unit"], layers: () => [{ name: "domain", fallow: { boundaries: [], forbiddenCalls: [], zones: [{ name: "domain", patterns: ["apps/api/src/*/domain/**"] }] } }] },
    modules: { acrossModules: true, layers: () => [{ name: "modules" }] },
  },
});

const product = async () => {
  const project = modulePackageProject();
  project.write("apps/api/tsconfig.json", JSON.stringify({ compilerOptions: { paths: { "@/*": ["./src/*"] } } }));
  project.write(`${BILLING}/domain/invoice.ts`, 'import { money } from "@/shared/domain/money.ts";\nexport { join } from "node:path";\nexport const invoice = money;\n');
  project.write(`${BILLING}/domain/late.ts`, 'export const late = () => import("./style.css?inline");\n');
  project.write(`${BILLING}/domain/style.css`, "a {}\n");
  project.write(`${SHARED}/domain/money.ts`, 'export type { Currency } from "./currency.ts";\nexport const money = 1;\n');
  project.write(`${SHARED}/domain/currency.ts`, 'import { it } from "vitest";\nexport type Currency = typeof it;\n');
  project.write("apps/api/README.md", "# Api\n");
  project.write("docs/guide.ts", "export {};\n");
  project.write("ignored/built.ts", "export {};\n");
  project.write(".gitignore", "node_modules\nignored\n");
  const adapter = () => new ProductPlaceAdapter(project.root, { sourceOf });
  const [place] = await adapter().placesOf(["api"]);

  return { ...project, adapter, place: place! };
};

it("says where each workstream and each module is, and what is no part of the product", async () => {
  const { adapter, place } = await product();

  expect(place.workstreams).toEqual([
    { id: "app-domain", tests: ["unit"], acrossModules: false, patterns: ["apps/api/src/*/domain/**"] },
    { id: "modules", tests: [], acrossModules: true, patterns: [] },
  ]);

  expect(place.modules.map(({ name }) => name)).toEqual(["billing", "shared"]);
  expect(place.modules[0]!.folders).toContain(BILLING);
  expect(place.leftOut).toEqual(expect.arrayContaining(["apps/web/**", "openspec/**", "pnpm-lock.yaml"]));
  expect(place).toMatchObject({ rules: ["apm.lock.yaml"], packages: ["pnpm-lock.yaml"], ownRelease: undefined });
  expect(await adapter().placesOf(["old"])).toEqual([]);
});

it("reads the rules of the repository that holds them from its files", async () => {
  const { root } = await product();
  const [place] = await new ProductPlaceAdapter(root, { sourceOf, own: { rules: ["schemas/**"], release: "factory-" } }).placesOf(["api"]);

  expect(place).toMatchObject({ rules: ["schemas/**"], ownRelease: "factory-" });
});

it("lists the files of a workstream in a module, and what git ignores nowhere", async () => {
  const { root, adapter, place } = await product();
  const mine = [`${BILLING}/domain/invoice.ts`, `${BILLING}/domain/late.ts`, `${BILLING}/domain/style.css`];
  expect(adapter().filesMatching(place, [`${BILLING}/**`])).toEqual(mine);

  expect(spawnSync("git", ["init", "--quiet"], { cwd: root }).status).toBe(0);
  expect(adapter().filesMatching(place, [`${BILLING}/**`])).toEqual(mine);
  expect(adapter().filesMatching(place, ["**"]).filter((path) => /^(?:ignored|docs)|\.md$/.test(path))).toEqual([]);
});

it("follows an import through an alias, one of a type, one made late and one of a style, and stops at a package", async () => {
  const { adapter, place } = await product();

  expect(adapter().reachedFrom([`${BILLING}/domain/invoice.ts`, `${BILLING}/domain/late.ts`], place)).toEqual([
    `${BILLING}/domain/style.css`, `${SHARED}/domain/currency.ts`, `${SHARED}/domain/money.ts`,
  ]);
});

it.each(["@/shared/domain/gone.ts", "./gone.css", "a-package-nobody-installed"])("names the file and its import of %s, which leads nowhere", async (gone) => {
  const { write, adapter, place } = await product();
  write(`${SHARED}/domain/money.ts`, `import "${gone}";\n`);
  const reach = () => adapter().reachedFrom([`${BILLING}/domain/invoice.ts`], place);

  expect(reach).toThrow(QualityException);
  expect(reach).toThrow(`${SHARED}/domain/money.ts imports ${gone}`);
});
