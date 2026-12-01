# controllers

## reference

```ts src/module/application/use-cases/list-invoices.use-case.ts
export class ListInvoicesUseCase {
  async execute(filters: string[] = []): Promise<string[]> {
    return filters;
  }
}
```

```ts src/module/framework/controllers/invoice.controller.ts
import { ListInvoicesUseCase } from "../../application/use-cases/list-invoices.use-case";
import { BaseController, type CliRequest } from "../../../shared/framework/router";
import type { ControllerResult } from "../../../shared/framework/router/controller-result";

export class InvoiceController extends BaseController {
  static async listInvoices(request: CliRequest): Promise<ControllerResult<string[]>> {
    const invoices = await new ListInvoicesUseCase().execute(request.args);

    return { data: invoices, lines: invoices };
  }
}
```

## scaffolds

```ejs src/shared/framework/router/controller-result.ts
export type FailureKind = "refused" | "invalid" | "broken";

export type ControllerResult<Data = unknown> = {
  data?: Data;
  lines?: string[];
  warnings?: string[];
  failure?: { kind: FailureKind; message: string };
};
```

## controller-returns-a-result

### controller-writes-terminal

```ts src/module/framework/controllers/invoice.controller.ts
import { terminal } from "../../../shared/infrastructure/adapters/terminal.adapter";
import { ListInvoicesUseCase } from "../../application/use-cases/list-invoices.use-case";
import { BaseController } from "../../../shared/framework/router";

export class InvoiceController extends BaseController {
  static async listInvoices(): Promise<void> {
    for (const invoice of await new ListInvoicesUseCase().execute()) terminal.write(invoice);
  }
}
```

```expect
- src/module/framework/controllers/invoice.controller.ts (archunit)
```

### controller-returns-exit-code

```ts src/module/framework/controllers/invoice.controller.ts
import { ListInvoicesUseCase } from "../../application/use-cases/list-invoices.use-case";
import { BaseController } from "../../../shared/framework/router";

export class InvoiceController extends BaseController {
  static async listInvoices(): Promise<number> {
    return (await new ListInvoicesUseCase().execute()).length ? 0 : 1;
  }
}
```

```expect
- src/module/framework/controllers/invoice.controller.ts (archunit)
```

### controller-reads-environment

```ts src/module/framework/controllers/invoice.controller.ts
import { ListInvoicesUseCase } from "../../application/use-cases/list-invoices.use-case";
import { BaseController } from "../../../shared/framework/router";

export class InvoiceController extends BaseController {
  static async listInvoices(): Promise<{ data: string[] }> {
    return { data: await new ListInvoicesUseCase().execute(process.env.INVOICE_FILTER) };
  }
}
```

```expect
- src/module/framework/controllers/invoice.controller.ts (archunit)
```

## controller-holds-no-wiring

### controller-declares-ports

```ts src/module/framework/controllers/invoice.controller.ts
import { ListInvoicesUseCase } from "../../application/use-cases/list-invoices.use-case";
import { BaseController } from "../../../shared/framework/router";

export type InvoicePorts = { root: string };

export class InvoiceController extends BaseController {
  static async listInvoices(): Promise<{ data: string[] }> {
    return { data: await new ListInvoicesUseCase().execute() };
  }
}
```

```expect
- src/module/framework/controllers/invoice.controller.ts (archunit)
```

### controller-mutable-wiring

```ts src/module/framework/controllers/invoice.controller.ts
import { ListInvoicesUseCase } from "../../application/use-cases/list-invoices.use-case";
import { BaseController } from "../../../shared/framework/router";

let wiring: { root: string };

export function configureInvoiceController(root: string) {
  wiring = { root };
}

export class InvoiceController extends BaseController {
  static async listInvoices(): Promise<{ data: string[] }> {
    return { data: await new ListInvoicesUseCase().execute(wiring.root) };
  }
}
```

```expect
- src/module/framework/controllers/invoice.controller.ts (archunit)
```

## controllers-vocabulary

### file-outside-controllers

```ts src/module/framework/views/invoice.view.ts
export const invoiceLine = (id: string): string => `invoice ${id}`;
```

```expect
- src/module/framework/views/invoice.view.ts (archunit)
```

### saga-outside-sagas

```ts src/module/framework/compile-invoices.saga.ts
export class CompileInvoicesSaga {}
```

```expect
- src/module/framework/compile-invoices.saga.ts (archunit)
```

## controller-composes-its-module

### controller-imports-other-module

```ts src/billing/application/use-cases/list-invoices.use-case.ts
export class ListInvoicesUseCase {
  execute(): string[] {
    return [];
  }
}
```

```ts src/module/framework/controllers/invoice.controller.ts
import { ListInvoicesUseCase } from "../../../billing/application/use-cases/list-invoices.use-case";

const listInvoices = new ListInvoicesUseCase();

export class InvoiceController {
  listInvoices(): string[] {
    return listInvoices.execute();
  }
}
```

```expect
- src/module/framework/controllers/invoice.controller.ts (archunit)
```

### controller-delegates-composition

```ts src/module/application/use-cases/list-invoices.use-case.ts
export class ListInvoicesUseCase {
  execute(): string[] {
    return [];
  }
}
```

```ts src/module/framework/controllers/invoice.controller.ts
import type { ListInvoicesUseCase } from "../../application/use-cases/list-invoices.use-case";

export class InvoiceController {
  constructor(private readonly list: ListInvoicesUseCase) {}

  listInvoices(): string[] {
    return this.list.execute();
  }
}
```

```expect
- src/module/framework/controllers/invoice.controller.ts (archunit)
```

## controller-method-per-use-case

### two-methods-one-use-case

```ts src/module/framework/controllers/invoice.controller.ts
import { ListInvoicesUseCase } from "../../application/use-cases/list-invoices.use-case";

const listInvoices = new ListInvoicesUseCase();

export class InvoiceController {
  listInvoices(): Promise<string[]> {
    return listInvoices.execute();
  }

  listAllInvoices(): Promise<string[]> {
    return listInvoices.execute();
  }
}
```

```expect
- src/module/framework/controllers/invoice.controller.ts (archunit)
```

### use-case-without-method

```ts src/module/application/use-cases/list-invoices.use-case.ts
export class ListInvoicesUseCase {
  async execute(): Promise<string[]> {
    return [];
  }
}
```

```ts src/module/application/use-cases/count-invoices.use-case.ts
export class CountInvoicesUseCase {
  execute(): number {
    return 0;
  }
}
```

```ts src/module/framework/controllers/invoice.controller.ts
import { ListInvoicesUseCase } from "../../application/use-cases/list-invoices.use-case";

const listInvoices = new ListInvoicesUseCase();

export class InvoiceController {
  listInvoices(): Promise<string[]> {
    return listInvoices.execute();
  }
}
```

```expect
- src/module/framework/controllers/invoice.controller.ts (archunit)
```

## module-has-a-controller

### use-cases-without-framework

```ts src/module/application/use-cases/list-invoices.use-case.ts
export class ListInvoicesUseCase {
  execute(): string[] {
    return [];
  }
}
```

```expect
- src/module/application/use-cases/list-invoices.use-case.ts (archunit)
```

### framework-without-controller

```ts src/module/application/use-cases/list-invoices.use-case.ts
export class ListInvoicesUseCase {
  execute(): string[] {
    return [];
  }
}
```

```ts src/module/framework/sagas/close-month.saga.ts
export class CloseMonthSaga {}
```

```expect
- src/module/application/use-cases/list-invoices.use-case.ts (archunit)
```

## saga-orchestrates-use-cases

### saga-imports-adapter

```ts src/module/infrastructure/adapters/http-invoice.adapter.ts
export class HttpInvoiceAdapter {
  async listInvoices(): Promise<string[]> {
    return [];
  }
}
```

```ts src/module/framework/sagas/compile-invoices.saga.ts
import { HttpInvoiceAdapter } from "../../infrastructure/adapters/http-invoice.adapter";

export class CompileInvoicesSaga {
  execute(): Promise<string[]> {
    return new HttpInvoiceAdapter().listInvoices();
  }
}
```

```expect
- src/module/framework/sagas/compile-invoices.saga.ts (archunit)
```

### saga-imports-other-module

```ts src/billing/application/use-cases/list-invoices.use-case.ts
export class ListInvoicesUseCase {
  execute(): string[] {
    return [];
  }
}
```

```ts src/module/framework/sagas/compile-invoices.saga.ts
import { ListInvoicesUseCase } from "../../../billing/application/use-cases/list-invoices.use-case";

export class CompileInvoicesSaga {
  execute(): string[] {
    return new ListInvoicesUseCase().execute();
  }
}
```

```expect
- src/module/framework/sagas/compile-invoices.saga.ts (archunit)
```

## cli-commands-are-noun-verb

### flat-verb-command

```ts src/module/framework/handlers/invoice.routes.ts
export const invoiceRoutes = [{ source: { kind: "cli", command: "list" }, controller: InvoiceController, method: InvoiceController.listInvoices.name }];
```

```expect
- src/module/framework/handlers/invoice.routes.ts (archunit)
```

## framework-json-has-schema

### framework-json-without-schema

```ts src/main.ts
export {};
```

```json src/module/framework/settings.json
{ "limit": 4 }
```

```expect
- src/module/framework/settings.json (archunit)
```
