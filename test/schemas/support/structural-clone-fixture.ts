import { rmSync } from "node:fs";
import { onTestFinished } from "vitest";
import { ProcessAdapter } from "../../../factory/shared/infrastructure/adapters/process.adapter.ts";
import { linkTypeTooling, scratchProject, write } from "./factory-fixtures.ts";

const { self } = new ProcessAdapter();

const controllers = [
  {
    name: "OrdersController",
    file: "orders/framework/controllers/orders.controller.ts",
    source: `export class OrdersController {
  static wire(totals: number[], limit: number) {
    let subtotal = 0;
    const selected: number[] = [];
    for (const total of totals) {
      const adjusted = total + 7;
      if (adjusted > limit) {
        selected.push(adjusted);
        subtotal += adjusted;
      }
    }
    return { subtotal, selected };
  }
}
`,
  },
  {
    name: "BillingController",
    file: "billing/framework/controllers/billing.controller.ts",
    source: `export class BillingController {
  static wire(charges: number[], cap: number) {
    let balance = 0;
    const retained: number[] = [];
    for (const charge of charges) {
      const net = charge + 13;
      if (net > cap) {
        retained.push(net);
        balance += net;
      }
    }
    return { balance, retained };
  }
}
`,
  },
];

export function checkStructuralClones(duplicated: boolean) {
  const root = scratchProject("structural-clone-");
  linkTypeTooling(root);

  try {
    const included = duplicated ? controllers : controllers.slice(0, 1);
    for (const { file, source } of included) write(root, `src/${file}`, source);

    const imports = included.map(({ name, file }) => `import { ${name} } from "./${file}";`);
    const calls = included.map(({ name }) => `${name}.wire([20, 30], 10);`);
    write(root, "src/main.ts", [...imports, "", ...calls, ""].join("\n"));

    return self(root, ["line", "check", "--whole"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

/** A function of an end-to-end test: the same 12 lines of steps, with names of its own. */
const journey = (name: string, left: string, right: string) => `
export function ${name}(totals: number[], limit: number) {
  let ${left} = 0;
  const ${right}: number[] = [];
  for (const total of totals) {
    const adjusted = total + ${name.length};
    if (adjusted > limit) {
      ${right}.push(adjusted);
      ${left} += adjusted;
    }
  }
  return { ${left}, ${right} };
}
`;

/**
 * A project with a node product `api` and a web product `web`, where a test writes its end-to-end files, deleted when that test ends.
 */
export const projectWithNodeAndWebProducts = () => {
  const root = scratchProject("e2e-attribution-");
  onTestFinished(() => rmSync(root, { recursive: true, force: true }));
  linkTypeTooling(root, { vite: true });
  write(
    root,
    "factory.config.ts",
    `export default ${JSON.stringify({
      products: {
        api: { root: "apps/api", schema: "clean-backend", transports: ["cli"] },
        web: { root: "apps/web", schema: "clean-react" },
      },
    })};\n`,
  );
  write(root, "apps/api/src/main.ts", "export const main = () => 1;\n");
  write(root, "apps/web/src/main.ts", "export const main = () => 2;\n");

  return root;
};

/** Its four functions repeat the same steps, so its clone groups push any product that counts it over the threshold. */
export const fileWithClones = (root: string, file: string) =>
  write(
    root,
    file,
    [
      journey("firstJourney", "subtotal", "selected"),
      journey("secondJourney", "balance", "retained"),
      journey("thirdJourney", "amount", "kept"),
      journey("fourthJourney", "sum", "chosen"),
    ].join(""),
  );

export const wholeProductChecksRun = (root: string, product: string) =>
  self(root, ["line", "check", "--whole", "--product", product]);
