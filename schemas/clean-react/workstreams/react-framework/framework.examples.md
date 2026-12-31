# framework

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

```ts src/module/application/repository-interfaces/invoice.repository-interface.ts
import type { InvoiceParams } from "../../domain/schemas/invoice.schema";

export interface InvoiceRepositoryInterface {
  listInvoices(): Promise<InvoiceParams[]>;
  findInvoice(invoiceId: string): Promise<InvoiceParams | null>;
  saveInvoice(invoice: InvoiceParams): Promise<void>;
}
```

```ts src/module/application/use-cases/list-invoices.use-case.ts
import { InvoiceEntity } from "../../domain/entities/invoice.entity";
import type { InvoiceRepositoryInterface } from "../repository-interfaces/invoice.repository-interface";

export class ListInvoicesUseCase {
  constructor(private readonly invoices: InvoiceRepositoryInterface) {}

  async execute() {
    return (await this.invoices.listInvoices()).map((props) => new InvoiceEntity(props));
  }
}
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

```ts src/module/framework/queries/list-invoices.query.ts
import { useQuery } from "@tanstack/react-query";
import { ListInvoicesUseCase } from "../../application/use-cases/list-invoices.use-case";
import { InvoiceAdapter } from "../../infrastructure/adapters/invoice.adapter";
import { InvoiceRepositoryImplementation } from "../../infrastructure/repository-implementations/invoice.repository-implementation";
const listInvoices = new ListInvoicesUseCase(new InvoiceRepositoryImplementation(InvoiceAdapter.instance));
export const listInvoicesQueryKey = () => ["invoices"] as const;

export const useListInvoicesQuery = () =>
  useQuery({ queryKey: listInvoicesQueryKey(), queryFn: () => listInvoices.execute() });
```

```ts src/module/framework/queries/get-invoice.query.ts
import { useQuery } from "@tanstack/react-query";
import { GetInvoiceUseCase } from "../../application/use-cases/get-invoice.use-case";
import { InvoiceAdapter } from "../../infrastructure/adapters/invoice.adapter";
import { InvoiceRepositoryImplementation } from "../../infrastructure/repository-implementations/invoice.repository-implementation";
const getInvoice = new GetInvoiceUseCase(new InvoiceRepositoryImplementation(InvoiceAdapter.instance));
export const getInvoiceQueryKey = (invoiceId: string) => ["invoices", invoiceId] as const;

export const useGetInvoiceQuery = (invoiceId: string) =>
  useQuery({ queryKey: getInvoiceQueryKey(invoiceId), queryFn: () => getInvoice.execute(invoiceId) });
```

```ts src/module/framework/controllers/invoices.controller.ts
import { InvoiceStatus } from "../../domain/schemas/invoice.schema";
import { useListInvoicesQuery } from "../queries/list-invoices.query";
import { useInvoicesStore } from "../stores/invoices.store";
import { invoiceRowViewModel } from "../view-models/invoice-row.view-model";
import { invoiceStatusOptions } from "../view-models/invoice-status.view-model";
const ALL = "all";

export const useInvoicesController = () => {
  const { status, setStatus } = useInvoicesStore();
  const query = useListInvoicesQuery();

  const rows = (query.data ?? [])
    .filter((invoice) => !status || invoice.status === status)
    .map(invoiceRowViewModel);

  return {
    rows,
    isEmpty: query.isSuccess && rows.length === 0,
    filter: status ?? ALL,
    filterOptions: [{ value: ALL, label: "All" }, ...invoiceStatusOptions()],
    onFilter: (value: string) =>
      setStatus(Object.values(InvoiceStatus).find((s) => s === value) ?? null),
  };
};
```

```ts src/module/framework/view-models/invoice-row.view-model.ts
import type { InvoiceEntity } from "../../domain/entities/invoice.entity";
import { invoiceStatusLabel } from "./invoice-status.view-model";

export const invoiceRowViewModel = (invoice: InvoiceEntity) => ({
  id: invoice.id,
  label: `#${invoice.id}`,
  status: invoiceStatusLabel(invoice.status),
});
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

```ts src/module/infrastructure/adapters/invoice.adapter.ts
import { InvoiceUnavailableException } from "../../domain/exceptions/invoice.exceptions";
import { HttpApiAdapter } from "../../../shared/infrastructure/adapters/http-api.adapter";
import { InvoiceRecordResponseSchema, type InvoiceAdapterInterface, type InvoiceRecordResponse } from "../adapter-interfaces/invoice.adapter-interface";
import { InMemoryInvoiceAdapter } from "../../../../test/integration/module/adapters/in-memory-invoice.adapter";

declare global {
  var failingOperations: readonly string[] | undefined;
}

const unavailable = (response: Response) => new InvoiceUnavailableException({ cause: response });

export class InvoiceAdapter implements InvoiceAdapterInterface {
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

  /** The adapter the build chose: this one, or the in-memory one in mode `e2e`. */
  static readonly instance: InvoiceAdapterInterface = import.meta.env.MODE === "e2e"
    ? new InMemoryInvoiceAdapter(new Set(globalThis.failingOperations ?? []))
    : new InvoiceAdapter();
}
```

```ts src/module/infrastructure/repository-implementations/invoice.repository-implementation.ts
import type { InvoiceRepositoryInterface } from "../../application/repository-interfaces/invoice.repository-interface";
import type { InvoiceParams } from "../../domain/schemas/invoice.schema";
import type { InvoiceAdapterInterface } from "../adapter-interfaces/invoice.adapter-interface";
import { InvoiceUnavailableException } from "../../domain/exceptions/invoice.exceptions.ts";

export class InvoiceRepositoryImplementation implements InvoiceRepositoryInterface {
  constructor(private readonly invoices: InvoiceAdapterInterface) {}

  async listInvoices(): Promise<InvoiceParams[]> {
    try {
      return await this.invoices.listInvoices();
    } catch (cause) {
      throw new InvoiceUnavailableException({ cause });
    }
  }

  findInvoice(invoiceId: string): Promise<InvoiceParams | null> {
    return this.invoices.findInvoice(invoiceId);
  }

  saveInvoice(invoice: InvoiceParams): Promise<void> {
    return this.invoices.saveInvoice(invoice);
  }
}
```

```ts src/module/framework/reducers/invoice-payment.reducer.ts
export type InvoicePaymentState = { paying: string[]; notices: Record<string, string> };

export type InvoicePaymentEvent =
  | { kind: "pressed"; invoiceId: string }
  | { kind: "answered"; invoiceId: string }
  | { kind: "failed"; invoiceId: string; notice: string };

export type InvoicePaymentEffect = { kind: "pay"; invoiceId: string };
type Next = { state: InvoicePaymentState; effects: InvoicePaymentEffect[] };
export const nothingPaid: InvoicePaymentState = { paying: [], notices: {} };

export const transition = (state: InvoicePaymentState, event: InvoicePaymentEvent): Next => {
  const { invoiceId } = event;
  const isPaying = state.paying.includes(invoiceId);
  if (event.kind === "pressed" && isPaying) return { state, effects: [] };

  const paying = state.paying.filter((id) => id !== invoiceId);
  const notices = Object.fromEntries(Object.entries(state.notices).filter(([id]) => id !== invoiceId));

  switch (event.kind) {
    case "pressed":
      return {
        state: { paying: [...paying, invoiceId], notices },
        effects: [{ kind: "pay", invoiceId }],
      };
    case "answered":
      return { state: { paying, notices }, effects: [] };
    case "failed":
      return { state: { paying, notices: { ...notices, [invoiceId]: event.notice } }, effects: [] };
  }
};
```

```ts src/module/framework/stores/invoice-payment.store.ts
import { create } from "zustand";

import {
  nothingPaid,
  transition,
  type InvoicePaymentEffect,
  type InvoicePaymentEvent,
  type InvoicePaymentState,
} from "../reducers/invoice-payment.reducer";

type Dispatch = (event: InvoicePaymentEvent) => void;
type Run = (effect: InvoicePaymentEffect, dispatch: Dispatch) => void;

let runEffect: Run = () => {
  throw new Error("the entry gives this store its mutation with runInvoicePaymentWith");
};

export const runInvoicePaymentWith = (run: Run) => {
  runEffect = run;
};

export const useInvoicePaymentStore = create<InvoicePaymentState & { dispatch: Dispatch }>((set, get) => ({
  ...nothingPaid,
  dispatch: (event) => {
    const { state, effects } = transition(get(), event);
    set(state);

    for (const effect of effects) runEffect(effect, get().dispatch);
  },
}));
```

```ts src/module/framework/mutations/pay-invoice.mutation.ts
import type { QueryClient } from "@tanstack/react-query";
import { PayInvoiceUseCase } from "../../application/use-cases/pay-invoice.use-case";
import { ModuleException } from "../../domain/exceptions/invoice.exceptions";
import { InvoiceAdapter } from "../../infrastructure/adapters/invoice.adapter";
import { InvoiceRepositoryImplementation } from "../../infrastructure/repository-implementations/invoice.repository-implementation";
import { getInvoiceQueryKey } from "../queries/get-invoice.query";
import { listInvoicesQueryKey } from "../queries/list-invoices.query";
import type { InvoicePaymentEffect, InvoicePaymentEvent } from "../reducers/invoice-payment.reducer";
const payInvoice = new PayInvoiceUseCase(new InvoiceRepositoryImplementation(InvoiceAdapter.instance));

const noticeOf = (failure: unknown) =>
  failure instanceof ModuleException ? failure.message : "The invoice could not be paid";

export const payInvoiceMutation =
  (client: QueryClient) =>
  async ({ invoiceId }: InvoicePaymentEffect, dispatch: (event: InvoicePaymentEvent) => void) => {
    try {
      await payInvoice.execute(invoiceId);
    } catch (failure) {
      return dispatch({ kind: "failed", invoiceId, notice: noticeOf(failure) });
    }

    await Promise.all([
      client.invalidateQueries({ queryKey: listInvoicesQueryKey() }),
      client.invalidateQueries({ queryKey: getInvoiceQueryKey(invoiceId) }),
    ]);

    dispatch({ kind: "answered", invoiceId });
  };
```

```ts src/module/framework/stores/invoices.store.ts
import { create } from "zustand";
import type { InvoiceStatus } from "../../domain/schemas/invoice.schema";

type InvoicesState = {
  status: InvoiceStatus | null;
  setStatus: (status: InvoiceStatus | null) => void;
};

export const useInvoicesStore = create<InvoicesState>((set) => ({
  status: null,
  setStatus: (status) => set({ status }),
}));
```

```ts src/module/framework/controllers/invoice-detail.controller.ts
import { ModuleException } from "../../domain/exceptions/invoice.exceptions";
import { useGetInvoiceQuery } from "../queries/get-invoice.query";
import { useInvoicePaymentStore } from "../stores/invoice-payment.store";
import { invoiceDetailViewModel } from "../view-models/invoice-detail.view-model";

export const useInvoiceDetailController = (invoiceId: string) => {
  const query = useGetInvoiceQuery(invoiceId);
  const { paying, notices, dispatch } = useInvoicePaymentStore();
  const unread = query.error instanceof ModuleException ? query.error.message : null;

  return {
    invoice: query.data ? invoiceDetailViewModel(query.data) : null,
    notice: unread ?? notices[invoiceId] ?? null,
    canPay: query.data ? !query.data.isPaid : false,
    isPaying: paying.includes(invoiceId),
    onPay: () => dispatch({ kind: "pressed", invoiceId }),
  };
};
```

```ts src/module/framework/view-models/invoice-status.view-model.ts
import { InvoiceStatus } from "../../domain/schemas/invoice.schema";

const LABEL: Record<InvoiceStatus, string> = {
  [InvoiceStatus.PAID]: "Paid",
  [InvoiceStatus.PENDING]: "Pending",
};

export const invoiceStatusLabel = (status: InvoiceStatus) => LABEL[status];

export const invoiceStatusOptions = () =>
  Object.values(InvoiceStatus).map((value) => ({ value, label: LABEL[value] }));
```

```ts src/module/framework/view-models/invoice-detail.view-model.ts
import type { InvoiceEntity } from "../../domain/entities/invoice.entity";
import { invoiceStatusLabel } from "./invoice-status.view-model";

export const invoiceDetailViewModel = (invoice: InvoiceEntity) => ({
  title: `Invoice #${invoice.id}`,
  total: String(invoice.total),
  status: invoiceStatusLabel(invoice.status),
});
```


## scaffolds

```ejs src/<module>/framework/queries/<name>.query.ts
import { useQuery } from "@tanstack/react-query";
import { <%= Name %>UseCase } from "../../application/use-cases/<%= name %>.use-case";
import { <%= resourceCamel %>Adapter } from "../../infrastructure/adapters/<%= resource %>.adapter";
import { <%= Resource %>RepositoryImplementation } from "../../infrastructure/repository-implementations/<%= resource %>.repository-implementation";
const <%= camel %> = new <%= Name %>UseCase(new <%= Resource %>RepositoryImplementation(<%= resourceCamel %>Adapter));
export const <%= camel %>QueryKey = () => ["<%= name %>"] as const;

export const use<%= Name %>Query = () =>
  useQuery({ queryKey: <%= camel %>QueryKey(), queryFn: () => <%= camel %>.execute() });
```

```ejs src/<module>/framework/reducers/<name>.reducer.ts
export type <%= Name %>State = { pending: string[]; notices: Record<string, string> };

export type <%= Name %>Event =
  | { kind: "pressed"; id: string }
  | { kind: "answered"; id: string }
  | { kind: "failed"; id: string; notice: string };

export type <%= Name %>Effect = { kind: "write"; id: string };
type Next = { state: <%= Name %>State; effects: <%= Name %>Effect[] };
export const initial<%= Name %>: <%= Name %>State = { pending: [], notices: {} };

export const transition = (state: <%= Name %>State, event: <%= Name %>Event): Next => {
  const { id } = event;
  const isPending = state.pending.includes(id);
  if (event.kind === "pressed" && isPending) return { state, effects: [] };

  const pending = state.pending.filter((other) => other !== id);
  const notices = Object.fromEntries(Object.entries(state.notices).filter(([other]) => other !== id));

  switch (event.kind) {
    case "pressed":
      return { state: { pending: [...pending, id], notices }, effects: [{ kind: "write", id }] };
    case "answered":
      return { state: { pending, notices }, effects: [] };
    case "failed":
      return { state: { pending, notices: { ...notices, [id]: event.notice } }, effects: [] };
  }
};
```

```ejs src/<module>/framework/stores/<name>.store.ts
import { create } from "zustand";

import {
  initial<%= Name %>,
  transition,
  type <%= Name %>Effect,
  type <%= Name %>Event,
  type <%= Name %>State,
} from "../reducers/<%= name %>.reducer";

type Dispatch = (event: <%= Name %>Event) => void;
type Run = (effect: <%= Name %>Effect, dispatch: Dispatch) => void;

let runEffect: Run = () => {
  throw new Error("the entry gives this store its mutations with run<%= Name %>With");
};

export const run<%= Name %>With = (run: Run) => {
  runEffect = run;
};

export const use<%= Name %>Store = create<<%= Name %>State & { dispatch: Dispatch }>((set, get) => ({
  ...initial<%= Name %>,
  dispatch: (event) => {
    const { state, effects } = transition(get(), event);
    set(state);

    for (const effect of effects) runEffect(effect, get().dispatch);
  },
}));
```

```ejs src/<module>/framework/mutations/<name>.mutation.ts
import type { QueryClient } from "@tanstack/react-query";
import { <%= Name %>UseCase } from "../../application/use-cases/<%= name %>.use-case";
import { <%= resourceCamel %>Adapter } from "../../infrastructure/adapters/<%= resource %>.adapter";
import { <%= Resource %>RepositoryImplementation } from "../../infrastructure/repository-implementations/<%= resource %>.repository-implementation";
import { <%= queryCamel %>QueryKey } from "../queries/<%= query %>.query";
import type { <%= Reducer %>Effect, <%= Reducer %>Event } from "../reducers/<%= reducer %>.reducer";
const <%= camel %> = new <%= Name %>UseCase(new <%= Resource %>RepositoryImplementation(<%= resourceCamel %>Adapter));

export const <%= camel %>Mutation =
  (client: QueryClient) =>
  async ({ id }: <%= Reducer %>Effect, dispatch: (event: <%= Reducer %>Event) => void) => {
    try {
      await <%= camel %>.execute(id);
    } catch (failure) {
      return dispatch({ kind: "failed", id, notice: failure instanceof Error ? failure.message : String(failure) });
    }

    await client.invalidateQueries({ queryKey: <%= queryCamel %>QueryKey() });
    dispatch({ kind: "answered", id });
  };
```

## framework-vocabulary

### folder-outside-vocabulary

```ts src/module/framework/utils/format.ts
export const format = (s: string) => s;
```

```expect
- src/module/framework/utils/format.ts (archunit)
```

### wrong-suffix

```ts src/module/framework/queries/list-invoices.ts
export const listInvoicesQueryKey = () => ["invoices"] as const;
```

```expect
- src/module/framework/queries/list-invoices.ts (archunit)
```

### controller-inside-ui

```ts src/module/framework/ui/invoices/invoices.controller.ts
export const useInvoicesController = () => ({ rows: [] as string[] });
```

```expect
- src/module/framework/ui/invoices/invoices.controller.ts (archunit)
```

### reducer-inside-stores

```ts src/module/framework/stores/invoice-payment.reducer.ts
export const transition = (state: { paying: string[] }) => ({ state, effects: [] });
```

```expect
- src/module/framework/stores/invoice-payment.reducer.ts (archunit)
```

## query-bridges-use-case

### news-an-adapter

```ts src/module/application/use-cases/list-invoices.use-case.ts
export class ListInvoicesUseCase {
  constructor(private repository: { listInvoices(): Promise<string[]> }) {}
  execute() {
    return this.repository.listInvoices();
  }
}
```

```ts src/module/framework/queries/list-invoices.query.ts
import { useQuery } from "@tanstack/react-query";
import { ListInvoicesUseCase } from "../../application/use-cases/list-invoices.use-case";
import { HttpInvoiceAdapter } from "../../infrastructure/adapters/http-invoice.adapter";
import { InvoiceRepositoryImplementation } from "../../infrastructure/repository-implementations/invoice.repository-implementation";
export const listInvoicesQueryKey = () => ["invoices"] as const;
export const useListInvoicesQuery = () =>
  useQuery({
    queryKey: listInvoicesQueryKey(),
    queryFn: () =>
      new ListInvoicesUseCase(new InvoiceRepositoryImplementation(new HttpInvoiceAdapter())).execute(),
  });
```

```ts src/module/infrastructure/adapters/http-invoice.adapter.ts
export class HttpInvoiceAdapter {
  async listInvoices() {
    return [];
  }
}
```

```ts src/module/infrastructure/repository-implementations/invoice.repository-implementation.ts
export class InvoiceRepositoryImplementation {
  constructor(private readonly invoices: { listInvoices(): Promise<never[]> }) {}
  listInvoices() {
    return this.invoices.listInvoices();
  }
}
```

```expect
- src/module/framework/queries/list-invoices.query.ts (archunit)
```

### no-use-case

```ts src/module/framework/queries/list-invoices.query.ts
import { useQuery } from "@tanstack/react-query";
export const listInvoicesQueryKey = () => ["invoices"] as const;
export const useListInvoicesQuery = () =>
  useQuery({ queryKey: listInvoicesQueryKey(), queryFn: async () => [] });
```

```expect
- src/module/framework/queries/list-invoices.query.ts (archunit)
```

### imports-repository-instance

```ts src/module/application/use-cases/list-invoices.use-case.ts
export class ListInvoicesUseCase {
  constructor(private repository: { listInvoices(): Promise<string[]> }) {}
  execute() {
    return this.repository.listInvoices();
  }
}
```

```ts src/module/framework/queries/list-invoices.query.ts
import { useQuery } from "@tanstack/react-query";
import { ListInvoicesUseCase } from "../../application/use-cases/list-invoices.use-case";
import { invoiceRepository } from "../../infrastructure/repository-implementations/invoice.repository-implementation";
export const listInvoicesQueryKey = () => ["invoices"] as const;
export const useListInvoicesQuery = () =>
  useQuery({
    queryKey: listInvoicesQueryKey(),
    queryFn: () => new ListInvoicesUseCase(invoiceRepository).execute(),
  });
```

```ts src/module/infrastructure/repository-implementations/invoice.repository-implementation.ts
export const invoiceRepository = { listInvoices: async () => [] as string[] };
```

```expect
- src/module/framework/queries/list-invoices.query.ts (archunit)
```

### mutation-is-a-hook

```ts src/module/application/use-cases/pay-invoice.use-case.ts
export class PayInvoiceUseCase {
  constructor(private repository: { saveInvoice(id: string): Promise<void> }) {}
  execute(id: string) {
    return this.repository.saveInvoice(id);
  }
}
```

```ts src/module/framework/mutations/pay-invoice.mutation.ts
import { useMutation } from "@tanstack/react-query";
import { PayInvoiceUseCase } from "../../application/use-cases/pay-invoice.use-case";
import { invoiceAdapter } from "../../infrastructure/adapters/invoice.adapter";
import { InvoiceRepositoryImplementation } from "../../infrastructure/repository-implementations/invoice.repository-implementation";
const payInvoice = new PayInvoiceUseCase(new InvoiceRepositoryImplementation(invoiceAdapter));
export const usePayInvoiceMutation = () =>
  useMutation({ mutationFn: (invoiceId: string) => payInvoice.execute(invoiceId) });
```

```ts src/module/infrastructure/adapters/invoice.adapter.ts
export const invoiceAdapter = { saveInvoice: async (_id: string) => {} };
```

```ts src/module/infrastructure/repository-implementations/invoice.repository-implementation.ts
export class InvoiceRepositoryImplementation {
  constructor(private readonly invoices: { saveInvoice(id: string): Promise<void> }) {}
  saveInvoice(id: string) {
    return this.invoices.saveInvoice(id);
  }
}
```

```expect
- src/module/framework/mutations/pay-invoice.mutation.ts (archunit)
```

## one-hook-per-file

### two-hooks-in-one-file

```ts src/module/framework/queries/invoices.query.ts
import { useQuery } from "@tanstack/react-query";
export const invoicesQueryKey = () => ["invoices"] as const;
export const useListInvoicesQuery = () =>
  useQuery({ queryKey: invoicesQueryKey(), queryFn: async () => [] });
export const useGetInvoiceQuery = () =>
  useQuery({ queryKey: invoicesQueryKey(), queryFn: async () => null });
```

```expect
- src/module/framework/queries/invoices.query.ts (archunit)
```

### file-name-differs-from-hook

```ts src/module/framework/queries/invoices.query.ts
import { useQuery } from "@tanstack/react-query";
export const invoicesQueryKey = () => ["invoices"] as const;
export const useListInvoicesQuery = () =>
  useQuery({ queryKey: invoicesQueryKey(), queryFn: async () => [] });
```

```expect
- src/module/framework/queries/invoices.query.ts (archunit)
```

### two-mutations-in-one-file

```ts src/module/framework/mutations/pay-invoice.mutation.ts
export const payInvoiceMutation = () => async () => {};
export const cancelInvoiceMutation = () => async () => {};
```

```expect
- src/module/framework/mutations/pay-invoice.mutation.ts (archunit)
```

### file-name-differs-from-mutation

```ts src/module/framework/mutations/invoices.mutation.ts
export const payInvoiceMutation = () => async () => {};
```

```expect
- src/module/framework/mutations/invoices.mutation.ts (archunit)
```

## use-case-bridged-once

### use-case-without-bridge

```ts src/module/application/use-cases/list-invoices.use-case.ts
export class ListInvoicesUseCase {
  execute() {
    return [];
  }
}
```

```expect
- src/module/application/use-cases/list-invoices.use-case.ts (archunit)
```

### use-case-with-two-bridges

```ts src/module/application/use-cases/list-invoices.use-case.ts
export class ListInvoicesUseCase {
  execute() {
    return [];
  }
}
```

```ts src/module/framework/queries/list-invoices.query.ts
import { useQuery } from "@tanstack/react-query";
import { ListInvoicesUseCase } from "../../application/use-cases/list-invoices.use-case";
export const listInvoicesQueryKey = () => ["list-invoices"] as const;
export const useListInvoicesQuery = () =>
  useQuery({
    queryKey: listInvoicesQueryKey(),
    queryFn: () => new ListInvoicesUseCase().execute(),
  });
```

```ts src/module/framework/queries/paid-invoices.query.ts
import { useQuery } from "@tanstack/react-query";
import { ListInvoicesUseCase } from "../../application/use-cases/list-invoices.use-case";
export const paidInvoicesQueryKey = () => ["paid-invoices"] as const;
export const usePaidInvoicesQuery = () =>
  useQuery({
    queryKey: paidInvoicesQueryKey(),
    queryFn: () => new ListInvoicesUseCase().execute(),
  });
```

```expect
- src/module/application/use-cases/list-invoices.use-case.ts (archunit)
```

## controller-exports-no-types

### controller-exports-a-type

```ts src/module/framework/controllers/invoices.controller.ts
export type InvoicesController = { rows: string[] };
export const useInvoicesController = (): InvoicesController => ({ rows: [] });
```

```expect
- src/module/framework/controllers/invoices.controller.ts (archunit)
```

## query-keys-from-factory

### literal-query-key

```ts src/module/application/use-cases/pay-invoice.use-case.ts
export class PayInvoiceUseCase {
  async execute() {}
}
```

```ts src/module/framework/mutations/pay-invoice.mutation.ts
import type { QueryClient } from "@tanstack/react-query";
import { PayInvoiceUseCase } from "../../application/use-cases/pay-invoice.use-case";
export const payInvoiceMutation = (client: QueryClient) => async () => {
  await new PayInvoiceUseCase().execute();
  await client.invalidateQueries({ queryKey: ["invoices"] });
};
```

```expect
- src/module/framework/mutations/pay-invoice.mutation.ts (archunit)
```

## controller-reaches-core-through-queries

### imports-infrastructure

```ts src/module/framework/controllers/invoices.controller.ts
import { invoiceRepository } from "../../infrastructure/repository-implementations/invoice.repository-implementation";
export const useInvoicesController = () => ({ rows: invoiceRepository.list() });
```

```ts src/module/infrastructure/repository-implementations/invoice.repository-implementation.ts
export const invoiceRepository = { list: () => [] as string[] };
```

```expect
- src/module/framework/controllers/invoices.controller.ts (fallow)
```

### imports-ui

```ts src/module/framework/controllers/invoices.controller.ts
import { InvoiceRows } from "../ui/invoices/invoice-rows";
export const useInvoicesController = () => ({ rows: [] as string[], Rows: InvoiceRows });
```

```tsx src/module/framework/ui/invoices/invoice-rows.tsx
export const InvoiceRows = () => <ul />;
```

```expect
- src/module/framework/controllers/invoices.controller.ts (fallow)
```

### reads-cache-itself

```ts src/module/framework/controllers/invoices.controller.ts
import { useQueryClient } from "@tanstack/react-query";
export const useInvoicesController = () => ({ client: useQueryClient() });
```

```expect
- src/module/framework/controllers/invoices.controller.ts (oxlint)
```

### imports-a-mutation

```ts src/module/framework/controllers/invoice-detail.controller.ts
import { payInvoiceMutation } from "../mutations/pay-invoice.mutation";
export const useInvoiceDetailController = () => ({ onPay: payInvoiceMutation() });
```

```ts src/module/framework/mutations/pay-invoice.mutation.ts
export const payInvoiceMutation = () => async () => {};
```

```expect
- src/module/framework/controllers/invoice-detail.controller.ts (fallow)
```

## view-model-imports-only-domain

### imports-application

```ts src/module/application/use-cases/list-invoices.use-case.ts
export class ListInvoicesUseCase {
  execute() {
    return [];
  }
}
```

```ts src/module/framework/view-models/invoice-row.view-model.ts
import { ListInvoicesUseCase } from "../../application/use-cases/list-invoices.use-case";
export const invoiceRowViewModel = () => new ListInvoicesUseCase().execute();
```

```expect
- src/module/framework/view-models/invoice-row.view-model.ts (fallow)
```

## no-framework-import

### view-model-imports-react

```ts src/module/framework/view-models/invoice-row.view-model.ts
import { useMemo } from "react";
export const invoiceRowViewModel = () => useMemo;
```

```expect
- src/module/framework/view-models/invoice-row.view-model.ts (oxlint)
```

## store-imports-domain-and-view-models

### imports-react-query

```ts src/module/framework/stores/selection.store.ts
import { useQuery } from "@tanstack/react-query";
export const useSelectionStore = () => useQuery;
```

```expect
- src/module/framework/stores/selection.store.ts (oxlint)
```

### imports-infrastructure

```ts src/module/framework/stores/selection.store.ts
import { invoiceRepository } from "../../infrastructure/repository-implementations/invoice.repository-implementation";
export const useSelectionStore = () => invoiceRepository;
```

```ts src/module/infrastructure/repository-implementations/invoice.repository-implementation.ts
export const invoiceRepository = { list: () => [] as string[] };
```

```expect
- src/module/framework/stores/selection.store.ts (fallow)
```

### reducer-imports-infrastructure

```ts src/module/framework/reducers/invoice-payment.reducer.ts
import { invoiceRepository } from "../../infrastructure/repository-implementations/invoice.repository-implementation";
export const transition = (state: { paying: string[] }) => ({ state, effects: invoiceRepository.list() });
```

```ts src/module/infrastructure/repository-implementations/invoice.repository-implementation.ts
export const invoiceRepository = { list: () => [] as string[] };
```

```expect
- src/module/framework/reducers/invoice-payment.reducer.ts (fallow)
```

## no-environment

### store-calls-environment

```ts src/module/framework/stores/selection.store.ts
export const useSelectionStore = () => localStorage.getItem("selection");
```

```expect
- src/module/framework/stores/selection.store.ts (fallow, oxlint)
```

### controller-calls-environment

```ts src/module/framework/controllers/invoices.controller.ts
export const useInvoicesController = () => ({ rows: [] as string[], at: window.location.href });
```

```expect
- src/module/framework/controllers/invoices.controller.ts (oxlint)
```

## no-hooks

### core-exports-a-hook

```ts src/module/domain/entities/invoice.entity.ts
export class Invoice {
  constructor(public readonly id: string) {}
}
export const useInvoice = (id: string) => new Invoice(id);
```

```expect
- src/module/domain/entities/invoice.entity.ts (archunit)
```

## reducer-is-pure

### reducer-without-transition

```ts src/module/framework/reducers/invoice-payment.reducer.ts
export const nextPayment = (state: { paying: string[] }) => ({ state, effects: [] });
```

```expect
- src/module/framework/reducers/invoice-payment.reducer.ts (archunit)
```

### reducer-imports-a-package

```ts src/module/framework/reducers/invoice-payment.reducer.ts
import { produce } from "immer";
export const transition = (state: { paying: string[] }) => ({ state: produce(state, () => {}), effects: [] });
```

```expect
- src/module/framework/reducers/invoice-payment.reducer.ts (archunit)
```

### reducer-keeps-its-own-state

```ts src/module/framework/reducers/invoice-payment.reducer.ts
let presses = 0;
export const transition = (state: { paying: string[] }) => {
  presses += 1;
  return { state: { ...state, presses }, effects: [] };
};
```

```expect
- src/module/framework/reducers/invoice-payment.reducer.ts (archunit)
```

### reducer-reads-the-clock

```ts src/module/framework/reducers/invoice-payment.reducer.ts
export const transition = (state: { paying: string[] }) => ({ state: { ...state, pressedAt: Date.now() }, effects: [] });
```

```expect
- src/module/framework/reducers/invoice-payment.reducer.ts (archunit)
```

## store-only-dispatches

### reducer-without-store

```ts src/module/framework/reducers/invoice-payment.reducer.ts
export const transition = (state: { paying: string[] }) => ({ state, effects: [] });
```

```expect
- src/module/framework/reducers/invoice-payment.reducer.ts (archunit)
```

### store-sets-beside-dispatch

```ts src/module/framework/reducers/invoice-payment.reducer.ts
export const transition = (state: { paying: string[] }) => ({ state, effects: [] });
```

```ts src/module/framework/stores/invoice-payment.store.ts
import { create } from "zustand";
import { transition } from "../reducers/invoice-payment.reducer";
type State = { paying: string[]; dispatch: () => void; forget: () => void };
let runEffect = (_effect: never) => {};
export const runInvoicePaymentWith = (run: typeof runEffect) => {
  runEffect = run;
};

export const useInvoicePaymentStore = create<State>((set, get) => ({
  paying: [],
  forget: () => set({ paying: [] }),
  dispatch: () => {
    const { state, effects } = transition(get());
    set(state);
    effects.forEach(runEffect);
  },
}));
```

```expect
- src/module/framework/stores/invoice-payment.store.ts (archunit)
```

### store-skips-transition

```ts src/module/framework/reducers/invoice-payment.reducer.ts
export const transition = (state: { paying: string[] }) => ({ state, effects: [] });
```

```ts src/module/framework/stores/invoice-payment.store.ts
import { create } from "zustand";
type State = { paying: string[]; dispatch: () => void };
let runEffect = (_effect: never) => {};
export const runInvoicePaymentWith = (run: typeof runEffect) => {
  runEffect = run;
};

export const useInvoicePaymentStore = create<State>((set) => ({
  paying: [],
  dispatch: () => set({ paying: ["1"] }),
}));
```

```expect
- src/module/framework/stores/invoice-payment.store.ts (archunit)
```

## mutation-runs-an-effect

### mutation-without-reducer

```ts src/module/framework/mutations/pay-invoice.mutation.ts
export const payInvoiceMutation = () => async (_invoiceId: string) => {};
```

```expect
- src/module/framework/mutations/pay-invoice.mutation.ts (archunit)
```

## mutation-state-lives-in-reducers

### query-reads-mutation-state

```ts src/module/framework/queries/paying-invoices.query.ts
import { useMutationState } from "@tanstack/react-query";
export const usePayingInvoicesQuery = () => useMutationState({ filters: { status: "pending" } });
```

```expect
- src/module/framework/queries/paying-invoices.query.ts (archunit)
```

### store-reads-mutation-cache

```ts src/module/framework/stores/invoice-payment.store.ts
import type { QueryClient } from "@tanstack/react-query";
export const useInvoicePaymentStore = (client: QueryClient) => client.getMutationCache().getAll();
```

```expect
- src/module/framework/stores/invoice-payment.store.ts (archunit)
```

### page-calls-use-mutation

```tsx src/module/framework/ui/invoice-detail/invoice-detail.page.tsx
import { useMutation } from "@tanstack/react-query";
export const InvoiceDetailPage = () => {
  const payment = useMutation({ mutationFn: async () => {} });
  return <button onClick={() => payment.mutate()}>Pay</button>;
};
```

```expect
- src/module/framework/ui/invoice-detail/invoice-detail.page.tsx (archunit)
```

## S01 · controller-orchestration

### business-condition

```ts src/catalog/framework/controllers/book.ts
function useBookController(member: Member) { if (member.years > 5) member.price = member.price * 0.8; return saveBooking(member); }
```

```expect
yes
```

### reference

```ts src/catalog/framework/controllers/book.ts
function useBookController(member: Member) { return { onConfirm: () => bookUseCase.execute(member.id) }; }
```

```expect
no
```

## S02 · store-owns-flow

### cached-record-copy

```ts src/catalog/framework/stores/search.ts
const store = createStore({ results: [] }); query.subscribe(state => store.set({ results: state.data }));
```

```expect
yes
```

### reference

```ts src/catalog/framework/stores/search.ts
const store = createStore({ filterText: "", selectedId: undefined }); function useResults() { return useQuery(resultsQuery(store.filterText)); }
```

```expect
no
```

## S03 · minimal-view-props

### excess-view-state

```tsx src/catalog/framework/ui/card.tsx
type CardController = { caption: string; costPrice: number; auditLog: string[]; passwordHash: string };
function useCardController(item: Item): CardController {
  return { caption: item.name, costPrice: item.costPrice, auditLog: item.auditLog, passwordHash: item.passwordHash };
}
export function Card({ item }: { item: Item }) {
  const controller = useCardController(item);
  return <h2>{controller.caption}</h2>;
}
```

```expect
yes
```

### reference

```ts src/catalog/framework/controllers/card.ts
function useCardController(item: Item) { return { caption: item.name }; }
```

```tsx src/catalog/framework/ui/card.tsx
const Card = ({ caption }) => <h2>{caption}</h2>;
```

```expect
no
```

### inline-view-comparison

```tsx src/desk/framework/ui/calibration/calibration.page.tsx
import { useCalibrationController } from "../../controllers/calibration.controller";
export function CalibrationPage() {
  const { label } = useCalibrationController();
  return <h1>{label === "Complete" ? "Ready" : "Wait"}</h1>;
}
```

```expect
yes
```

## S04 · view-model-uses-domain-validation

### copied-range

```ts src/catalog/framework/view-models/quantity.ts
class QuantityForm { validate(n: number) { return n < 1 || n > 50 ? { quantity: "Out of range" } : {}; } }
```

```ts src/catalog/domain/schemas/quantity.ts
export const QuantitySchema = z.number().min(1).max(50);
```

```expect
yes
```

### reference

```ts src/catalog/framework/view-models/quantity.ts
class QuantityForm { validate(n: number) { return QuantitySchema.safeParse(n).error?.flatten().fieldErrors ?? {}; } }
```

```ts src/catalog/domain/schemas/quantity.ts
export const QuantitySchema = z.number().min(1).max(50);
```

```expect
no
```

## S21 · query-hydration

### raw-query-result

```ts src/catalog/framework/queries/item.ts
const useItem = id => useQuery({ queryKey: ["item", id], queryFn: () => repository.readItemProps(id) });
```

```expect
yes
```

### reference

```ts src/catalog/framework/queries/item.ts
const useItem = id => useQuery({ queryKey: ["item", id], queryFn: () => repository.readItemProps(id), select: props => ItemEntity.from(props) });
```

```expect
no
```

## S22 · format-in-domain

### rebuilt-money-format

```ts src/pricing/framework/view-models/price.view-model.ts
import { Money } from "../../domain/value-objects/money.value-object";
export class PriceViewModel {
  display(money: Money) {
    return money.currencyCode + " " + (money.minorUnits / 100).toFixed(2);
  }
}
```

```ts src/pricing/domain/value-objects/money.value-object.ts
export class Money {
  constructor(readonly currencyCode: string, readonly minorUnits: number) {}
  format() { return this.currencyCode + " " + (this.minorUnits / 100).toFixed(2); }
}
```

```expect
yes
```

### reference

```ts src/catalog/framework/view-models/price.ts
class PriceViewModel { display(price: Money, compact: boolean) { return price.format({ hideCents: compact }); } }
```

```expect
no
```
