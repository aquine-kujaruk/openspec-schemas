import { rmSync } from "node:fs";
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
