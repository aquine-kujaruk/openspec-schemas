# adapters

## reference

```ts src/module/infrastructure/adapter-interfaces/cache.adapter-interface.ts
import { z } from "zod";

export const CacheResponseSchema = z.object({ count: z.number() });
export const CachePatchResponseSchema = CacheResponseSchema.partial();

export type CacheResponse = z.output<typeof CacheResponseSchema>;
export type CachePatchResponse = z.output<typeof CachePatchResponseSchema>;

export interface CacheAdapterInterface {
  read(raw: string): CacheResponse;
  readPatch(raw: string): CachePatchResponse;
}
```

```ts src/module/infrastructure/adapters/cache.adapter.ts
import {
  CacheResponseSchema,
  CachePatchResponseSchema,
  type CacheAdapterInterface,
} from "../adapter-interfaces/cache.adapter-interface";

const emptyPatch = "{}" as const;

export class CacheAdapter implements CacheAdapterInterface {
  read(raw: string) {
    return CacheResponseSchema.parse(JSON.parse(raw));
  }

  readPatch(raw: string = emptyPatch) {
    return CachePatchResponseSchema.parse(JSON.parse(raw));
  }
}
```

```ts src/module/infrastructure/adapter-interfaces/invoice.adapter-interface.ts
import type { z } from "zod";
import { InvoiceSchema } from "../../domain/schemas/invoice.schema";
export const InvoiceRecordResponseSchema = InvoiceSchema;
export type InvoiceRecordResponse = z.infer<typeof InvoiceRecordResponseSchema>;

export interface InvoiceAdapterInterface {
  listInvoices(): Promise<InvoiceRecordResponse[]>;
  findInvoice(invoiceId: string): Promise<InvoiceRecordResponse | null>;
  saveInvoice(invoice: InvoiceRecordResponse): Promise<void>;
}
```

```ts src/module/infrastructure/adapter-interfaces/client.adapter-interface.ts
import { z } from "zod";

export const ClientListResponseSchema = z.array(z.string());

export interface ClientAdapterInterface {
  listClients(segment: string): Promise<string[]>;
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

```ts src/module/infrastructure/adapters/http-client.adapter.ts
import { ClientsUnavailableException } from "../../domain/exceptions/invoice.exceptions";
import { HttpApiAdapter } from "../../../shared/infrastructure/adapters/http-api.adapter";
import { ClientListResponseSchema, type ClientAdapterInterface } from "../adapter-interfaces/client.adapter-interface";

export class HttpClientAdapter implements ClientAdapterInterface {
  constructor(private readonly api = new HttpApiAdapter("/api")) {}

  listClients(segment: string): Promise<string[]> {
    return this.api.get(
      `/clients/${segment}`,
      ClientListResponseSchema,
      (response) => new ClientsUnavailableException({ cause: response }),
    );
  }
}
```

## scaffolds

```ejs src/shared/infrastructure/adapters/http-api.adapter.ts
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

## infrastructure-vocabulary

### wrong-suffix

```ts src/module/infrastructure/adapters/http.ts
export class HttpAdapter {}
```

```expect
- src/module/infrastructure/adapters/http.ts (archunit)
```

## adapter-interface-paired

### adapter-interface-without-adapter

```ts src/module/infrastructure/adapter-interfaces/invoice.adapter-interface.ts
export interface InvoiceAdapterInterface {
  listInvoices(): Promise<string[]>;
}
```

```expect
- src/module/infrastructure/adapter-interfaces/invoice.adapter-interface.ts (archunit)
```

### adapter-interface-declares-port

```ts src/module/infrastructure/adapter-interfaces/released.adapter-interface.ts
export type ReleasedPort = () => Promise<string[]>;
```

```expect
- src/module/infrastructure/adapter-interfaces/released.adapter-interface.ts (archunit)
```

### adapter-interface-exports-class

```ts src/module/infrastructure/adapter-interfaces/invoice.adapter-interface.ts
export class InvoiceAdapterInterface {
  async listInvoices() {
    return [];
  }
}
```

```ts src/module/infrastructure/adapters/http-invoice.adapter.ts
import { InvoiceAdapterInterface } from "../adapter-interfaces/invoice.adapter-interface";
export class HttpInvoiceAdapter extends InvoiceAdapterInterface {}
```

```expect
- src/module/infrastructure/adapter-interfaces/invoice.adapter-interface.ts (archunit)
```

## adapter-wraps-external-system

### adapter-forwards-callback

```ts src/module/infrastructure/adapter-interfaces/released-invoice.adapter-interface.ts
export interface ReleasedInvoiceAdapterInterface {
  listReleased(): Promise<string[]>;
}
```

```ts src/module/infrastructure/adapters/released-invoice.adapter.ts
import type { ReleasedInvoiceAdapterInterface } from "../adapter-interfaces/released-invoice.adapter-interface";
export class ReleasedInvoiceAdapter implements ReleasedInvoiceAdapterInterface {
  constructor(private readonly released: () => Promise<string[]>) {}
  listReleased() {
    return this.released();
  }
}
```

```expect
- src/module/infrastructure/adapters/released-invoice.adapter.ts (archunit)
```

## adapter-implements-interface

### adapter-without-interface

```ts src/module/infrastructure/adapters/http-invoice.adapter.ts
export class HttpInvoiceAdapter {
  async listInvoices() {
    return [];
  }
}
```

```expect
- src/module/infrastructure/adapters/http-invoice.adapter.ts (archunit)
```

### implements-other-module-interface

```ts src/other/infrastructure/adapter-interfaces/invoice.adapter-interface.ts
export interface InvoiceAdapterInterface {
  listInvoices(): Promise<string[]>;
}
```

```ts src/module/infrastructure/adapters/http-invoice.adapter.ts
import type { InvoiceAdapterInterface } from "../../../other/infrastructure/adapter-interfaces/invoice.adapter-interface";
export class HttpInvoiceAdapter implements InvoiceAdapterInterface {
  async listInvoices() {
    return [];
  }
}
```

```expect
- src/module/infrastructure/adapters/http-invoice.adapter.ts (archunit)
```

## adapter-imports-no-domain-schema

### imports-domain-schema

```ts src/module/domain/schemas/invoice.schema.ts
import { z } from "zod";
export const InvoiceSchema = z.object({ id: z.string() });
```

```ts src/module/infrastructure/adapters/http-invoice.adapter.ts
import { InvoiceSchema } from "../../domain/schemas/invoice.schema";
export class HttpInvoiceAdapter {
  async listInvoices() {
    return InvoiceSchema.array().parse([]);
  }
}
```

```expect
- src/module/infrastructure/adapters/http-invoice.adapter.ts (archunit)
```

## infrastructure-names-the-role

### class-named-helper

```ts src/module/infrastructure/adapters/invoice-headers.adapter.ts
export class InvoiceHeadersHelper {
  headers() {
    return {};
  }
}
```

```expect
- src/module/infrastructure/adapters/invoice-headers.adapter.ts (archunit)
```

### file-named-util

```ts src/module/infrastructure/adapters/http-util.adapter.ts
export const join = (base: string, path: string) => `${base}${path}`;
```

```expect
- src/module/infrastructure/adapters/http-util.adapter.ts (archunit)
```

## infrastructure-throws-domain-exceptions

### throws-raw-error

```ts src/module/infrastructure/adapters/http-invoice.adapter.ts
export class HttpInvoiceAdapter {
  async listInvoices() {
    const response = await fetch("/invoices");
    if (!response.ok) throw new Error("invoices failed");
    return response.json();
  }
}
```

```expect
- src/module/infrastructure/adapters/http-invoice.adapter.ts (archunit)
```

### throws-own-exception-class

```ts src/module/infrastructure/adapters/http-invoice.adapter.ts
class HttpException extends Error {}
export class HttpInvoiceAdapter {
  async listInvoices() {
    const response = await fetch("/invoices");
    if (!response.ok) throw new HttpException("invoices failed", { cause: response });
    return response.json();
  }
}
```

```expect
- src/module/infrastructure/adapters/http-invoice.adapter.ts (archunit)
```

### throws-without-cause

```ts src/module/domain/exceptions/invoice.exceptions.ts
export class InvoicesUnavailableException extends Error {}
```

```ts src/module/infrastructure/adapters/http-invoice.adapter.ts
import { InvoicesUnavailableException } from "../../domain/exceptions/invoice.exceptions";
export class HttpInvoiceAdapter {
  async listInvoices() {
    const response = await fetch("/invoices");
    if (!response.ok) throw new InvoicesUnavailableException(response.statusText);
    return response.json();
  }
}
```

```expect
- src/module/infrastructure/adapters/http-invoice.adapter.ts (archunit)
```

### throws-shared-exception

```ts src/module/infrastructure/adapters/http-invoice.adapter.ts
import { DomainException } from "../../../shared/domain/exceptions/domain.exceptions";
export class HttpInvoiceAdapter {
  async listInvoices() {
    throw new DomainException("invoices failed", { cause: "offline" });
  }
}
```

```expect
- src/module/infrastructure/adapters/http-invoice.adapter.ts (archunit)
```

## infrastructure-imports-only-core

### imports-entry

```ts src/main.ts
export const invoicesKey = () => ["invoices"] as const;
```

```ts src/module/infrastructure/adapters/http.adapter.ts
import { invoicesKey } from "../../../main";
export class HttpAdapter {
  key = invoicesKey();
}
```

```expect
- src/module/infrastructure/adapters/http.adapter.ts (fallow)
```

### imports-fixture

```ts test/integration/module/invoices.fixture.ts
export const seed = "[]";
```

```ts src/module/infrastructure/adapters/cache.adapter.ts
import { seed } from "../../../../test/integration/module/invoices.fixture";
import { CacheResponseSchema, CachePatchResponseSchema, type CacheAdapterInterface } from "../adapter-interfaces/cache.adapter-interface";

export class CacheAdapter implements CacheAdapterInterface {
  read(raw: string = seed) {
    return CacheResponseSchema.parse(JSON.parse(raw));
  }

  readPatch(raw: string) {
    return CachePatchResponseSchema.parse(JSON.parse(raw));
  }
}
```

```expect
- src/module/infrastructure/adapters/cache.adapter.ts (fallow)
```

## in-memory-adapter-lives-in-tests

### in-memory-file-in-source

```ts src/module/infrastructure/adapters/in-memory-cache.adapter.ts
import type { CacheAdapterInterface } from "../adapter-interfaces/cache.adapter-interface";

export class StoredCacheAdapter implements CacheAdapterInterface {
  read() {
    return { count: 1 };
  }

  readPatch() {
    return {};
  }
}
```

```expect
- src/module/infrastructure/adapters/in-memory-cache.adapter.ts (archunit)
```

### in-memory-class-in-source

```ts src/module/infrastructure/adapters/stored-cache.adapter.ts
import type { CacheAdapterInterface } from "../adapter-interfaces/cache.adapter-interface";

export class InMemoryCacheAdapter implements CacheAdapterInterface {
  read() {
    return { count: 1 };
  }

  readPatch() {
    return {};
  }
}
```

```expect
- src/module/infrastructure/adapters/stored-cache.adapter.ts (archunit)
```

## no-framework-import

### imports-framework-package

```ts src/module/infrastructure/adapters/session.adapter.ts
import express from "express";
export const session = express();
```

```expect
- src/module/infrastructure/adapters/session.adapter.ts (oxlint)
```

## adapter-is-a-class

### adapter-as-function

```ts src/module/infrastructure/adapters/clock.adapter.ts
export function clockAdapter(): number {
  return Date.now();
}
```

```expect
- src/module/infrastructure/adapters/clock.adapter.ts (archunit)
```

## adapter-casts-nothing

### adapter-casts-json

```ts src/module/infrastructure/adapters/cache.adapter.ts
export class CacheAdapter {
  read(raw: string) {
    return JSON.parse(raw) as { count: number };
  }
}
```

```expect
- src/module/infrastructure/adapters/cache.adapter.ts (archunit)
```

### adapter-casts-partial

```ts src/module/infrastructure/adapters/cache.adapter.ts
export class CacheAdapter {
  readPatch(raw: string) {
    return JSON.parse(raw) as Partial<{ count: number }>;
  }
}
```

```expect
- src/module/infrastructure/adapters/cache.adapter.ts (archunit)
```

## adapter-file-reads-top-down

### function-after-class

```ts src/module/infrastructure/adapters/cache.adapter.ts
export class CacheAdapter {
  read() {
    return empty();
  }
}
function empty() {
  return {};
}
```

```expect
- src/module/infrastructure/adapters/cache.adapter.ts (archunit)
```

### constant-after-class

```ts src/module/infrastructure/adapters/cache.adapter.ts
export class CacheAdapter {
  read() {
    return empty;
  }
}
const empty = {};
```

```expect
- src/module/infrastructure/adapters/cache.adapter.ts (archunit)
```
