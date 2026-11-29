# controllers

## reference

```ts src/module/application/use-cases/list-invoices.use-case.ts
export class ListInvoicesUseCase {
  async execute(): Promise<string[]> {
    return [];
  }
}
```

```ts src/module/framework/controllers/invoice.controller.ts
import { ListInvoicesUseCase } from "../../application/use-cases/list-invoices.use-case";
import { BaseController } from "../../../shared/framework/router";

const listInvoices = new ListInvoicesUseCase();

export class InvoiceController extends BaseController {
  static async listInvoices(): Promise<string[]> {
    return listInvoices.execute();
  }
}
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
export const invoiceRoutes = [{ command: "list" }];
```

```expect
- src/module/framework/handlers/invoice.routes.ts (archunit)
```
