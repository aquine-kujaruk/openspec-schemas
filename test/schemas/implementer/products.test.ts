import { mkdirSync, mkdtempSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ONE_SCHEMA,
  write,
} from "../support/factory-fixtures.ts";
import { graph, listProducts, products, schema } from "../../../factory/plant.ts";
import { PACKAGE_ROOT } from "../../../factory/shared/infrastructure/adapters/process.adapter.ts";
const { currentProduct, PRODUCT_VARIABLE, productHolding, projectProducts, legacyProducts } = products;

/** Spec: `implementer`, "A project declares its products by folder" and "Each product's specs and acceptance tests live under that product". */
const project = (config?: object) => {
  const root = mkdtempSync(join(tmpdir(), "products-"));
  write(
    root,
    "factory.config.ts",
    config ? `export default ${JSON.stringify(config)};\n` : ONE_SCHEMA,
  );
  return root;
};

const MONOREPO = {
  products: {
    api: { root: "apps/api", schema: "clean-backend", transports: ["cli"], modules: "src/*" },
    worker: { root: "apps/worker", schema: "clean-backend", transports: ["cli"], modules: "lib/*" },
    contracts: { root: "packages/contracts", schema: "spec-plan" },
  },
};

const WEB_PRODUCTS = {
  products: {
    web: { root: "apps/web", schema: "clean-react" },
    shop: { root: "apps/shop", schema: "clean-react", e2e: "journeys" },
  },
};

const PACKAGED = {
  products: {
    web: { root: "apps/web", schema: "clean-react", modulePackages: true },
    shop: { root: "apps/shop", schema: "clean-react", modulePackages: true, e2e: "journeys" },
    desk: { root: "apps/desk", schema: "clean-react", modulePackages: true, e2e: "flows/{module}" },
  },
};

/** Spec: `implementer`, "With module packages the end-to-end root sits inside each module". */
describe("Rule: With module packages the end-to-end root sits inside each module", () => {
  it.each([
    ["apps/web", "test/e2e", "apps/web/src/{module}/test/e2e"],
    ["apps/shop", "journeys", "apps/shop/src/{module}/journeys"],
    ["apps/desk", "flows/{module}", "apps/desk/flows/{module}"],
  ])("the web product at `%s` with module packages and its `e2e` at `%s` resolves it to `%s`", async (root, _setting, resolved) => {
    const products = await projectProducts(project(PACKAGED));

    expect(products.find((product) => product.root === root)!.config.e2e).toBe(resolved);
  });
});

/** Spec: `implementer`, "With module packages the product's own test folder is no place". */
describe("Rule: With module packages the product's own test folder is no place", () => {
  it.each([
    ["clean-react", "apps/web", "on", "apps/web/test/e2e/**", "no"],
    ["clean-react", "apps/web", "on", "apps/web/test/*.ts", "no"],
    ["clean-react", "apps/web", "on", "apps/web/test/**/*.md", "no"],
    ["clean-react", "apps/web", "on", "apps/web/src/*/test/e2e/**", "yes"],
    ["clean-backend", "apps/api", "on", "apps/api/src/*/test/e2e/**", "yes"],
    ["clean-backend", "apps/api", "on", "apps/api/test/*.ts", "no"],
    ["clean-backend", "apps/api", "off", "apps/api/test/*.ts", "yes"],
    ["clean-react", "apps/web", "off", "apps/web/test/e2e/**", "yes"],
  ])("the `%s` product at `%s` with module packages `%s` lets `%s` stay outside every zone: `%s`", async (schema, root, packages, pattern, allowed) => {
    const entry = { root, schema, modulePackages: packages === "on", ...(schema === "clean-backend" ? { transports: ["cli"] } : {}) };
    const [product] = await projectProducts(project({ products: { only: entry } }));

    expect(product!.config.allowUnmatched.includes(pattern)).toBe(allowed === "yes");
  });
});

describe("Rule: A project declares its products by folder", () => {
  it.each([
    ["api", "modules", "apps/api/src/*"],
    ["worker", "modules", "apps/worker/lib/*"],
    ["api", "acceptance", "apps/api/test/acceptance"],
    ["api", "unit", "apps/api/test/unit"],
    ["api", "productSpecs", "openspec/specs/api/*/*/spec.md"],
    ["worker", "productSpecs", "openspec/specs/worker/*/*/spec.md"],
  ])("the product `%s` resolves `%s` to `%s`", async (name, setting, resolved) => {
    const products = await projectProducts(project(MONOREPO));
    const product = products.find((p) => p.name === name)!;
    expect((product.config as Record<string, unknown>)[setting]).toBe(resolved);
  });

  it.each([
    ["web", "e2e", "apps/web/test/e2e"],
    ["shop", "e2e", "apps/shop/journeys"],
  ])("the product `%s` resolves `%s` to `%s`", async (name, setting, resolved) => {
    const products = await projectProducts(project(WEB_PRODUCTS));
    const product = products.find((p) => p.name === name)!;
    expect((product.config as Record<string, unknown>)[setting]).toBe(resolved);
  });

  it("a product's entry is read under its folder", async () => {
    const [api] = await projectProducts(project(MONOREPO));
    expect(api!.config.entry).toEqual(["apps/api/src/*.ts"]);
  });

  it("the project's top level applies to every product, and a product's entry wins over it", async () => {
    const root = project({
      review: { threshold: 0.9 },
      schemaPackage: "valibot",
      products: {
        api: {
          root: "apps/api",
          schema: "clean-backend", transports: ["cli"],
          schemaPackage: "zod",
        },
      },
    });
    const [api] = await projectProducts(root);
    expect(api!.config.review.threshold).toBe(0.9);
    expect(api!.config.schemaPackage).toBe("zod");
  });

  it("each product takes the defaults and workstreams of its own schema", async () => {
    const products = await projectProducts(project(MONOREPO));
    expect(
      Object.keys(products.find((p) => p.name === "api")!.config.workstreams),
    ).toContain("app-domain");
    expect(
      products.find((p) => p.name === "contracts")!.config.workstreams,
    ).toEqual({});
  });

  it("the other products' folders may stay outside a product's zones", async () => {
    const [api] = await projectProducts(project(MONOREPO));
    expect(api!.config.allowUnmatched).toEqual(
      expect.arrayContaining([
        "apps/worker/**",
        "packages/contracts/**",
        "apps/api/*.config.*",
      ]),
    );
  });

  it("the specification folder, spikes included, may stay outside every zone", async () => {
    const [api] = await projectProducts(project(MONOREPO));
    expect(api!.config.allowUnmatched).toContain("openspec/**");
  });

  it("a legacy entry needs only its root", async () => {
    const root = project({
      products: {
        api: MONOREPO.products.api,
        "api-legacy": { root: "apps/api-legacy", legacy: true },
        "worker-legacy": { root: "apps/worker-legacy", legacy: true, schema: "retired" },
      },
    });

    const lines = await projectProducts(root);
    expect(lines.map(({ name }) => name)).toEqual(["api"]);
    expect(lines[0]!.elsewhere).toEqual(["apps/api-legacy/**", "apps/worker-legacy/**"]);
    expect(lines[0]!.config.allowUnmatched).toEqual(expect.arrayContaining(lines[0]!.elsewhere));
    expect(await legacyProducts(root)).toEqual([
      { name: "api-legacy", root: "apps/api-legacy" },
      { name: "worker-legacy", root: "apps/worker-legacy" },
    ]);
  });

  it("a product without a root or a schema is refused by name", async () => {
    await expect(
      projectProducts(
        project({ products: { api: { schema: "clean-backend", transports: ["cli"] } } }),
      ),
    ).rejects.toThrow(/product api .* root and a schema, or a root and legacy: true/);
  });

  it("without products the project has the one product `.`", async () => {
    const products = await projectProducts(project());
    expect(products).toHaveLength(1);
    expect(products[0]).toMatchObject({ name: "", root: ".", config: { modules: "src/*" } });
  });

  it.each([
    ["acceptance", "test/acceptance"],
    ["unit", "test/unit"],
    ["productSpecs", "openspec/specs/*/*/spec.md"],
  ])(
    "without products the project has one product at its root whose %s is %s",
    async (setting, resolved) => {
      const products = await projectProducts(project());
      expect(products).toHaveLength(1);
      expect(products[0]).toMatchObject({ name: "", root: "." });
      expect((products[0]!.config as Record<string, unknown>)[setting]).toBe(
        resolved,
      );
    },
  );
});

describe("the product a run works on", () => {
  it("is the only one, the one named, or a refusal that says how to name one", async () => {
    expect((await currentProduct(project())).root).toBe(".");
    const root = project(MONOREPO);
    await expect(currentProduct(root)).rejects.toThrow(/--product/);
    process.env[PRODUCT_VARIABLE] = "worker";
    try {
      expect((await currentProduct(root)).root).toBe("apps/worker");
      process.env[PRODUCT_VARIABLE] = "web";
      await expect(currentProduct(root)).rejects.toThrow(
        /no product called web/,
      );
    } finally {
      delete process.env[PRODUCT_VARIABLE];
    }
  });

  it("a path belongs to the product whose folder holds it", async () => {
    const products = await projectProducts(project(MONOREPO));
    expect(productHolding(products, "apps/api/src/orders/index.ts")?.name).toBe(
      "api",
    );
    expect(productHolding(products, "apps/apix/src/index.ts")).toBeUndefined();
    expect(productHolding(products, "README.md")).toBeUndefined();
  });
});

describe("factory process list lists the products", () => {
  it("with their folder and schema, and none when the project declares none", async () => {
    expect(await listProducts(project(MONOREPO))).toEqual([
      { name: "api", root: "apps/api", schema: "clean-backend" },
      { name: "worker", root: "apps/worker", schema: "clean-backend" },
      { name: "contracts", root: "packages/contracts", schema: "spec-plan" },
    ]);
    expect(await listProducts(project())).toEqual([]);
  });
});

describe("a schema's settings", () => {
  const catalogue = () => {
    const root = mkdtempSync(join(tmpdir(), "product-settings-"));
    mkdirSync(join(root, "schemas"));

    for (const name of ["spec-plan", "shared"]) {
      symlinkSync(join(PACKAGE_ROOT, "schemas", name), join(root, "schemas", name));
    }

    write(root, "schemas/settings-fixture/schema.ts", `
      import { z } from ${JSON.stringify(import.meta.resolve("zod"))};
      export default {
        name: "settings-fixture",
        extends: "spec-plan",
        workstreams: ["fixture"],
        settings: z.object({ transports: z.array(z.string()), label: z.string() }),
        defaults: {
          settings: { transports: ["default"], label: "default" },
          workstreams: { fixture: { dependsOn: [] } },
        },
      };
    `);
    write(root, "schemas/settings-fixture/workstreams/fixture/workstream.ts", `
      export default {
        layers: (options) => [{ name: JSON.stringify(options.settings) }],
        checks: [{ id: "fixture", args: [], config: (options) => options.settings }],
      };
    `);

    return root;
  };

  const configured = (transports: unknown) => project({
    transports: ["top"],
    label: "top",
    products: { api: { root: "apps/api", schema: "settings-fixture", transports } },
  });

  it("passes parsed settings in precedence order to a workstream's layers and checks", async () => {
    const root = catalogue();
    const [api] = await projectProducts(configured(["cli"]), root);
    const { workstreams } = await schema.loadSchema("settings-fixture", root);
    const [fixture] = graph.loadWorkstreams(workstreams, { fixture: { layerFiles: [] } }, api!.config.workstreams, api!.config);

    expect(JSON.parse(fixture!.layers[0]!.name)).toEqual({ transports: ["cli"], label: "top" });
    expect(fixture!.checks[0]!.config(api!.config)).toEqual({ transports: ["cli"], label: "top" });
  });

  it("names the product and the invalid setting when validation fails", async () => {
    await expect(projectProducts(configured("cli"), catalogue())).rejects.toThrow(/^api:[\s\S]*transports/);
  });
});
