# unit

## reference

```ts src/module/domain/value-objects/invoice.value-object.ts
import { validateSchema } from "../../../shared/domain/schemas/validation.schema";
import { InvoiceSchema, type InvoiceParams } from "../schemas/invoice.schema";

export class InvoiceValueObject {
  public readonly total!: number;

  constructor(props: InvoiceParams) {
    validateSchema(this, InvoiceSchema, props);
  }
}
```

```ts test/unit/module/domain/value-objects/invoice.value-object.test.ts
import { expect, test } from "vitest";
import { InvoiceValueObject } from "../../../../../src/module/domain/value-objects/invoice.value-object";
import { paidInvoice } from "../../invoices.fixture";
import { tenUnits } from "../../../shared/amounts.fixture";

test("an invoice retains its total", () => {
  const invoice = new InvoiceValueObject(paidInvoice);
  expect(invoice.total).toBe(tenUnits);
});
```

```ts test/unit/module/invoices.fixture.ts
import { InvoiceStatus, type InvoiceParams } from "../../../src/module/domain/schemas/invoice.schema";
import { tenUnits } from "../shared/amounts.fixture";

/** The invoice the unit tests of this module build their objects from. */
export const paidInvoice: InvoiceParams = { id: "1", total: tenUnits, status: InvoiceStatus.PAID };
```

```ts test/unit/shared/amounts.fixture.ts
/** An amount the unit tests of every module may use. */
export const tenUnits = 10;
```

## unit-test-targets-core-file

### test-without-target

```ts test/unit/module/domain/entities/ghost.entity.test.ts
export const run = () => 1;
```

```expect
- test/unit/module/domain/entities/ghost.entity.test.ts (archunit)
```

### test-outside-module-folder

```ts test/unit/invoice.test.ts
export const run = () => 1;
```

```expect
- test/unit/invoice.test.ts (archunit)
```

### test-of-infrastructure

```ts src/module/infrastructure/repository-implementations/invoice.repository-implementation.ts
export class InvoiceRepositoryImplementation {}
```

```ts test/unit/module/infrastructure/repository-implementations/invoice.repository-implementation.test.ts
export const run = () => 1;
```

```expect
- test/unit/module/infrastructure/repository-implementations/invoice.repository-implementation.test.ts (archunit)
```

### fixture-outside-module-folder

```ts test/unit/invoices.fixture.ts
export const paidInvoice = { id: "1", total: 10 };
```

```expect
- test/unit/invoices.fixture.ts (archunit)
```

## unit-imports-only-the-core

### test-imports-adapter

```ts src/module/infrastructure/adapters/invoice.adapter.ts
export class InvoiceAdapter {}
```

```ts test/unit/module/domain/entities/invoice.entity.test.ts
import { InvoiceAdapter } from "../../../../../src/module/infrastructure/adapters/invoice.adapter";
export const run = () => new InvoiceAdapter();
```

```expect
- test/unit/module/domain/entities/invoice.entity.test.ts (fallow)
```

### test-imports-repository-implementation

```ts src/module/infrastructure/repository-implementations/invoice.repository-implementation.ts
export class InvoiceRepositoryImplementation {}
```

```ts test/unit/module/domain/entities/invoice.entity.test.ts
import { InvoiceRepositoryImplementation } from "../../../../../src/module/infrastructure/repository-implementations/invoice.repository-implementation";
export const run = () => new InvoiceRepositoryImplementation();
```

```expect
- test/unit/module/domain/entities/invoice.entity.test.ts (fallow)
```
