# modules

## modules-are-isolated

### imports-another-module

```ts src/module/domain/entities/invoice.entity.ts
import { OrderEntity } from "../../../other/domain/entities/order.entity";
export class InvoiceEntity {
  order = new OrderEntity();
}
```

```ts src/other/domain/entities/order.entity.ts
export class OrderEntity {}
```

```expect
- src/module/domain/entities/invoice.entity.ts (archunit)
```

## module-name-is-not-a-layer

### module-named-framework

```ts src/framework/domain/entities/invoice.entity.ts
export class InvoiceEntity {}
```

```expect
- src/framework/domain/entities/invoice.entity.ts (archunit)
```

### module-named-domain

```ts src/domain/application/use-cases/list-invoices.use-case.ts
export class ListInvoicesUseCase {
  execute(): string[] {
    return [];
  }
}
```

```expect
- src/domain/application/use-cases/list-invoices.use-case.ts (archunit)
```

## core-names-no-technology

### use-case-named-after-provider

```ts src/module/application/use-cases/connect-github.use-case.ts
export class ConnectGithubUseCase {
  execute(): string[] {
    return [];
  }
}
```

```expect
- src/module/application/use-cases/connect-github.use-case.ts (archunit)
```

### entity-named-after-protocol

```ts src/module/domain/entities/oauth-grant.entity.ts
export class OauthGrantEntity {}
```

```expect
- src/module/domain/entities/oauth-grant.entity.ts (archunit)
```

### module-named-after-provider

```ts src/stripe/domain/entities/payment.entity.ts
export class PaymentEntity {}
```

```expect
- src/stripe/domain/entities/payment.entity.ts (archunit)
```

## shared-imports-no-module

### shared-imports-module

```ts src/module/domain/entities/invoice.entity.ts
export class InvoiceEntity {}
```

```ts src/shared/domain/entities/audit.entity.ts
import { InvoiceEntity } from "../../../module/domain/entities/invoice.entity";
export class AuditEntity {
  subject = InvoiceEntity;
}
```

```expect
- src/shared/domain/entities/audit.entity.ts (archunit)
```

## no-import-cycles

### import-cycle

```ts src/module/application/use-cases/get-invoice.use-case.ts
import { ListInvoicesUseCase } from "./list-invoices.use-case";
export class GetInvoiceUseCase {
  execute() {
    return new ListInvoicesUseCase();
  }
}
```

```ts src/module/application/use-cases/list-invoices.use-case.ts
import { GetInvoiceUseCase } from "./get-invoice.use-case";
export class ListInvoicesUseCase {
  execute() {
    return new GetInvoiceUseCase();
  }
}
```

```expect
- src/module/application/use-cases/list-invoices.use-case.ts (archunit)
```

## every-file-in-a-zone

### file-outside-every-zone

```ts src/module/utils/format.ts
export const format = (s: string) => s;
```

```expect
- src/module/utils/format.ts (fallow)
```

## no-tests-in-src

Tests live in the configured roots by module and kind.

### test-inside-src

```ts src/module/application/use-cases/list-invoices.use-case.test.ts
export const test = 1;
```

```expect
- src/module/application/use-cases/list-invoices.use-case.test.ts (archunit)
```

## schema-package-only-at-boundaries

### schema-package-in-entity

```ts src/module/domain/entities/invoice.entity.ts
import { z } from "zod";
export class InvoiceEntity {
  constructor(public readonly id: string) {
    z.string().parse(id);
  }
}
```

```expect
- src/module/domain/entities/invoice.entity.ts (oxlint)
```

### schema-package-in-use-case

```ts src/module/application/use-cases/list-invoices.use-case.ts
import { z } from "zod";
export class ListInvoicesUseCase {
  execute(raw: unknown) {
    return z.array(z.string()).parse(raw);
  }
}
```

```expect
- src/module/application/use-cases/list-invoices.use-case.ts (oxlint)
```

### schema-package-in-repository

```ts src/module/infrastructure/repository-implementations/invoice.repository-implementation.ts
import { z } from "zod";
export class InvoiceRepositoryImplementation {
  async listInvoices() {
    return z.array(z.string()).parse([]);
  }
}
```

```expect
- src/module/infrastructure/repository-implementations/invoice.repository-implementation.ts (oxlint)
```

## no-any-in-core

### any-in-entity

```ts src/module/domain/entities/invoice.entity.ts
export class InvoiceEntity {
  constructor(public readonly raw: any) {}
}
```

```expect
- src/module/domain/entities/invoice.entity.ts (archunit)
```

### any-in-repository

```ts src/module/infrastructure/repository-implementations/invoice.repository-implementation.ts
export class InvoiceRepositoryImplementation {
  async listInvoices(): Promise<any[]> {
    return [];
  }
}
```

```expect
- src/module/infrastructure/repository-implementations/invoice.repository-implementation.ts (archunit)
```

### record-any-in-use-case

```ts src/module/application/use-cases/list-invoices.use-case.ts
export class ListInvoicesUseCase {
  execute(filters: Record<string, any>) {
    return Object.keys(filters);
  }
}
```

```expect
- src/module/application/use-cases/list-invoices.use-case.ts (archunit)
```

## identifiers-are-words

### one-letter-parameter

```ts src/module/domain/value-objects/money.value-object.ts
export class MoneyValueObject {
  constructor(readonly cents: number) {}

  plus(m: MoneyValueObject): MoneyValueObject {
    return new MoneyValueObject(this.cents + m.cents);
  }
}
```

```expect
- src/module/domain/value-objects/money.value-object.ts (archunit)
```

### two-letter-schema-field

```ts src/module/domain/schemas/booking.schema.ts
import { z } from "zod";

export const BookingSchema = z.object({ guest: z.string(), to: z.string() });
```

```expect
- src/module/domain/schemas/booking.schema.ts (archunit)
```

## no-raw-error-in-core

### raw-error-in-entity

```ts src/module/domain/entities/invoice.entity.ts
export class InvoiceEntity {
  constructor(public readonly total: number) {
    if (total < 0) throw new Error("negative total");
  }
}
```

```expect
- src/module/domain/entities/invoice.entity.ts (archunit)
```

### raw-error-in-use-case

```ts src/module/application/use-cases/get-invoice.use-case.ts
export class GetInvoiceUseCase {
  execute(invoiceId: string) {
    if (!invoiceId) throw new Error("missing id");
    return invoiceId;
  }
}
```

```expect
- src/module/application/use-cases/get-invoice.use-case.ts (archunit)
```

## no-harness-escapes

### lint-rule-disabled

```ts src/module/domain/entities/invoice.entity.ts
export class InvoiceEntity {
  folder() {
    // oxlint-disable-next-line no-restricted-globals
    return process.cwd();
  }
}
```

```expect
- src/module/domain/entities/invoice.entity.ts (archunit)
```

### type-error-suppressed

```ts src/module/application/use-cases/list-invoices.use-case.ts
export class ListInvoicesUseCase {
  execute(): number {
    // @ts-ignore
    return "none";
  }
}
```

```expect
- src/module/application/use-cases/list-invoices.use-case.ts (archunit)
```

### type-error-expected

```ts src/module/application/use-cases/list-invoices.use-case.ts
export class ListInvoicesUseCase {
  execute(): number {
    // @ts-expect-error
    return "none";
  }
}
```

```expect
- src/module/application/use-cases/list-invoices.use-case.ts (archunit)
```

### cast-through-unknown

```ts src/module/infrastructure/repository-implementations/invoice.repository-implementation.ts
export class InvoiceRepositoryImplementation {
  listInvoices(records: string[]) {
    return records as unknown as number[];
  }
}
```

```expect
- src/module/infrastructure/repository-implementations/invoice.repository-implementation.ts (archunit)
```

## S08 · shared-domain-owner

### cross-module-import

```ts src/invoicing/domain/value-objects/money.value-object.ts
export class Money {
  constructor(readonly currencyCode: string, readonly minorUnits: number) {}
  format() { return this.currencyCode + " " + (this.minorUnits / 100).toFixed(2); }
}
```

```ts src/invoicing/domain/entities/invoice.entity.ts
import { Money } from "../value-objects/money.value-object";
export class InvoiceEntity { constructor(readonly total: Money) {} }
```

```ts src/payroll/domain/entities/paycheck.entity.ts
import { Money } from "../../../invoicing/domain/value-objects/money.value-object";
export class PaycheckEntity { constructor(readonly grossPay: Money) {} }
```

```expect
yes
```

### reference

```ts src/sales/domain/entities/sale.ts
import { Unit } from "../../shared/domain/unit"; export class Sale { unit = new Unit(); }
```

```ts src/shared/domain/unit.ts
export class Unit { round(n: number) { return Math.round(n); } }
```

```ts src/catalog/domain/item.ts
import { Unit } from "../../shared/domain/unit"; export class Item { unit = new Unit(); }
```

```expect
no
```

## S29 · abbreviated-names

### abbreviated-names

```ts src/module/application/use-cases/send-invoice.use-case.ts
export class SendInvoiceUseCase {
  constructor(private readonly cfg: { retries: number }, private readonly msgs: string[]) {}

  execute(idx: number): string {
    const msg = this.msgs[idx] ?? "";

    return msg.repeat(this.cfg.retries);
  }
}
```

```expect
yes
```

### spelled-names

```ts src/module/application/use-cases/send-invoice.use-case.ts
export class SendInvoiceUseCase {
  constructor(private readonly settings: { retries: number }, private readonly messages: string[]) {}

  execute(position: number): string {
    const message = this.messages[position] ?? "";

    return message.repeat(this.settings.retries);
  }
}
```

```expect
no
```

## code-breathes

### return-glued

```ts src/module/application/use-cases/read.use-case.ts
export class ReadUseCase {
  execute(value: number) {
    const doubled = value * 2;
    return doubled;
  }
}
```

```expect
- src/module/application/use-cases/read.use-case.ts (archunit)
```

### multiline-glued

```ts src/module/domain/entities/item.entity.ts
export class ItemEntity {
  label = "item";
}
export const defaultItem = new ItemEntity();
```

```expect
- src/module/domain/entities/item.entity.ts (archunit)
```

### members-glued

```ts src/module/application/use-cases/read.use-case.ts
export class ReadUseCase {
  private readonly prefix = "item";
  private readonly suffix = "!";
  constructor(private readonly separator: string) {}
  execute(value: string): string {
    return `${this.prefix}${this.separator}${value}${this.suffix}`;
  }
}
```

```expect
- src/module/application/use-cases/read.use-case.ts (archunit)
```

### multiline-block-glued

```ts src/module/application/use-cases/read.use-case.ts
export class ReadUseCase {
  execute(values: number[]) {
    const first = values[0];
    if (first !== undefined) {
      values.push(first);
    }
  }
}
```

```expect
- src/module/application/use-cases/read.use-case.ts (archunit)
```
