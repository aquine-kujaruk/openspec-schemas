# integration

## reference

```ts test/integration/module/invoice-repository.test.ts
import { InvoiceRepositoryImplementation } from "../../../src/module/infrastructure/repository-implementations/invoice.repository-implementation";
import { InMemoryInvoiceAdapter } from "./adapters/in-memory-invoice.adapter";
import { paidInvoice } from "./invoices.fixture";
import { firstId } from "../shared/ids.fixture";

export const run = async () => {
  const invoices = new InvoiceRepositoryImplementation(new InMemoryInvoiceAdapter());
  await invoices.saveInvoice(paidInvoice);

  return { listed: await invoices.listInvoices(), found: await invoices.findInvoice(firstId) };
};
```

```ts test/integration/module/adapters/in-memory-invoice.adapter.ts
import { InvoiceUnavailableException } from "../../../../src/module/domain/exceptions/invoice.exceptions";
import { InvoiceRecordResponseSchema, type InvoiceAdapterInterface, type InvoiceRecordResponse } from "../../../../src/module/infrastructure/adapter-interfaces/invoice.adapter-interface";

const SEED: InvoiceRecordResponse[] = InvoiceRecordResponseSchema.array().parse([
  { id: "1", total: 10, status: "paid" },
  { id: "2", total: 25, status: "pending" },
]);

/** The double of this module's adapter: its integration tests run over it, and so does the product in mode `e2e`. */
export class InMemoryInvoiceAdapter implements InvoiceAdapterInterface {
  private readonly rows = SEED.map((row) => ({ ...row }));

  constructor(private readonly failing: ReadonlySet<string> = new Set()) {}

  async listInvoices(): Promise<InvoiceRecordResponse[]> {
    this.failIfListed("listInvoices");

    return [...this.rows];
  }

  async findInvoice(invoiceId: string): Promise<InvoiceRecordResponse | null> {
    this.failIfListed("findInvoice");

    return this.rows.find((row) => row.id === invoiceId) ?? null;
  }

  async saveInvoice(invoice: InvoiceRecordResponse): Promise<void> {
    this.failIfListed("saveInvoice");
    const index = this.rows.findIndex((row) => row.id === invoice.id);

    if (index < 0) this.rows.push({ ...invoice });
    else this.rows[index] = { ...invoice };
  }

  private failIfListed(operation: string): void {
    if (this.failing.has(operation))
      throw new InvoiceUnavailableException({ cause: new Error(`${operation} is switched to fail`) });
  }
}
```

```ts test/integration/module/invoices.fixture.ts
import type { InvoiceRecordResponse } from "../../../src/module/infrastructure/adapter-interfaces/invoice.adapter-interface";
import { InvoiceStatus } from "../../../src/module/domain/schemas/invoice.schema";
import { firstId } from "../shared/ids.fixture";

/** A record the integration tests of this module seed their adapter with. */
export const paidInvoice: InvoiceRecordResponse = { id: firstId, total: 10, status: InvoiceStatus.PAID };
```

```ts test/integration/shared/ids.fixture.ts
/** An id the integration tests of every module may seed with. */
export const firstId = "1";
```

```ts src/module/infrastructure/adapters/http-invoice.adapter.ts
import { InvoiceUnavailableException } from "../../domain/exceptions/invoice.exceptions";
import { HttpApiAdapter } from "../../../shared/infrastructure/adapters/http-api.adapter";
import { InvoiceRecordResponseSchema, type InvoiceAdapterInterface, type InvoiceRecordResponse } from "../adapter-interfaces/invoice.adapter-interface";
const unavailable = (response: Response) => new InvoiceUnavailableException({ cause: response });

export class HttpInvoiceAdapter implements InvoiceAdapterInterface {
  constructor(private readonly api = new HttpApiAdapter("/api")) {}

  listInvoices(): Promise<InvoiceRecordResponse[]> {
    return this.api.get("/invoices", InvoiceRecordResponseSchema.array(), unavailable);
  }

  findInvoice(invoiceId: string): Promise<InvoiceRecordResponse | null> {
    return this.api.find(`/invoices/${invoiceId}`, InvoiceRecordResponseSchema, unavailable);
  }

  saveInvoice(invoice: InvoiceRecordResponse): Promise<void> {
    return this.api.put(`/invoices/${invoice.id}`, invoice, unavailable);
  }
}
```

```ts src/shared/infrastructure/adapters/http-api.adapter.ts
import type { z } from "zod";
import type { DomainException } from "../../domain/exceptions/domain.exceptions";

export class HttpApiAdapter {
  constructor(private readonly baseUrl: string) {}

  async get<Schema extends z.ZodType>(
    path: string,
    schema: Schema,
    fail: (response: Response) => DomainException,
  ): Promise<z.output<Schema>> {
    const response = await fetch(`${this.baseUrl}${path}`);
    if (!response.ok) throw fail(response);

    return schema.parse(await response.json());
  }

  async find<Schema extends z.ZodType>(
    path: string,
    schema: Schema,
    fail: (response: Response) => DomainException,
  ): Promise<z.output<Schema> | null> {
    const response = await fetch(`${this.baseUrl}${path}`);
    if (response.status === 404) return null;
    if (!response.ok) throw fail(response);

    return schema.parse(await response.json());
  }

  async put(
    path: string,
    body: unknown,
    fail: (response: Response) => DomainException,
  ): Promise<void> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!response.ok) throw fail(response);
  }
}
```

```ts test/integration/module/http-invoice-adapter.test.ts
import { HttpApiAdapter } from "../../../src/shared/infrastructure/adapters/http-api.adapter";
import { HttpInvoiceAdapter } from "../../../src/module/infrastructure/adapters/http-invoice.adapter";
import { InvoiceUnavailableException } from "../../../src/module/domain/exceptions/invoice.exceptions";
import { InvoiceStatus } from "../../../src/module/domain/schemas/invoice.schema";

/** The contract of the adapter against the real API, served locally at `apiUrl`, which the test seeds through the API's own routes. */
export const run = async (apiUrl: string) => {
  const invoices = new HttpInvoiceAdapter(new HttpApiAdapter(apiUrl));
  await invoices.saveInvoice({ id: "1", total: 10, status: InvoiceStatus.PAID });

  const listed = await invoices.listInvoices();
  const found = await invoices.findInvoice("1");
  const missing = await invoices.findInvoice("0");
  const down = new HttpInvoiceAdapter(new HttpApiAdapter(`${apiUrl}/down`));
  const unavailable = await down.listInvoices().catch((error: unknown) => error instanceof InvoiceUnavailableException);

  return { listed, found, missing, unavailable };
};
```

## integration-test-targets-repository-implementation

### test-without-implementation

```ts test/integration/module/ghost-repository.test.ts
export const run = () => 1;
```

```expect
- test/integration/module/ghost-repository.test.ts (archunit)
```

### test-outside-module-folder

```ts test/integration/invoice-repository.test.ts
export const run = () => 1;
```

```expect
- test/integration/invoice-repository.test.ts (archunit)
```

### test-without-repository-suffix

```ts test/integration/module/invoice.test.ts
export const run = () => 1;
```

```expect
- test/integration/module/invoice.test.ts (archunit)
```

### fixture-outside-module-folder

```ts test/integration/invoices.fixture.ts
export const paidInvoice = { id: "1", total: 10 };
```

```expect
- test/integration/invoices.fixture.ts (archunit)
```

## integration-adapter-is-an-adapter

### double-without-in-memory-name

```ts test/integration/module/adapters/client.adapter.ts
import type { ClientAdapterInterface } from "../../../../src/module/infrastructure/adapter-interfaces/client.adapter-interface";

export class InMemoryClientAdapter implements ClientAdapterInterface {
  async listClients() {
    return ["1"];
  }
}
```

```expect
- test/integration/module/adapters/client.adapter.ts (archunit)
```

### double-of-another-name

```ts test/integration/module/adapters/in-memory-client.adapter.ts
import type { ClientAdapterInterface } from "../../../../src/module/infrastructure/adapter-interfaces/client.adapter-interface";

export class InMemoryCustomerAdapter implements ClientAdapterInterface {
  async listClients() {
    return ["1"];
  }
}
```

```expect
- test/integration/module/adapters/in-memory-client.adapter.ts (archunit)
```

### double-without-interface

```ts test/integration/module/adapters/in-memory-client.adapter.ts
export class InMemoryClientAdapter {
  async listClients() {
    return ["1"];
  }
}
```

```expect
- test/integration/module/adapters/in-memory-client.adapter.ts (archunit)
```

### double-of-another-modules-interface

```ts src/shared/infrastructure/adapter-interfaces/client.adapter-interface.ts
export interface ClientAdapterInterface {
  listClients(segment: string): Promise<string[]>;
}
```

```ts test/integration/module/adapters/in-memory-client.adapter.ts
import type { ClientAdapterInterface } from "../../../../src/shared/infrastructure/adapter-interfaces/client.adapter-interface";

export class InMemoryClientAdapter implements ClientAdapterInterface {
  async listClients() {
    return ["1"];
  }
}
```

```expect
- test/integration/module/adapters/in-memory-client.adapter.ts (archunit)
```

## contract-test-targets-adapter

### contract-test-without-adapter

```ts test/integration/module/ghost-adapter.test.ts
export const run = () => 1;
```

```expect
- test/integration/module/ghost-adapter.test.ts (archunit)
```

### contract-test-outside-module-folder

```ts test/integration/http-invoice-adapter.test.ts
export const run = () => 1;
```

```expect
- test/integration/http-invoice-adapter.test.ts (archunit)
```
