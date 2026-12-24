# acceptance

## reference

```md openspec/specs/module/list-invoices/spec.md
# module/list-invoices Specification

## Purpose

Listing the invoices of the account, so that whoever bills it sees everything that was issued.

## Requirements

### Requirement: The invoices are listed

The system SHALL list every invoice the repository holds.

#### Scenario Outline: `<count>` stored invoices are listed

- **GIVEN** the repository holds `<count>` invoices <!-- invoicesStored -->
- **WHEN** the invoices are listed <!-- invoicesListed -->
- **THEN** `<count>` invoices are returned <!-- invoicesReturned -->

##### Examples:

  | count |
  | ----- |
  | 0     |
  | 2     |
```

```ts test/acceptance/module/repositories/in-memory-invoice.repository.ts
import type { InvoiceRepositoryInterface } from "../../../../src/module/application/repository-interfaces/invoice.repository-interface.ts";
import type { InvoiceParams } from "../../../../src/module/domain/schemas/invoice.schema";
export class InMemoryInvoiceRepository implements InvoiceRepositoryInterface {
  private invoices: InvoiceParams[] = [];
  seed(invoices: InvoiceParams[]) {
    this.invoices = invoices;
  }
  async listInvoices() {
    return this.invoices;
  }
  async findInvoice(invoiceId: string) {
    return this.invoices.find((invoice) => invoice.id === invoiceId) ?? null;
  }
  async saveInvoice(invoice: InvoiceParams) {
    this.invoices = [...this.invoices.filter((stored) => stored.id !== invoice.id), invoice];
  }
}
```

```ts test/acceptance/module/list-invoices.feature.steps.ts
import { expect } from "vitest";
import { ListInvoicesUseCase } from "../../../src/module/application/use-cases/list-invoices.use-case";
import { InMemoryInvoiceRepository } from "./repositories/in-memory-invoice.repository";
import { paidInvoices } from "./invoices.fixture";
import { hundredUnits } from "../shared/amounts.fixture";
export function createSteps() {
  const invoices = new InMemoryInvoiceRepository();
  let listed = 0;
  return {
    async invoicesStored(count: string) {
      invoices.seed(paidInvoices(Number(count), hundredUnits));
    },
    async invoicesListed() {
      listed = (await new ListInvoicesUseCase(invoices).execute()).length;
    },
    async invoicesReturned(count: string) {
      expect(listed).toBe(Number(count));
    },
  };
}
```

```ts test/acceptance/module/list-invoices.feature.test.ts
import { createSteps } from "./list-invoices.feature.steps";
export const run = async () => {
  const steps = createSteps();
  await steps.invoicesStored("2");
  await steps.invoicesListed();
  await steps.invoicesReturned("2");
};
```

```ts test/acceptance/module/invoices.fixture.ts
import { InvoiceStatus, type InvoiceParams } from "../../../src/module/domain/schemas/invoice.schema";

/** The invoices the steps of this module seed their repositories with. */
export const paidInvoices = (count: number, total: number): InvoiceParams[] =>
  Array.from({ length: count }, (_, index) => ({ id: `i${index}`, total, status: InvoiceStatus.PAID }));
```

```ts test/acceptance/shared/amounts.fixture.ts
/** An amount the steps of every module may use. */
export const hundredUnits = 100;
```

```md openspec/specs/module/pay-invoice/spec.md
# module/pay-invoice Specification

## Purpose

Paying a pending invoice, so that whoever bills the account knows it is settled.

## Requirements

### Requirement: A pending invoice is paid

The system SHALL mark a pending invoice as paid, and SHALL refuse to pay an invoice that is already paid.

#### Scenario Outline: invoice `<id>`, `<before>`, ends `<after>`

- **GIVEN** the repository holds invoice `<id>` as `<before>` <!-- invoiceStoredAs -->
- **WHEN** invoice `<id>` is paid <!-- invoicePaid -->
- **THEN** the payment ends `<after>` <!-- paymentEnds -->

##### Examples:

  | id | before  | after                   |
  | -- | ------- | ----------------------- |
  | 2  | pending | paid                    |
  | 1  | paid    | refused as already paid |
```

```ts test/acceptance/module/pay-invoice.feature.steps.ts
import { expect } from "vitest";
import { PayInvoiceUseCase } from "../../../src/module/application/use-cases/pay-invoice.use-case";
import { InvoiceAlreadyPaidException } from "../../../src/module/domain/exceptions/invoice.exceptions";
import { InvoiceSchema } from "../../../src/module/domain/schemas/invoice.schema";
import { InMemoryInvoiceRepository } from "./repositories/in-memory-invoice.repository";
export function createSteps() {
  const invoices = new InMemoryInvoiceRepository();
  let outcome = "";
  return {
    async invoiceStoredAs(id: string, before: string) {
      invoices.seed([{ id, total: 25, status: InvoiceSchema.shape.status.parse(before) }]);
    },
    async invoicePaid(id: string) {
      try {
        outcome = (await new PayInvoiceUseCase(invoices).execute(id)).status;
      } catch (error) {
        if (!(error instanceof InvoiceAlreadyPaidException)) throw error;
        outcome = "refused as already paid";
      }
    },
    async paymentEnds(after: string) {
      expect(outcome).toBe(after);
    },
  };
}
```

```ts test/acceptance/module/pay-invoice.feature.test.ts
import { createSteps } from "./pay-invoice.feature.steps";
export const run = async () => {
  const steps = createSteps();
  await steps.invoiceStoredAs("2", "pending");
  await steps.invoicePaid("2");
  await steps.paymentEnds("paid");
};
```

## scaffolds

```ejs test/acceptance/<module>/repositories/in-memory-<name>.repository.ts
import type { <%= Name %>RepositoryInterface } from "../../../../src/<%= module %>/application/repository-interfaces/<%= name %>.repository-interface";
import type { <%= Name %>Params } from "../../../../src/<%= module %>/domain/schemas/<%= name %>.schema";

export class InMemory<%= Name %>Repository implements <%= Name %>RepositoryInterface {
  private items: <%= Name %>Params[] = [];

  seed(items: <%= Name %>Params[]) {
    this.items = items;
  }
}
```

## acceptance-test-targets-use-case

### steps-without-use-case

```md openspec/specs/module/ghost/spec.md
# module/ghost Specification
```

```ts test/acceptance/module/ghost.feature.steps.ts
export function createSteps() {
  return {};
}
```

```expect
- test/acceptance/module/ghost.feature.steps.ts (archunit)
```

### steps-without-spec

```ts src/module/application/use-cases/pay-invoice.use-case.ts
export class PayInvoiceUseCase {
  execute() {
    return 1;
  }
}
```

```ts test/acceptance/module/pay-invoice.feature.steps.ts
export function createSteps() {
  return {};
}
```

```expect
- test/acceptance/module/pay-invoice.feature.steps.ts (archunit)
```

### hand-written-test

```ts test/acceptance/module/list-invoices.test.ts
export const run = () => 1;
```

```expect
- test/acceptance/module/list-invoices.test.ts (archunit)
```

### test-outside-module-folder

```ts test/acceptance/list-invoices.feature.steps.ts
export function createSteps() {
  return {};
}
```

```expect
- test/acceptance/list-invoices.feature.steps.ts (archunit)
```

### helper-outside-repositories

```ts test/acceptance/module/module.fakes.ts
export const inMemoryInvoices = () => ({ listInvoices: async () => [] });
```

```expect
- test/acceptance/module/module.fakes.ts (archunit)
```

### fixture-outside-module-folder

```ts test/acceptance/invoices.fixture.ts
export const paidInvoices = () => [];
```

```expect
- test/acceptance/invoices.fixture.ts (archunit)
```

## acceptance-repository-is-a-repository

### repository-without-interface

```ts test/acceptance/module/repositories/in-memory-invoice.repository.ts
export class InMemoryInvoiceRepository {
  async listInvoices() {
    return [];
  }
}
```

```expect
- test/acceptance/module/repositories/in-memory-invoice.repository.ts (archunit)
```

### repository-with-constructor-args

```ts test/acceptance/module/repositories/in-memory-invoice.repository.ts
import type { InvoiceRepositoryInterface } from "../../../../src/module/application/repository-interfaces/invoice.repository-interface";
import type { InvoiceParams } from "../../../../src/module/domain/schemas/invoice.schema";
export class InMemoryInvoiceRepository implements InvoiceRepositoryInterface {
  constructor(private readonly invoices: InvoiceParams[]) {}
  async listInvoices() {
    return this.invoices;
  }
  async findInvoice(invoiceId: string) {
    return this.invoices.find((invoice) => invoice.id === invoiceId) ?? null;
  }
}
```

```expect
- test/acceptance/module/repositories/in-memory-invoice.repository.ts (archunit)
```

### repository-misnamed

```ts test/acceptance/module/repositories/invoice-double.ts
import type { InvoiceRepositoryInterface } from "../../../../src/module/application/repository-interfaces/invoice.repository-interface";
export class InvoiceDouble implements InvoiceRepositoryInterface {
  async listInvoices() {
    return [];
  }
  async findInvoice() {
    return null;
  }
}
```

```expect
- test/acceptance/module/repositories/invoice-double.ts (archunit)
```

## acceptance-throws-domain-exceptions

### steps-throw-raw-error

```ts test/acceptance/module/list-invoices.feature.steps.ts
export function createSteps() {
  return {
    async invoicesStored(count: string) {
      if (Number.isNaN(Number(count))) throw new Error(`not a count: ${count}`);
    },
  };
}
```

```expect
- test/acceptance/module/list-invoices.feature.steps.ts (archunit)
```

### repository-throws-foreign-exception

```ts test/acceptance/module/repositories/in-memory-invoice.repository.ts
import type { InvoiceRepositoryInterface } from "../../../../src/module/application/repository-interfaces/invoice.repository-interface";
import { DomainException } from "../../../../src/shared/domain/exceptions/domain.exceptions";
export class InMemoryInvoiceRepository implements InvoiceRepositoryInterface {
  async listInvoices() {
    throw new DomainException("offline");
  }
  async findInvoice() {
    return null;
  }
}
```

```expect
- test/acceptance/module/repositories/in-memory-invoice.repository.ts (archunit)
```

## S07 · core-test-coverage

### untested-operation

```ts src/catalog/application/use-cases/close.ts
export class CloseUseCase { execute() { return "closed"; } }
```

```ts test/catalog.test.ts
it("starts the delivery server", () => expect(server.listening).toBe(true));
```

```expect
yes
```

### reference

```ts src/catalog/application/use-cases/close.ts
export class CloseUseCase { execute() { return "closed"; } }
```

```ts test/acceptance/catalog/close.feature.test.ts
import { expect, it } from "vitest";
import { CloseUseCase } from "../../../src/catalog/application/use-cases/close";
it("closes the catalog through its public use case", () => {
  const close = new CloseUseCase();
  expect(close.execute()).toEqual("closed");
});
```

```expect
no
```
