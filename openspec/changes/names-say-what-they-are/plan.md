---
name: names-say-what-they-are
description: Identifiers are whole words, schema-inferred types end in Params, adapter responses end in Response, and domain members read as what the object does; the factory is renamed to match.
created_at: 2026-11-29
created_by: Edgar
schema: clean-cli
---

# Names say what they are

## Goal

A reader knows what a name is without opening its file. No identifier is shorter than three characters except `i`, `j` and `id`. A decision model flags abbreviations. Every type inferred from a schema ends in `Params`, and every type an adapter interface returns ends in `Response`. The decision model also checks that an entity's, aggregate's or value object's public members read as what the real thing does or is. The factory follows all of these.

## Findings

- In the session the person showed `p` and `from`/`to` in `audit-finding.schema.ts`, and `(a, b)` in `byRange` in `audit.use-case.ts`, and asked that a name of one or two characters, or an abbreviation, never be written except `i`/`j` in a loop, and that it be "heavily penalised, deterministically or with the decision model". Source: capture 20261129-120647, 09:38–10:09, frames 976 and 381.
- The person asked that every inferred type end in `Params` "with rules" (`WriteRequestParams`, `ReleaseWorkOrderParams`), and that adapter-interface types end in `Response`. Source: capture, 15:36–16:15 and 27:12–27:34.
- The person read `touched` and `summary` on `AuditLedgerEntity` and asked for `isTouched` and a verb such as `generateSummary`, so that the object reads like a dog that walks: "this has to be set in stone in the rules and the skill, and the decision judge should stand over it with a whip". Source: capture, 08:29–09:30.
- The factory declares 237 identifiers of one or two characters other than `i`/`j`, by a rough grep of `const`/`let` declarations, arrow parameters and schema fields. Source: `grep -rnoE` over `factory/`, 2026-11-29.
- 115 types in `factory/` come from `z.infer`, `z.input` or `z.output` and none ends in `Params`: audit 9, change-control 13, engineering 10, floor 10, inspection 31, maintenance 12, planning 6, shared 22, standardization 2. Most end in `Props`. Source: grep of `export type X = z.infer`, 2026-11-29.
- None of the 59 non-interface types under `factory/*/infrastructure/adapter-interfaces` ends in `Response`. Source: grep, 2026-11-29.
- oxlint 1.93, already a dependency, reports `eslint(id-length)` for one-letter names when run with `-D id-length`. Source: `pnpm exec oxlint -A all -D id-length` on a scratch file, 2026-11-29.
- The rubric's questions cannot name product vocabulary such as `order`, `invoice` or `payment`. Source: `schemas/shared/cores/clean-core/review/RUBRIC.md`, header, 2026-11-29.
- The scaffolds and examples name inferred types `InvoiceProps` (55 times) and `InvoiceBookProps` (15), so the examples change with the rule. Source: grep over `schemas/**/*.md`, 2026-11-29.

## Decisions

- `id` is allowed as the identity of an entity besides `i` and `j`. Allowing every two-letter English word (`to`, `at`, `of`) was discarded, because the person asked for no name of two characters. `from`/`to` become `firstLine`/`lastLine`. The person approved keeping `id`. @by:person
- `identifiers-are-words` runs oxlint's `id-length` with `min: 3` and exceptions `i`, `j` and `id`, over the core and the framework. A hand-written regex was discarded because it misses destructuring and parameters. @by:agent
- Abbreviations go to a decision-model rubric row (S29), because no list of abbreviations is complete. @by:agent
- `Props` becomes `Params` everywhere, the scaffolds included. The constructor parameter stays `props`. @by:agent
- Members reading as behaviour go to rubric row S30, judged per domain file. @by:agent

## Open questions

## Architecture decisions

### Decision: names-say-what-they-are · A name says what it is without opening its file

@adds @area:product @topic:naming @applies:domain,application,infrastructure,framework @enforced:identifiers-are-words,inferred-type-ends-in-params,adapter-response-ends-in-response,S29,S30 @by:person

An identifier SHALL spell whole words and be at least three characters long, except `i`, `j` and `id`. A type inferred from a schema SHALL end in `Params`, and a type an adapter interface returns SHALL end in `Response`. The public members of a domain object SHALL read as what the real thing does (a verb) or is (`is`, `has`, `can`, or a noun for what it holds).

**Why** Short and abbreviated names, `Props`-for-everything and members such as `touched` made the factory's own code unreadable to the person who reviews it (capture 20261129-120647).

**Alternatives** Leave naming to review: discarded, because it was already there and was skipped.

**Consequences** Every project's names change when it installs the release: doctor reports the new rules as `outdated` and offers an `adapt-to-rules` change.

## Procedures

## Screens

## Phases

### Phase 1: The rules and the rubric exist

**Seams**

```ts
// schemas/shared/cores/clean-core/workstreams/modules/modules.rules.ts
{ id: "identifiers-are-words" } // oxlint id-length { min: 3, exceptions: ["i", "j", "id"] }
// schemas/shared/cores/clean-core/workstreams/app-domain/domain.rules.ts
{ id: "inferred-type-ends-in-params" }
// schemas/shared/cores/clean-core/workstreams/infrastructure/infrastructure.rules.ts
{ id: "adapter-response-ends-in-response" }
```

**Tests**

- The generated suites of `modules`, `domain` and `infrastructure` run the new cases `one-letter-parameter`, `two-letter-schema-field`, `inferred-type-props`, `inferred-type-bare-name` and `adapter-returns-record`, and the reference module of each layer keeps every rule.
- The rubric evidence records S29 (`abbreviated-names` yes, `spelled-names` no) and S30 (`state-named-as-noun` yes, `members-read-as-acts` no).

- [ ] modules: write `identifiers-are-words` in `modules.rules.ts`, running oxlint `id-length` with `min: 3` and exceptions `i`, `j`, `id` over the configured core and framework folders
- [ ] modules: write the cases `one-letter-parameter` and `two-letter-schema-field` under `## identifiers-are-words` in `modules.examples.md`, each with its `expect` block
- [ ] app-domain: write `inferred-type-ends-in-params` in `domain.rules.ts`: an exported type whose right side is `z.infer`, `z.input` or `z.output` ends in `Params`
- [ ] app-domain: write the cases `inferred-type-props` and `inferred-type-bare-name` under `## inferred-type-ends-in-params` in `domain.examples.md`
- [ ] infrastructure: write `adapter-response-ends-in-response` in `infrastructure.rules.ts`: a type or schema exported from `adapter-interfaces` and used as a method's return ends in `Response` (`ResponseSchema` for the schema)
- [ ] infrastructure: write the case `adapter-returns-record` under `## adapter-response-ends-in-response` in `infrastructure.examples.md`
- [ ] app-domain: rename `Props` to `Params` in every scaffold and example of `schemas/shared/cores/clean-core/workstreams/**/*.examples.md`, `schemas/clean-react/workstreams/react-framework/*.examples.md` and the reference modules, so every reference keeps the new rules
- [ ] infrastructure: rename the adapter-interface record types to `…Response` in `infrastructure.examples.md` and `adapters.examples.md`
- [ ] modules: add row S29 to `schemas/shared/cores/clean-core/review/RUBRIC.md` with the question in the modules delta, layers `domain, application, infrastructure, framework`
- [ ] modules: write the cases `S29 · abbreviated-names` (expect yes) and `S29 · spelled-names` (expect no) in `modules.examples.md`
- [ ] app-domain: add row S30 to `RUBRIC.md`: "Read only the names of the public members of this entity, aggregate or value object. Does any of them fail to say what the real thing does or is: a verb for an action, is/has/can for a state, a noun for what it holds?", layers `domain/entities, domain/aggregates, domain/value-objects`
- [ ] app-domain: write the cases `S30 · state-named-as-noun` (a `touched` getter and a `summary()` that builds text, expect yes) and `S30 · members-read-as-acts` (expect no) in `domain.examples.md`
- [ ] modules: run `pnpm run factory:dev gauge make` and `pnpm run factory:dev expect modules`, `expect domain` and `expect infrastructure`, and read the recorded diff: each new case names its intended file and tool
- [ ] modules: record the rubric evidence with `pnpm run factory:dev expect modules --case S29/abbreviated-names --changed` and the three other cases, and check each confidence is 95 % or more
- [ ] app-domain: teach the three rules and S29/S30 in the `app-domain`, `infrastructure` and `modules` skills (`SKILL.md`), one sentence each with its slug
- [ ] modules: verify the phase: `pnpm run test -- schemas/shared/cores/clean-core`

### Phase 2: The factory's types end in Params and Response

**Seams**

```ts
// e.g. factory/change-control/domain/schemas/write-request.schema.ts
export type WriteRequestParams = z.infer<typeof WriteRequestSchema>;
// e.g. factory/change-control/infrastructure/adapter-interfaces/write-boundary.adapter-interface.ts
export const WriteBoundaryRecordResponseSchema: z.ZodObject<…>;
export type WriteBoundaryRecordResponse = z.infer<typeof WriteBoundaryRecordResponseSchema>;
```

**Tests**

- No new suite: `pnpm run factory:dev line check` keeps `inferred-type-ends-in-params` and `adapter-response-ends-in-response` on every module.

- [ ] app-domain: rename the 9 inferred types of `factory/audit` to `…Params`, with their imports
- [ ] app-domain: rename the 13 inferred types of `factory/change-control` to `…Params`
- [ ] app-domain: rename the 10 inferred types of `factory/engineering` to `…Params`
- [ ] app-domain: rename the 10 inferred types of `factory/floor` to `…Params`
- [ ] app-domain: rename the 31 inferred types of `factory/inspection` to `…Params`
- [ ] app-domain: rename the 12 inferred types of `factory/maintenance` to `…Params`
- [ ] app-domain: rename the 6 inferred types of `factory/planning` to `…Params`
- [ ] app-domain: rename the 22 inferred types of `factory/shared` to `…Params`, `factory/sdk.ts`'s re-exports included
- [ ] app-domain: rename the 2 inferred types of `factory/standardization` to `…Params`
- [ ] infrastructure: rename every type and schema returned by a method of `factory/*/infrastructure/adapter-interfaces/*.ts` and `factory/shared/infrastructure/adapter-interfaces/*.ts` to `…Response` / `…ResponseSchema`
- [ ] modules: update the imports of `schemas/**`, `packages/**` and `test/**` that name a renamed type exported by `factory/sdk.ts`
- [ ] modules: verify the phase: `pnpm run factory:dev line check`

### Phase 3: The factory's names are words

**Seams**

```ts
// no new signature
```

**Tests**

- No new suite: `identifiers-are-words` keeps on every module and rubric rows S29 and S30 raise no warning in `pnpm run factory:dev line audit`.

- [ ] app-domain: in `factory/audit/domain/schemas/audit-finding.schema.ts`, rename `p` to `probability`, `from` to `firstLine` and `to` to `lastLine`, with every reader
- [ ] app-domain: in `factory/audit/application/use-cases/audit.use-case.ts`, rename `byRange`'s `(a, b)` to `(first, second)`
- [ ] app-domain: in `factory/audit/domain/entities/audit-ledger.entity.ts`, rename `touched` to `isTouched` and the summary method to `generateSummary`, with every caller
- [ ] app-domain: fix every `identifiers-are-words` finding in `factory/audit`
- [ ] app-domain: fix every `identifiers-are-words` finding in `factory/change-control`
- [ ] app-domain: fix every `identifiers-are-words` finding in `factory/engineering`
- [ ] app-domain: fix every `identifiers-are-words` finding in `factory/floor`
- [ ] app-domain: fix every `identifiers-are-words` finding in `factory/inspection`
- [ ] app-domain: fix every `identifiers-are-words` finding in `factory/maintenance`
- [ ] app-domain: fix every `identifiers-are-words` finding in `factory/planning`
- [ ] app-domain: fix every `identifiers-are-words` finding in `factory/shared`
- [ ] app-domain: fix every `identifiers-are-words` finding in `factory/standardization` and in `factory/*.ts`
- [ ] app-domain: run `pnpm run factory:dev line audit` with the key set, and correct or justify under Feedback every S29 and S30 warning
- [ ] modules: verify the phase: `pnpm run check`

## Feedback

- `factory-runs-on-its-last-release`, 2026-11-29: Edgar approved this plan on 2026-11-29. `approved_at` is held back until release 1.0.1 is installed, because release 1.0.0 generates tests from every ready change and its completion gate held the first change to this change's scenarios. Restore `approved_at: 2026-11-29` when this change starts.

## Next step

Implement every phase in order, after the changes before it in the implementation order.
