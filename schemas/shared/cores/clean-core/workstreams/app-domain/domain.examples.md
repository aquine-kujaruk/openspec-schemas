# domain

## reference

```ts src/shared/domain/exceptions/domain.exceptions.ts
export class DomainException extends Error {
  constructor(message: string, options: { cause?: unknown } = {}) {
    super(message, { cause: options.cause });
    this.name = new.target.name;
  }
}
```

```ts src/shared/domain/exceptions/validation.exceptions.ts
import { DomainException } from "./domain.exceptions";

export class ValidationException extends DomainException {
  constructor(
    public readonly source: string,
    cause: unknown,
  ) {
    super(`${source} rejected its props`, { cause });
  }
}
```

```ts src/shared/domain/schemas/validation.schema.ts
import type { z } from "zod";
import { ValidationException } from "../exceptions/validation.exceptions";

export const validateSchema = <Schema extends z.ZodType>(
  target: object,
  schema: Schema,
  props: unknown,
): z.output<Schema> => {
  const result = schema.safeParse(props);
  if (!result.success) throw new ValidationException(target.constructor.name, result.error);
  Object.assign(target, result.data);

  return result.data;
};
```

```ts src/module/domain/schemas/invoice.schema.ts
import { z } from "zod";

export enum InvoiceStatus {
  PAID = "paid",
  PENDING = "pending",
}

export const InvoiceSchema = z.object({
  id: z.string().min(1),
  total: z.number().int(),
  status: z.enum(InvoiceStatus),
});

export type InvoiceParams = z.infer<typeof InvoiceSchema>;
```

```ts src/module/domain/schemas/invoice-book.schema.ts
import { z } from "zod";
import { InvoiceSchema } from "./invoice.schema";

export const InvoiceBookSchema = z.object({
  year: z.number().int(),
  invoices: z.array(InvoiceSchema),
});

export type InvoiceBookParams = z.infer<typeof InvoiceBookSchema>;
```

```ts src/module/domain/entities/invoice.entity.ts
import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { InvoiceAlreadyPaidException } from "../exceptions/invoice.exceptions";
import { InvoiceSchema, InvoiceStatus, type InvoiceParams } from "../schemas/invoice.schema.ts";

export class InvoiceEntity {
  public readonly id!: string;
  public readonly total!: number;
  public readonly status!: InvoiceStatus;

  constructor(props: InvoiceParams) {
    validateSchema(this, InvoiceSchema, props);
  }

  get isPaid() {
    return this.status === InvoiceStatus.PAID;
  }

  pay() {
    if (this.isPaid) throw new InvoiceAlreadyPaidException(this.id);

    return new InvoiceEntity({ id: this.id, total: this.total, status: InvoiceStatus.PAID });
  }
}
```

```ts src/module/domain/aggregates/invoice-book.aggregate.ts
import { validateSchema } from "../../../shared/domain/schemas/validation.schema";
import { InvoiceEntity } from "../entities/invoice.entity.ts";
import { InvoiceBookSchema, type InvoiceBookParams } from "../schemas/invoice-book.schema.ts";

export class InvoiceBookAggregate {
  public readonly year!: number;
  public readonly invoices: InvoiceEntity[];

  constructor(props: InvoiceBookParams) {
    const valid = validateSchema(this, InvoiceBookSchema, props);
    this.invoices = valid.invoices.map((invoice) => new InvoiceEntity(invoice));
  }

  get unpaid() {
    return this.invoices.filter((invoice) => !invoice.isPaid);
  }
}
```

```ts src/module/domain/exceptions/invoice.exceptions.ts
import { DomainException } from "../../../shared/domain/exceptions/domain.exceptions.ts";
export class ModuleException extends DomainException {}

export class InvoiceNotFoundException extends ModuleException {
  constructor(
    public readonly invoiceId: string,
    options: { cause?: unknown } = {},
  ) {
    super(`Invoice ${invoiceId} does not exist`, options);
  }
}

export class InvoiceAlreadyPaidException extends ModuleException {
  constructor(
    public readonly invoiceId: string,
    options: { cause?: unknown } = {},
  ) {
    super(`Invoice ${invoiceId} is already paid`, options);
  }
}

export class InvoiceUnavailableException extends ModuleException {
  constructor(options: { cause?: unknown } = {}) {
    super("Invoices are unavailable", options);
  }
}

export class ClientsUnavailableException extends ModuleException {
  constructor(options: { cause?: unknown } = {}) {
    super("Clients are unavailable", options);
  }
}
```

```ts src/module/domain/services/late-payment.service.ts
import type { InvoiceEntity } from "../entities/invoice.entity";

export class LatePaymentService {
  lateOn(invoices: InvoiceEntity[], graceDays: number) {
    return invoices.filter((invoice) => !invoice.isPaid && graceDays > 30);
  }
}
```

## scaffolds

```ejs src/shared/domain/exceptions/domain.exceptions.ts
export class DomainException extends Error {
  constructor(message: string, options: { cause?: unknown } = {}) {
    super(message, { cause: options.cause });
    this.name = new.target.name;
  }
}
```

```ejs src/shared/domain/exceptions/validation.exceptions.ts
import { DomainException } from "./domain.exceptions";

export class ValidationException extends DomainException {
  constructor(
    public readonly source: string,
    cause: unknown,
  ) {
    super(`${source} rejected its props`, { cause });
  }
}
```

```ejs src/shared/domain/schemas/validation.schema.ts
import type { z } from "zod";
import { ValidationException } from "../exceptions/validation.exceptions";

export const validateSchema = <Schema extends z.ZodType>(
  target: object,
  schema: Schema,
  props: unknown,
): z.output<Schema> => {
  const result = schema.safeParse(props);
  if (!result.success) throw new ValidationException(target.constructor.name, result.error);
  Object.assign(target, result.data);

  return result.data;
};
```

```ejs src/<module>/domain/schemas/<name>.schema.ts
import { z } from "zod";
export const <%= Name %>Schema = z.object({});
export type <%= Name %>Params = z.infer<typeof <%= Name %>Schema>;
```

```ejs src/<module>/domain/entities/<name>.entity.ts
import { validateSchema } from "../../../shared/domain/schemas/validation.schema";
import { <%= Name %>Schema, type <%= Name %>Params } from "../schemas/<%= name %>.schema";

export class <%= Name %>Entity {
  constructor(props: <%= Name %>Params) {
    validateSchema(this, <%= Name %>Schema, props);
  }
}
```

```ejs src/<module>/domain/value-objects/<name>.value-object.ts
import { validateSchema } from "../../../shared/domain/schemas/validation.schema";
import { <%= Name %>Schema, type <%= Name %>Params } from "../schemas/<%= name %>.schema";

export class <%= Name %>ValueObject {
  constructor(props: <%= Name %>Params) {
    validateSchema(this, <%= Name %>Schema, props);
  }
}
```

```ejs src/<module>/domain/exceptions/<name>.exceptions.ts
import { DomainException } from "../../../shared/domain/exceptions/domain.exceptions";
export class <%= Name %>Exception extends DomainException {}
```

## domain-vocabulary

### folder-outside-vocabulary

```ts src/module/domain/helpers/format.ts
export const format = (s: string) => s.trim();
```

```expect
- src/module/domain/helpers/format.ts (archunit)
```

### wrong-suffix

```ts src/module/domain/entities/invoice.ts
export class InvoiceEntity {}
```

```expect
- src/module/domain/entities/invoice.ts (archunit)
```

### rules-folder

```ts src/module/domain/rules/dead-statuses.ts
export const DEAD_STATUSES = ["cancelled", "expired"];
```

```expect
- src/module/domain/rules/dead-statuses.ts (archunit)
```

## entity-validates-with-schema

### no-schema

```ts src/module/domain/entities/invoice.entity.ts
export class InvoiceEntity {
  constructor(public id: string) {}
}
```

```expect
- src/module/domain/entities/invoice.entity.ts (archunit)
```

### parses-directly

```ts src/module/domain/entities/invoice.entity.ts
import { InvoiceSchema, type InvoiceParams } from "../schemas/invoice.schema";
export class InvoiceEntity {
  constructor(private props: InvoiceParams) {
    this.props = InvoiceSchema.parse(props);
  }
}
```

```ts src/module/domain/schemas/invoice.schema.ts
import { z } from "zod";
export const InvoiceSchema = z.object({ id: z.string() });
export type InvoiceParams = z.infer<typeof InvoiceSchema>;
```

```expect
- src/module/domain/entities/invoice.entity.ts (archunit)
```

### validates-elsewhere

```ts src/module/domain/entities/invoice.entity.ts
import { validateSchema } from "../../../shared/domain/schemas/validation.schema";
import { InvoiceSchema, type InvoiceParams } from "../schemas/invoice.schema";
export class InvoiceEntity {
  public readonly id!: string;
  private constructor() {}
  static from(props: InvoiceParams) {
    const invoice = new InvoiceEntity();
    validateSchema(invoice, InvoiceSchema, props);
    return invoice;
  }
}
```

```ts src/module/domain/schemas/invoice.schema.ts
import { z } from "zod";
export const InvoiceSchema = z.object({ id: z.string() });
export type InvoiceParams = z.infer<typeof InvoiceSchema>;
```

```ts src/shared/domain/schemas/validation.schema.ts
export const validateSchema = (target: object, schema: { parse(p: unknown): object }, props: unknown) =>
  Object.assign(target, schema.parse(props));
```

```expect
- src/module/domain/entities/invoice.entity.ts (archunit)
```

## aggregate-composes-domain-objects

### composes-nothing

```ts src/module/domain/aggregates/invoice-book.aggregate.ts
import { validateSchema } from "../../../shared/domain/schemas/validation.schema";
import { InvoiceBookSchema, type InvoiceBookParams } from "../schemas/invoice-book.schema";
export class InvoiceBookAggregate {
  public readonly year!: number;
  public readonly count!: number;
  constructor(props: InvoiceBookParams) {
    validateSchema(this, InvoiceBookSchema, props);
  }
}
```

```ts src/module/domain/schemas/invoice-book.schema.ts
import { z } from "zod";
export const InvoiceBookSchema = z.object({ year: z.number(), count: z.number() });
export type InvoiceBookParams = z.infer<typeof InvoiceBookSchema>;
```

```ts src/shared/domain/schemas/validation.schema.ts
export const validateSchema = (target: object, schema: { parse(p: unknown): object }, props: unknown) =>
  Object.assign(target, schema.parse(props));
```

```expect
- src/module/domain/aggregates/invoice-book.aggregate.ts (archunit)
```

### imports-but-holds-none

```ts src/module/domain/aggregates/invoice-book.aggregate.ts
import { validateSchema } from "../../../shared/domain/schemas/validation.schema";
import { InvoiceEntity } from "../entities/invoice.entity";
import { InvoiceBookSchema, type InvoiceBookParams } from "../schemas/invoice-book.schema";
export class InvoiceBookAggregate {
  public readonly year!: number;
  constructor(props: InvoiceBookParams) {
    validateSchema(this, InvoiceBookSchema, props);
  }
  first() {
    return new InvoiceEntity({ id: "1" });
  }
}
```

```ts src/module/domain/entities/invoice.entity.ts
export class InvoiceEntity {
  constructor(public readonly props: { id: string }) {}
}
```

```ts src/module/domain/schemas/invoice-book.schema.ts
import { z } from "zod";
export const InvoiceBookSchema = z.object({ year: z.number() });
export type InvoiceBookParams = z.infer<typeof InvoiceBookSchema>;
```

```ts src/shared/domain/schemas/validation.schema.ts
export const validateSchema = (target: object, schema: { parse(p: unknown): object }, props: unknown) =>
  Object.assign(target, schema.parse(props));
```

```expect
- src/module/domain/aggregates/invoice-book.aggregate.ts (archunit)
```

## exception-extends-domain-exception

### extends-error

```ts src/module/domain/exceptions/invoice.exceptions.ts
export class InvoiceNotFoundException extends Error {}
```

```expect
- src/module/domain/exceptions/invoice.exceptions.ts (archunit)
```

### extends-nothing

```ts src/module/domain/exceptions/invoice.exceptions.ts
export class InvoiceNotFoundException {
  constructor(public readonly invoiceId: string) {}
}
```

```expect
- src/module/domain/exceptions/invoice.exceptions.ts (archunit)
```

### redeclares-base

```ts src/module/domain/exceptions/invoice.exceptions.ts
export class DomainException extends Error {}
export class InvoiceNotFoundException extends DomainException {}
```

```expect
- src/module/domain/exceptions/invoice.exceptions.ts (archunit)
```

### two-module-bases

```ts src/module/domain/exceptions/invoice.exceptions.ts
import { DomainException } from "../../../shared/domain/exceptions/domain.exceptions";
export class InvoiceException extends DomainException {}
```

```ts src/module/domain/exceptions/client.exceptions.ts
import { DomainException } from "../../../shared/domain/exceptions/domain.exceptions";
export class ClientException extends DomainException {}
```

```expect
- src/module/domain/exceptions/client.exceptions.ts (archunit)
- src/module/domain/exceptions/invoice.exceptions.ts (archunit)
```

## closed-set-lives-in-schema

### enum-in-entity

```ts src/module/domain/entities/invoice.entity.ts
export enum InvoiceStatus {
  PAID = "paid",
  PENDING = "pending",
}
export class InvoiceEntity {
  constructor(public readonly status: InvoiceStatus) {}
}
```

```expect
- src/module/domain/entities/invoice.entity.ts (archunit)
```

### enum-in-use-case

```ts src/module/application/use-cases/list-invoices.use-case.ts
export enum InvoiceFilter {
  ALL = "all",
  UNPAID = "unpaid",
}
export class ListInvoicesUseCase {
  execute(filter: InvoiceFilter) {
    return [filter];
  }
}
```

```expect
- src/module/application/use-cases/list-invoices.use-case.ts (archunit)
```

### enum-in-repository

```ts src/module/infrastructure/repository-implementations/invoice.repository-implementation.ts
export enum InvoiceSource {
  BILLING = "billing",
  LEGACY = "legacy",
}
export class InvoiceRepositoryImplementation {
  source = InvoiceSource.BILLING;
}
```

```expect
- src/module/infrastructure/repository-implementations/invoice.repository-implementation.ts (archunit)
```

## no-magic-closed-set-strings

### compares-status-literal

```ts src/module/domain/entities/invoice.entity.ts
export class InvoiceEntity {
  constructor(public readonly status: string) {}
  get isPaid() {
    return this.status === "paid";
  }
}
```

```expect
- src/module/domain/entities/invoice.entity.ts (archunit)
```

### switches-on-type-literal

```ts src/module/application/use-cases/describe-invoice.use-case.ts
export class DescribeInvoiceUseCase {
  execute(invoice: { type: string }) {
    switch (invoice.type) {
      case "proforma":
        return "draft";
      default:
        return "final";
    }
  }
}
```

```expect
- src/module/application/use-cases/describe-invoice.use-case.ts (archunit)
```

## domain-service-named-by-policy

### named-helper

```ts src/module/domain/services/invoice-helper.service.ts
export class InvoiceHelperService {
  total(amounts: number[]) {
    return amounts.reduce((a, b) => a + b, 0);
  }
}
```

```expect
- src/module/domain/services/invoice-helper.service.ts (archunit)
```

### exports-no-class

```ts src/module/domain/services/late-payment.service.ts
export const isLate = (graceDays: number) => graceDays > 30;
```

```expect
- src/module/domain/services/late-payment.service.ts (archunit)
```

## domain-imports-only-domain

### imports-infrastructure

```ts src/module/domain/entities/invoice.entity.ts
import { InvoiceRepositoryImplementation } from "../../infrastructure/repository-implementations/invoice.repository-implementation";
export class InvoiceEntity {
  repository = new InvoiceRepositoryImplementation();
}
```

```ts src/module/infrastructure/repository-implementations/invoice.repository-implementation.ts
export class InvoiceRepositoryImplementation {}
```

```expect
- src/module/domain/entities/invoice.entity.ts (fallow)
```

## no-framework-import

### imports-framework-package

```ts src/module/domain/entities/invoice.entity.ts
import express from "express";
export class InvoiceEntity {
  server = express;
}
```

```expect
- src/module/domain/entities/invoice.entity.ts (oxlint)
```

## no-environment

### calls-environment

```ts src/module/domain/entities/invoice.entity.ts
export class InvoiceEntity {
  folder() {
    return process.cwd();
  }
}
```

```expect
- src/module/domain/entities/invoice.entity.ts (fallow, oxlint)
```

## S06 · money-calculation

### literal-currency

```ts src/catalog/domain/entities/bill.ts
class Bill { total(a: Money, b: Money) { return { amount: a.amount + b.amount, currency: "USD" }; } }
```

```expect
yes
```

### reference

```ts src/catalog/domain/entities/bill.ts
class Bill { total(a: Money, b: Money) { return a.add(b); } }
```

```expect
no
```

## S09 · business-names

### provider-name

```ts src/catalog/domain/exceptions/charge.ts
export class StripeApiException extends Error {}
```

```expect
yes
```

### reference

```ts src/catalog/domain/exceptions/charge.ts
export class ChargeDeclinedException extends Error {}
```

```expect
no
```

## S11 · aggregate-invariant

### aggregate-of-one

```ts src/catalog/domain/aggregates/manifest.ts
import { ShelfEntity } from "../entities/shelf.entity";
class ShelfManagerAggregate { constructor(readonly shelf: ShelfEntity) {} }
```

```expect
yes
```

### reference

```ts src/scheduling/domain/aggregates/itinerary.aggregate.ts
export class ItineraryAggregate {
  constructor(private readonly legs: FlightLegEntity[], private readonly transfers: TransferEntity[]) {
    for (const transfer of transfers) {
      const arrival = legs.find(leg => leg.id === transfer.arrivingLegId);
      const departure = legs.find(leg => leg.id === transfer.departingLegId);
      if (!arrival || !departure || !arrival.destination.equals(departure.origin))
        throw new DisconnectedItineraryException();
    }
  }
}
```

```ts src/scheduling/domain/entities/flight-leg.entity.ts
export class FlightLegEntity {
  constructor(readonly id: string, readonly origin: AirportValueObject, readonly destination: AirportValueObject) {}
}
```

```ts src/scheduling/domain/entities/transfer.entity.ts
export class TransferEntity {
  constructor(readonly arrivingLegId: string, readonly departingLegId: string) {}
}
```

```expect
no
```

## S12 · closest-owner

### misplaced-method

```ts src/catalog/domain/services/slot.ts
class SlotService { isFull(slot: SlotEntity) { return slot.bookings.length >= slot.limit; } }
```

```ts src/catalog/domain/entities/slot.ts
class SlotEntity { constructor(readonly bookings: Booking[], readonly limit: number) {} }
```

```expect
yes
```

### reference

```ts src/catalog/domain/entities/slot.entity.ts
export class SlotEntity {
  constructor(private readonly bookings: Booking[], private readonly limit: number) {}
  isFull() { return this.bookings.length >= this.limit; }
}
```

```expect
no
```

## S16 · separate-parsing-paths

### constructor-mode

```ts src/catalog/domain/entities/item.ts
class ItemEntity { constructor(raw: unknown, forRead: boolean) { Object.assign(this, (forRead ? ReadSchema : WriteSchema).parse(raw)); } }
```

```expect
yes
```

### reference

```ts src/catalog/domain/entities/item.ts
class ItemEntity { constructor(props: ItemProps) { Object.assign(this, ItemSchema.parse(props)); } }
```

```expect
no
```

## S17 · value-object-behaviour

### wrapper-id

```ts src/catalog/domain/value-objects/value.ts
export class WorkCenterId { constructor(readonly value: string) {} }
```

```expect
yes
```

### reference

```ts src/catalog/domain/value-objects/value.ts
export class Money { constructor(readonly amount: number, readonly currency: Currency) {} add(other: Money) { if (!this.currency.equals(other.currency)) throw new CurrencyMismatch(); return new Money(this.amount + other.amount, this.currency); } format() { return this.currency.format(this.amount); } }
```

```expect
no
```

## S20 · local-comments

### restated-method

```ts src/catalog/domain/entities/total.ts
class Total { add(n: number) {
  // Add n to the running total.
  this.sum += n;
} }
```

```expect
yes
```

### reference

```ts src/catalog/domain/entities/total.ts
class Total { add(n: number) { this.sum += n; } }
```

```expect
no
```

### external-constraint

```ts src/catalog/domain/entities/calendar.ts
export function next(date: Date): Date {
  const nextDay = new Date(date);
  // The external calendar publishes its daily cutoff at 04:00 UTC during maintenance.
  nextDay.setUTCHours(4, 0, 0, 0);

  return nextDay;
}
```

```expect
no
```

## S24 · code-blocks

### prepare-and-execute

```ts src/catalog/application/use-cases/refresh.use-case.ts
export function refresh(path: string) {
  const command = createCommand("refresh", path);
  const result = executeCommand(command);
  publishResult(result);
}
```

```expect
yes
```

### reference

```ts src/catalog/application/use-cases/refresh.use-case.ts
export function credentials(rawUser: string, rawToken: string) {
  const user = rawUser.trim();
  const token = rawToken.trim();

  return { user, token };
}
```

```expect
no
```

## domain-helpers-are-private

### helper-function-in-aggregate

```ts src/module/domain/aggregates/invoice-book.aggregate.ts
import { validateSchema } from "../../../shared/domain/schemas/validation.schema";
import { InvoiceBookSchema, type InvoiceBookParams } from "../schemas/invoice-book.schema";

const overdue = (dueOn: string, today: string): boolean => dueOn < today;

export class InvoiceBookAggregate {
  public readonly dueOn!: string[];

  constructor(props: InvoiceBookParams) {
    validateSchema(this, InvoiceBookSchema, props);
  }

  overdueOn(today: string): string[] {
    return this.dueOn.filter((day) => overdue(day, today));
  }
}
```

```ts src/module/domain/schemas/invoice-book.schema.ts
import { z } from "zod";

export const InvoiceBookSchema = z.object({ dueOn: z.array(z.string()) });

export type InvoiceBookParams = z.infer<typeof InvoiceBookSchema>;
```

```ts src/shared/domain/schemas/validation.schema.ts
export const validateSchema = (target: object, schema: { parse(p: unknown): object }, props: unknown) =>
  Object.assign(target, schema.parse(props));
```

```expect
- src/module/domain/aggregates/invoice-book.aggregate.ts (archunit)
```

### type-exported-from-entity

```ts src/module/domain/entities/invoice.entity.ts
import { validateSchema } from "../../../shared/domain/schemas/validation.schema";
import { InvoiceSchema, type InvoiceParams } from "../schemas/invoice.schema";

export type InvoiceSummary = { id: string; total: number };

export class InvoiceEntity {
  public readonly id!: string;
  public readonly total!: number;

  constructor(props: InvoiceParams) {
    validateSchema(this, InvoiceSchema, props);
  }

  get summary(): InvoiceSummary {
    return { id: this.id, total: this.total };
  }
}
```

```ts src/module/domain/schemas/invoice.schema.ts
import { z } from "zod";

export const InvoiceSchema = z.object({ id: z.string(), total: z.number() });

export type InvoiceParams = z.infer<typeof InvoiceSchema>;
```

```ts src/shared/domain/schemas/validation.schema.ts
export const validateSchema = (target: object, schema: { parse(p: unknown): object }, props: unknown) =>
  Object.assign(target, schema.parse(props));
```

```expect
- src/module/domain/entities/invoice.entity.ts (archunit)
```

## closed-set-validated-by-schema

### closed-set-without-enum-schema

```ts src/module/domain/schemas/invoice.schema.ts
import { z } from "zod";

export const InvoiceStatus = { Paid: "paid", Pending: "pending" } as const;

export const InvoiceSchema = z.object({ id: z.string(), status: z.string() });

export type InvoiceParams = z.infer<typeof InvoiceSchema>;
```

```expect
- src/module/domain/schemas/invoice.schema.ts (archunit)
```

## class-name-carries-role

### entity-without-role

```ts src/module/domain/entities/invoice.entity.ts
import { validateSchema } from "../../../shared/domain/schemas/validation.schema";
import { InvoiceSchema, type InvoiceParams } from "../schemas/invoice.schema";
export class Invoice {
  public readonly id!: string;
  public readonly total!: number;
  constructor(props: InvoiceParams) {
    validateSchema(this, InvoiceSchema, props);
  }
}
```

```ts src/module/domain/schemas/invoice.schema.ts
import { z } from "zod";
export const InvoiceSchema = z.object({ id: z.string(), total: z.number().int() });
export type InvoiceParams = z.infer<typeof InvoiceSchema>;
```

```expect
- src/module/domain/entities/invoice.entity.ts (archunit)
```

### aggregate-without-role

```ts src/module/domain/aggregates/invoice-book.aggregate.ts
import { validateSchema } from "../../../shared/domain/schemas/validation.schema";
import { InvoiceEntity } from "../entities/invoice.entity";
import { InvoiceBookSchema, type InvoiceBookParams } from "../schemas/invoice-book.schema";
export class InvoiceBook {
  public readonly year!: number;
  public readonly invoices: InvoiceEntity[] = [];
  constructor(props: InvoiceBookParams) {
    validateSchema(this, InvoiceBookSchema, props);
  }
}
```

```ts src/module/domain/schemas/invoice-book.schema.ts
import { z } from "zod";
export const InvoiceBookSchema = z.object({ year: z.number().int(), invoices: z.array(z.unknown()) });
export type InvoiceBookParams = z.infer<typeof InvoiceBookSchema>;
```

```expect
- src/module/domain/aggregates/invoice-book.aggregate.ts (archunit)
```

### value-object-without-role

```ts src/module/domain/value-objects/money.value-object.ts
import { validateSchema } from "../../../shared/domain/schemas/validation.schema";
import { MoneySchema, type MoneyParams } from "../schemas/money.schema";
export class Money {
  public readonly amount!: number;
  public readonly currency!: string;
  constructor(props: MoneyParams) {
    validateSchema(this, MoneySchema, props);
  }
}
```

```ts src/module/domain/schemas/money.schema.ts
import { z } from "zod";
export const MoneySchema = z.object({ amount: z.number().int(), currency: z.string().length(3) });
export type MoneyParams = z.infer<typeof MoneySchema>;
```

```expect
- src/module/domain/value-objects/money.value-object.ts (archunit)
```

## schema-validates-at-runtime

### type-only-schema

```ts src/module/domain/schemas/invoice.schema.ts
export type InvoiceParams = { id: string; total: number };
```

```expect
- src/module/domain/schemas/invoice.schema.ts (archunit)
```

### interface-schema

```ts src/module/domain/schemas/invoice.schema.ts
export interface InvoiceParams {
  id: string;
  total: number;
}
export const isInvoice = (value: unknown): value is InvoiceParams => typeof value === "object" && value !== null;
```

```expect
- src/module/domain/schemas/invoice.schema.ts (archunit)
```

## S31 · thing-of-the-work

### artificial-container

```ts src/catalog/domain/aggregates/lookup-manager.aggregate.ts
export class LookupManagerAggregate {
  constructor(
    readonly items: unknown[],
    readonly cache: Map<string, unknown>,
    readonly handlers: Array<(key: string) => unknown>,
  ) {}

  holder(): { items: unknown[]; cache: Map<string, unknown> } {
    return { items: this.items, cache: this.cache };
  }
}
```

```expect
yes
```

### thing-of-the-work

```ts src/catalog/domain/entities/edition.entity.ts
export class EditionEntity {
  constructor(readonly isbn: string, readonly title: string, private printings: number) {}

  reprint(): void {
    this.printings += 1;
  }

  isOutOfPrint(): boolean {
    return this.printings === 0;
  }
}
```

```expect
no
```

## S30 · domain-members-read-as-behaviour

### state-named-as-noun

```ts src/module/domain/entities/invoice.entity.ts
export class InvoiceEntity {
  private readonly lines: string[] = [];
  private changed = false;

  get touched(): boolean {
    return this.changed;
  }

  get empty(): boolean {
    return this.lines.length === 0;
  }

  summary(): string {
    return this.lines.join(", ");
  }

  lineAddition(line: string): void {
    this.lines.push(line);
    this.changed = true;
  }

  removal(line: string): void {
    this.lines.splice(this.lines.indexOf(line), 1);
    this.changed = true;
  }
}
```

```expect
yes
```

### members-read-as-acts

```ts src/module/domain/entities/invoice.entity.ts
export class InvoiceEntity {
  private readonly lines: string[] = [];
  private changed = false;

  get isTouched(): boolean {
    return this.changed;
  }

  describe(): string {
    return this.lines.join(", ");
  }

  addLine(line: string): void {
    this.lines.push(line);
    this.changed = true;
  }
}
```

```expect
no
```

## constructor-takes-only-props

### constructor-takes-a-function

```ts src/module/domain/entities/ledger.entity.ts
export class LedgerEntity {
  readonly lines: string[];

  constructor(props: { lines: string[] }, private readonly hash: (content: string) => string) {
    this.lines = props.lines;
  }
}
```

```expect
- src/module/domain/entities/ledger.entity.ts (archunit)
```

### constructor-takes-two-props

```ts src/module/domain/value-objects/money.value-object.ts
export class MoneyValueObject {
  constructor(readonly cents: number, readonly currency: string) {}
}
```

```expect
- src/module/domain/value-objects/money.value-object.ts (archunit)
```

## schema-file-describes-an-object

### id-schema-file

```ts src/module/domain/schemas/invoice-id.schema.ts
import { z } from "zod";

export const InvoiceIdSchema = z.string().min(1);
export type InvoiceIdParams = z.infer<typeof InvoiceIdSchema>;
```

```expect
- src/module/domain/schemas/invoice-id.schema.ts (archunit)
```

### name-schema-file

```ts src/module/domain/schemas/customer-name.schema.ts
import { z } from "zod";

export const CustomerNameSchema = z.string();
export type CustomerNameParams = z.infer<typeof CustomerNameSchema>;
```

```expect
- src/module/domain/schemas/customer-name.schema.ts (archunit)
```

## inferred-type-ends-in-params

### inferred-type-props

```ts src/module/domain/schemas/invoice.schema.ts
import { z } from "zod";

export const InvoiceSchema = z.object({ id: z.string(), total: z.number() });
export type InvoiceProps = z.infer<typeof InvoiceSchema>;
```

```expect
- src/module/domain/schemas/invoice.schema.ts (archunit)
```

### inferred-type-bare-name

```ts src/module/domain/schemas/invoice.schema.ts
import { z } from "zod";

export const InvoiceSchema = z.object({ id: z.string(), total: z.number() });
export type Invoice = z.input<typeof InvoiceSchema>;
```

```expect
- src/module/domain/schemas/invoice.schema.ts (archunit)
```

## value-object-holds-several-values

### single-value-wrapper

```ts src/module/domain/value-objects/invoice-id.value-object.ts
import { validateSchema } from "../../../shared/domain/schemas/validation.schema";
import { InvoiceIdSchema, type InvoiceIdParams } from "../schemas/invoice-id.schema";
export class InvoiceIdValueObject {
  public readonly value!: string;
  constructor(props: InvoiceIdParams) {
    validateSchema(this, InvoiceIdSchema, props);
  }
}
```

```ts src/module/domain/schemas/invoice-id.schema.ts
import { z } from "zod";
export const InvoiceIdSchema = z.object({ value: z.string().min(1) });
export type InvoiceIdParams = z.infer<typeof InvoiceIdSchema>;
```

```expect
- src/module/domain/value-objects/invoice-id.value-object.ts (archunit)
```

## S26 · entity-identity

### undocumented-identity

```ts src/catalog/domain/schemas/edition.schema.ts
export const EditionSchema = z.object({ title: z.string(), isbn: z.string() });
```

```ts src/catalog/domain/entities/edition.entity.ts
export class EditionEntity {
  constructor(readonly isbn: string, readonly title: string) {}
  sameEdition(other: EditionEntity) { return this.isbn === other.isbn; }
}
```

```expect
yes
```

### reference

```ts src/catalog/domain/schemas/edition.schema.ts
export const EditionSchema = z.object({
  // The ISBN identifies this edition across catalogues.
  isbn: z.string(),
  title: z.string(),
});
```

```ts src/catalog/domain/entities/edition.entity.ts
export class EditionEntity {
  constructor(readonly isbn: string, readonly title: string) {}
  sameEdition(other: EditionEntity) { return this.isbn === other.isbn; }
}
```

```expect
no
```

## S27 · module-without-entity

### process-without-owner

```ts src/catalog/domain/services/shelf.service.ts
export class ShelfService {
  canShelve(used: number, capacity: number) { return used < capacity; }
}
```

```expect
yes
```

### reference

```ts src/catalog/domain/entities/shelf.entity.ts
export class ShelfEntity {
  constructor(readonly code: string, readonly used: number, readonly capacity: number) {}
  canShelve() { return this.used < this.capacity; }
}
```

```expect
no
```

## S28 · domain-service-ownership

### unowned-process

```ts src/catalog/domain/services/shelf.service.ts
import type { ShelfEntity } from "../entities/shelf.entity";

// Only ShelveEditionUseCase calls it.
export class ShelfService {
  canShelve(shelf: ShelfEntity) { return shelf.used < shelf.capacity; }
}
```

```expect
yes
```

### reference

```ts src/shared/domain/services/calendar.service.ts
export class CalendarService {
  daysBetween(start: Date, end: Date) { return (end.valueOf() - start.valueOf()) / 86400000; }
}
```

```expect
no
```
