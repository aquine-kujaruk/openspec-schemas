# application

## reference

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

```ts src/module/application/use-cases/get-invoice.use-case.ts
import { InvoiceEntity } from "../../domain/entities/invoice.entity";
import { InvoiceNotFoundException } from "../../domain/exceptions/invoice.exceptions";
import type { InvoiceRepositoryInterface } from "../repository-interfaces/invoice.repository-interface";

export class GetInvoiceUseCase {
  constructor(private readonly invoices: InvoiceRepositoryInterface) {}

  async execute(invoiceId: string) {
    const props = await this.invoices.findInvoice(invoiceId);
    if (!props) throw new InvoiceNotFoundException(invoiceId);

    return new InvoiceEntity(props);
  }
}
```

```ts src/module/application/use-cases/pay-invoice.use-case.ts
import { InvoiceEntity } from "../../domain/entities/invoice.entity";
import { InvoiceNotFoundException } from "../../domain/exceptions/invoice.exceptions";
import type { InvoiceRepositoryInterface } from "../repository-interfaces/invoice.repository-interface";

export class PayInvoiceUseCase {
  constructor(private readonly invoices: InvoiceRepositoryInterface) {}

  async execute(invoiceId: string) {
    const props = await this.invoices.findInvoice(invoiceId);
    if (!props) throw new InvoiceNotFoundException(invoiceId);
    const paid = new InvoiceEntity(props).pay();
    await this.invoices.saveInvoice(paid);

    return paid;
  }
}
```

## scaffolds

```ejs src/<module>/application/repository-interfaces/<name>.repository-interface.ts
export interface <%= Name %>RepositoryInterface {}
```

## application-vocabulary

### folder-outside-vocabulary

```ts src/module/application/dto/invoice.dto.ts
export type InvoiceDto = { id: string };
```

```expect
- src/module/application/dto/invoice.dto.ts (archunit)
```

### wrong-suffix

```ts src/module/application/use-cases/list-invoices.ts
export class ListInvoicesUseCase {
  execute() {
    return [];
  }
}
```

```expect
- src/module/application/use-cases/list-invoices.ts (archunit)
```

### services-folder

```ts src/module/application/services/invoice.service.ts
export class InvoiceService {
  list() {
    return [];
  }
}
```

```expect
- src/module/application/services/invoice.service.ts (archunit)
```

## use-case-is-class-with-execute

### no-use-case-class

```ts src/module/application/use-cases/list-invoices.use-case.ts
export const listInvoices = () => [];
```

```expect
- src/module/application/use-cases/list-invoices.use-case.ts (archunit)
```

## repository-contract-is-interface

### no-interface

```ts src/module/application/repository-interfaces/invoice.repository-interface.ts
export type InvoiceRepositoryInterface = { listInvoices(): string[] };
```

```expect
- src/module/application/repository-interfaces/invoice.repository-interface.ts (archunit)
```

### prefixed-with-i

```ts src/module/application/repository-interfaces/invoice.repository-interface.ts
export interface IInvoiceRepository {
  listInvoices(): Promise<string[]>;
}
```

```expect
- src/module/application/repository-interfaces/invoice.repository-interface.ts (archunit)
```

## repository-method-naming

### fetch-verb

```ts src/module/application/repository-interfaces/invoice.repository-interface.ts
export interface InvoiceRepositoryInterface {
  fetchInvoices(): Promise<string[]>;
}
```

```expect
- src/module/application/repository-interfaces/invoice.repository-interface.ts (archunit)
```

### bare-verb

```ts src/module/application/repository-interfaces/invoice.repository-interface.ts
export interface InvoiceRepositoryInterface {
  list(): Promise<string[]>;
}
```

```expect
- src/module/application/repository-interfaces/invoice.repository-interface.ts (archunit)
```

### get-returns-null

```ts src/module/application/repository-interfaces/invoice.repository-interface.ts
export interface InvoiceRepositoryInterface {
  getInvoice(invoiceId: string): Promise<string | null>;
}
```

```expect
- src/module/application/repository-interfaces/invoice.repository-interface.ts (archunit)
```

### find-never-null

```ts src/module/application/repository-interfaces/invoice.repository-interface.ts
export interface InvoiceRepositoryInterface {
  findInvoice(invoiceId: string): Promise<string>;
}
```

```expect
- src/module/application/repository-interfaces/invoice.repository-interface.ts (archunit)
```

## use-case-depends-on-contracts

### depends-on-implementation

```ts src/module/application/use-cases/list-invoices.use-case.ts
import { InvoiceRepositoryImplementation } from "../../infrastructure/repository-implementations/invoice.repository-implementation";
export class ListInvoicesUseCase {
  constructor(private readonly invoices: InvoiceRepositoryImplementation) {}
  execute() {
    return this.invoices.listInvoices();
  }
}
```

```ts src/module/infrastructure/repository-implementations/invoice.repository-implementation.ts
export class InvoiceRepositoryImplementation {
  async listInvoices() {
    return [];
  }
}
```

```expect
- src/module/application/use-cases/list-invoices.use-case.ts (archunit)
```

### depends-on-adapter

```ts src/module/application/use-cases/list-invoices.use-case.ts
import type { HttpInvoiceAdapter } from "../../infrastructure/adapters/http-invoice.adapter";
export class ListInvoicesUseCase {
  constructor(private readonly api: HttpInvoiceAdapter) {}
  execute() {
    return this.api.listInvoices();
  }
}
```

```ts src/module/infrastructure/adapters/http-invoice.adapter.ts
export class HttpInvoiceAdapter {
  async listInvoices() {
    return [];
  }
}
```

```expect
- src/module/application/use-cases/list-invoices.use-case.ts (archunit)
```

## required-part-throws-in-domain

### use-case-throws-on-missing

```ts src/module/application/repository-interfaces/invoice-book.repository-interface.ts
export interface InvoiceBookRepositoryInterface {
  getInvoiceBook(): Promise<{ invoices: Array<{ id: string }> }>;
}
```

```ts src/module/application/use-cases/open-invoice.use-case.ts
import { InvoiceBookAggregate } from "../../domain/aggregates/invoice-book.aggregate";
import { InvoiceNotFoundException } from "../../domain/exceptions/invoice.exceptions";
import type { InvoiceBookRepositoryInterface } from "../repository-interfaces/invoice-book.repository-interface";

export class OpenInvoiceUseCase {
  constructor(private readonly books: InvoiceBookRepositoryInterface) {}
  async execute(invoiceId: string) {
    const book = InvoiceBookAggregate.from(await this.books.getInvoiceBook());
    const invoice = book.findInvoice(invoiceId);
    if (!invoice) throw new InvoiceNotFoundException(invoiceId);

    return invoice;
  }
}
```

```expect
- src/module/application/use-cases/open-invoice.use-case.ts (archunit)
```

## use-case-branches-on-no-closed-set

### use-case-branches-on-enum

```ts src/module/domain/schemas/invoice.schema.ts
import { z } from "zod";

export const InvoiceStatus = { Due: "due", Paid: "paid" } as const;

export const InvoiceSchema = z.object({ id: z.string(), status: z.enum(InvoiceStatus) });

export type InvoiceParams = z.infer<typeof InvoiceSchema>;
```

```ts src/module/application/repository-interfaces/invoice.repository-interface.ts
import type { InvoiceParams } from "../../domain/schemas/invoice.schema";

export interface InvoiceRepositoryInterface {
  getInvoice(id: string): Promise<InvoiceParams>;
  saveInvoice(invoice: InvoiceParams): Promise<void>;
}
```

```ts src/module/application/use-cases/pay-invoice.use-case.ts
import { InvoiceStatus } from "../../domain/schemas/invoice.schema";
import type { InvoiceRepositoryInterface } from "../repository-interfaces/invoice.repository-interface";

export class PayInvoiceUseCase {
  constructor(private readonly invoices: InvoiceRepositoryInterface) {}

  async execute(id: string): Promise<void> {
    const invoice = await this.invoices.getInvoice(id);

    if (invoice.status === InvoiceStatus.Paid) return;

    await this.invoices.saveInvoice({ ...invoice, status: InvoiceStatus.Paid });
  }
}
```

```expect
- src/module/application/use-cases/pay-invoice.use-case.ts (archunit)
```

## use-case-serves-one-request

### optional-input-picks-the-request

```ts src/module/application/repository-interfaces/account.repository-interface.ts
export interface AccountRepositoryInterface {
  chooseAccount(workspace: string, account: string): Promise<void>;
  releaseAccount(workspace: string): Promise<void>;
}
```

```ts src/module/application/use-cases/change-account.use-case.ts
import type { AccountRepositoryInterface } from "../repository-interfaces/account.repository-interface";

export class ChangeAccountUseCase {
  constructor(private readonly accounts: AccountRepositoryInterface) {}

  async execute({ workspace, account }: { workspace: string; account: string | null }): Promise<void> {
    if (account === null) return this.accounts.releaseAccount(workspace);

    await this.accounts.chooseAccount(workspace, account);
  }
}
```

```expect
- src/module/application/use-cases/change-account.use-case.ts (archunit)
```

### flag-picks-the-request

```ts src/module/application/repository-interfaces/invoice.repository-interface.ts
export interface InvoiceRepositoryInterface {
  closeInvoice(invoiceId: string): Promise<void>;
  archiveInvoice(invoiceId: string): Promise<void>;
}
```

```ts src/module/application/use-cases/close-invoice.use-case.ts
import type { InvoiceRepositoryInterface } from "../repository-interfaces/invoice.repository-interface";

export class CloseInvoiceUseCase {
  constructor(private readonly invoices: InvoiceRepositoryInterface) {}

  async execute(invoiceId: string, archive: boolean): Promise<void> {
    await this.invoices.closeInvoice(invoiceId);

    if (archive) await this.invoices.archiveInvoice(invoiceId);
  }
}
```

```expect
- src/module/application/use-cases/close-invoice.use-case.ts (archunit)
```

## application-imports-only-domain

### imports-infrastructure

```ts src/module/application/use-cases/list-invoices.use-case.ts
import { InvoiceRepositoryImplementation } from "../../infrastructure/repository-implementations/invoice.repository-implementation";
export class ListInvoicesUseCase {
  constructor(private repository = new InvoiceRepositoryImplementation()) {}
  execute() {
    return this.repository;
  }
}
```

```ts src/module/infrastructure/repository-implementations/invoice.repository-implementation.ts
export class InvoiceRepositoryImplementation {}
```

```expect
- src/module/application/use-cases/list-invoices.use-case.ts (fallow)
```

## no-framework-import

### imports-framework-package

```ts src/module/application/use-cases/list-invoices.use-case.ts
import express from "express";
export class ListInvoicesUseCase {
  execute() {
    return express;
  }
}
```

```expect
- src/module/application/use-cases/list-invoices.use-case.ts (oxlint)
```

## no-environment

### calls-environment

```ts src/module/application/use-cases/list-invoices.use-case.ts
export class ListInvoicesUseCase {
  execute() {
    return process.cwd();
  }
}
```

```expect
- src/module/application/use-cases/list-invoices.use-case.ts (fallow, oxlint)
```

## S13 · expressive-repository-verb

### vague-operation

```ts src/catalog/application/repository-interfaces/vacancies.ts
interface VacancyRepositoryInterface { get(shift: Shift, skills: Skill[]): Promise<QualifiedAvailableWorker[]>; }
```

```ts src/catalog/infrastructure/repository-implementations/vacancies.repository-implementation.ts
export class VacancyRepositoryImplementation implements VacancyRepositoryInterface {
  constructor(private readonly workers: WorkerRecord[]) {}

  async get(shift: Shift, skills: Skill[]) {
    return this.workers
      .filter(worker => worker.isAvailableDuring(shift) && skills.every(skill => worker.hasSkill(skill)))
      .sort((first, second) => first.overtimeHours - second.overtimeHours);
  }
}
```

```expect
yes
```

### reference

```ts src/catalog/application/repository-interfaces/vacancies.repository-interface.ts
export interface VacancyRepositoryInterface {
  rankEligibleWorkersByAvailability(shift: Shift, requiredSkills: Skill[]): Promise<RankedWorker[]>;
}
```

```ts src/catalog/application/use-cases/rank-candidates.use-case.ts
export class RankCandidatesUseCase {
  constructor(private readonly vacancies: VacancyRepositoryInterface) {}
  execute(shift: Shift) { return this.vacancies.rankEligibleWorkersByAvailability(shift, shift.requiredSkills); }
}
```

```expect
no
```

## S15 · consumer-shape

### field-copy

```ts src/catalog/application/use-cases/summary.ts
function execute(item: ItemEntity) { return { code: item.code, caption: item.name, count: item.stock }; }
```

```expect
yes
```

### reference

```ts src/catalog/application/use-cases/summary.ts
function execute(item: ItemEntity) { return item.summary(); }
```

```expect
no
```

## S18 · atomic-use-case

### unrelated-methods

```ts src/catalog/application/use-cases/items.ts
class ItemsUseCase { createItem(name: string) { return this.repo.create(name); } deleteInvoice(id: string) { return this.invoices.delete(id); } }
```

```expect
yes
```

### reference

```ts src/catalog/application/use-cases/items.ts
class CreateItemUseCase { execute(name: string) { return this.repo.create(name); } }
```

```expect
no
```

## S19 · use-case-hydration

### raw-props

```ts src/catalog/application/use-cases/read.ts
class ReadItemUseCase { async execute(id: string) { const props = await this.repo.readItemProps(id); return props; } }
```

```expect
yes
```

### reference

```ts src/catalog/application/use-cases/read.ts
class ReadItemUseCase { async execute(id: string) { const props = await this.repo.readItemProps(id); return ItemEntity.from(props); } }
```

```expect
no
```

## S32 · service-instead-of-object

### service-instead-of-object

```ts src/catalog/application/use-cases/reprint-edition.use-case.ts
import { EditionPolicyService } from "../../domain/services/edition-policy.service";
// EditionPolicyService reads only the edition's own fields: printed, sold and printings.
// ShelveEditionUseCase asks the same service the same two questions before shelving.
import type { EditionRepositoryInterface } from "../repository-interfaces/edition.repository-interface";

export class ReprintEditionUseCase {
  constructor(private readonly editions: EditionRepositoryInterface, private readonly policy: EditionPolicyService) {}

  async execute(isbn: string): Promise<void> {
    const edition = await this.editions.findEdition(isbn);
    const copiesLeft = this.policy.copiesLeft(edition);
    const outOfPrint = this.policy.isOutOfPrint(edition);

    if (outOfPrint) return;
    if (copiesLeft < 10 && this.policy.isSelling(edition)) await this.editions.markForReprint(isbn);
  }
}
```

```expect
yes
```

### object-owns-the-rule

```ts src/catalog/application/use-cases/reprint-edition.use-case.ts
import type { EditionRepositoryInterface } from "../repository-interfaces/edition.repository-interface";

export class ReprintEditionUseCase {
  constructor(private readonly editions: EditionRepositoryInterface) {}

  async execute(isbn: string): Promise<void> {
    const edition = await this.editions.findEdition(isbn);

    if (edition.needsReprint()) await this.editions.markForReprint(isbn);
  }
}
```

```expect
no
```

## S25 · policy-branch-in-use-case

### discount-in-use-case

```ts src/catalog/application/use-cases/price.ts
class PriceItemUseCase { async execute(id: string) { const item = ItemEntity.from(await this.repo.getItem(id)); if (item.stock > 100 && item.category === "bulk") return item.price * 0.9; return item.price; } }
```

```expect
yes
```

### request-read-from-input

```ts src/catalog/application/use-cases/change-account.ts
class ChangeAccountUseCase { async execute({ workspace, account }: { workspace: string; account: string | null }) { if (account === null) return this.accounts.releaseAccount(workspace); await this.accounts.chooseAccount(workspace, account); } }
```

```expect
yes
```

### reference

```ts src/catalog/application/use-cases/price.ts
class PriceItemUseCase { async execute(id: string) { const item = ItemEntity.from(await this.repo.getItem(id)); if (item.needsPricing()) await this.repo.savePrice(id, item.listPrice()); return item.price(); } }
```

```expect
no
```

## S33 · technology-in-the-core

### provider-in-use-case

```ts src/catalog/application/use-cases/connect-github.use-case.ts
class ConnectGithubUseCase { async execute({ workspace, oauthCode }: { workspace: string; oauthCode: string }) { const githubInstallation = await this.github.exchangeOauthCode(oauthCode); await this.connections.saveGithubInstallation({ workspace, githubInstallation }); } }
```

```expect
yes
```

### reference

```ts src/catalog/application/use-cases/choose-code-account.use-case.ts
class ChooseCodeAccountUseCase { async execute({ workspace, account }: { workspace: string; account: string }) { const chosen = WorkspaceEntity.from(await this.workspaces.getWorkspace(workspace)).choose(account); await this.workspaces.saveWorkspace(chosen); } }
```

```expect
no
```
