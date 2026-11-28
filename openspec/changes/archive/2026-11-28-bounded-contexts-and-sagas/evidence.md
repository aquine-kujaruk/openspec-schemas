---
change: bounded-contexts-and-sagas
verdict: verified
digest: 3d738c2cb4ba425cac2014a08eab882ca663450861963bb0bf632361347c6bbd
---

# Evidence of bounded-contexts-and-sagas

## Scenarios

| Use case | Requirement | Scenario | Result |
| --- | --- | --- | --- |
| architecture/acceptance | acceptance-test-targets-use-case · acceptance tests target an existing use case | `steps-without-use-case` breaks acceptance-test-targets-use-case | passed |
| architecture/acceptance | acceptance-test-targets-use-case · acceptance tests target an existing use case | `steps-without-spec` breaks acceptance-test-targets-use-case | passed |
| architecture/acceptance | acceptance-test-targets-use-case · acceptance tests target an existing use case | `hand-written-test` breaks acceptance-test-targets-use-case | passed |
| architecture/acceptance | acceptance-test-targets-use-case · acceptance tests target an existing use case | `test-outside-module-folder` breaks acceptance-test-targets-use-case | passed |
| architecture/acceptance | acceptance-test-targets-use-case · acceptance tests target an existing use case | `helper-outside-repositories` breaks acceptance-test-targets-use-case | passed |
| architecture/acceptance | acceptance-repository-is-a-repository · acceptance repositories are repositories of their module | `repository-without-interface` breaks acceptance-repository-is-a-repository | passed |
| architecture/acceptance | acceptance-repository-is-a-repository · acceptance repositories are repositories of their module | `repository-with-constructor-args` breaks acceptance-repository-is-a-repository | passed |
| architecture/acceptance | acceptance-repository-is-a-repository · acceptance repositories are repositories of their module | `repository-misnamed` breaks acceptance-repository-is-a-repository | passed |
| architecture/acceptance | acceptance-throws-domain-exceptions · acceptance throws no raw error | `steps-throw-raw-error` breaks acceptance-throws-domain-exceptions | passed |
| architecture/acceptance | acceptance-throws-domain-exceptions · acceptance throws no raw error | `repository-throws-foreign-exception` breaks acceptance-throws-domain-exceptions | passed |
| architecture/acceptance | A reference module satisfies the acceptance rules | `reference` breaks no rule | passed |
| architecture/acceptance | Recorded rubric judgements | rubric S07 / untested-operation is yes | passed |
| architecture/acceptance | Recorded rubric judgements | rubric S07 / reference is no | passed |
| architecture/adapters | infrastructure-vocabulary · adapter files are named by their suffix | `wrong-suffix` breaks infrastructure-vocabulary | passed |
| architecture/adapters | adapter-imports-no-domain-schema · adapters import no domain schema | `imports-domain-schema` breaks adapter-imports-no-domain-schema | passed |
| architecture/adapters | infrastructure-imports-only-core · adapters import only infrastructure, application and domain | `imports-entry` breaks infrastructure-imports-only-core | passed |
| architecture/adapters | no-framework-import · adapters import no framework package | `imports-framework-package` breaks no-framework-import | passed |
| architecture/adapters | infrastructure-names-the-role · adapters are named by their role | `class-named-helper` breaks infrastructure-names-the-role | passed |
| architecture/adapters | infrastructure-names-the-role · adapters are named by their role | `file-named-util` breaks infrastructure-names-the-role | passed |
| architecture/adapters | infrastructure-throws-domain-exceptions · adapters throw only domain exceptions | `throws-raw-error` breaks infrastructure-throws-domain-exceptions | passed |
| architecture/adapters | infrastructure-throws-domain-exceptions · adapters throw only domain exceptions | `throws-own-exception-class` breaks infrastructure-throws-domain-exceptions | passed |
| architecture/adapters | infrastructure-throws-domain-exceptions · adapters throw only domain exceptions | `throws-without-cause` breaks infrastructure-throws-domain-exceptions | passed |
| architecture/adapters | infrastructure-throws-domain-exceptions · adapters throw only domain exceptions | `throws-shared-exception` breaks infrastructure-throws-domain-exceptions | passed |
| architecture/adapters | A reference module satisfies the whole layer | `reference` breaks no rule | passed |
| architecture/adapters | adapter-wraps-external-system · adapters wrap something outside the code | `adapter-forwards-callback` breaks adapter-wraps-external-system | passed |
| architecture/adapters | adapter-interface-paired · adapters implement every adapter interface | `adapter-interface-without-adapter` breaks adapter-interface-paired | passed |
| architecture/adapters | adapter-interface-paired · adapters implement every adapter interface | `adapter-interface-exports-class` breaks adapter-interface-paired | passed |
| architecture/adapters | adapter-interface-paired · adapters implement every adapter interface | `adapter-interface-declares-port` breaks adapter-interface-paired | passed |
| architecture/adapters | adapter-implements-interface · resource adapters implement an adapter interface | `adapter-without-interface` breaks adapter-implements-interface | passed |
| architecture/adapters | adapter-implements-interface · resource adapters implement an adapter interface | `implements-other-module-interface` breaks adapter-implements-interface | passed |
| architecture/adapters | adapter-is-a-class · an adapter is a class | `adapter-as-function` breaks adapter-is-a-class | passed |
| architecture/controllers | controllers-vocabulary · a module's framework holds controllers and sagas | `file-outside-controllers` breaks controllers-vocabulary | passed |
| architecture/controllers | controllers-vocabulary · a module's framework holds controllers and sagas | `saga-outside-sagas` breaks controllers-vocabulary | passed |
| architecture/controllers | cli-commands-are-noun-verb · a CLI command names its resource, then the verb | `flat-verb-command` breaks cli-commands-are-noun-verb | passed |
| architecture/controllers | controller-composes-its-module · a controller builds its module and reaches no other module | `controller-imports-other-module` breaks controller-composes-its-module | passed |
| architecture/controllers | controller-composes-its-module · a controller builds its module and reaches no other module | `controller-delegates-composition` breaks controller-composes-its-module | passed |
| architecture/controllers | controller-method-per-use-case · a controller exposes one public method per use case | `two-methods-one-use-case` breaks controller-method-per-use-case | passed |
| architecture/controllers | controller-method-per-use-case · a controller exposes one public method per use case | `use-case-without-method` breaks controller-method-per-use-case | passed |
| architecture/controllers | saga-orchestrates-use-cases · a saga orchestrates use cases and touches no resource | `saga-imports-adapter` breaks saga-orchestrates-use-cases | passed |
| architecture/controllers | saga-orchestrates-use-cases · a saga orchestrates use cases and touches no resource | `saga-imports-other-module` breaks saga-orchestrates-use-cases | passed |
| architecture/handlers | handler-enters-one-transport · a handler is a backend's entry for one transport | `handler-calls-use-case` breaks handler-enters-one-transport | passed |
| architecture/handlers | handler-enters-one-transport · a handler is a backend's entry for one transport | `handler-without-router` breaks handler-enters-one-transport | passed |
| architecture/handlers | route-table-is-typed · a route names a controller and one of its static methods | `route-names-method-by-string` breaks route-table-is-typed | passed |
| architecture/handlers | controller-methods-are-static · a backend controller exposes static methods | `instance-method-controller` breaks controller-methods-are-static | passed |
| architecture/infrastructure | infrastructure-vocabulary · infrastructure folders form a closed vocabulary | `folder-outside-vocabulary` breaks infrastructure-vocabulary | passed |
| architecture/infrastructure | infrastructure-vocabulary · infrastructure folders form a closed vocabulary | `wrong-suffix` breaks infrastructure-vocabulary | passed |
| architecture/infrastructure | infrastructure-vocabulary · infrastructure folders form a closed vocabulary | `emergent-wrong-suffix` breaks infrastructure-vocabulary | passed |
| architecture/infrastructure | repository-implements-interface · infrastructure repositories implement their interface | `no-implements` breaks repository-implements-interface | passed |
| architecture/infrastructure | repository-implements-interface · infrastructure repositories implement their interface | `extends-base-without-interface` breaks repository-implements-interface | passed |
| architecture/infrastructure | repository-implements-interface · infrastructure repositories implement their interface | `named-by-technology` breaks repository-implements-interface | passed |
| architecture/infrastructure | infrastructure-imports-only-core · infrastructure imports only application and domain | `imports-entry` breaks infrastructure-imports-only-core | passed |
| architecture/infrastructure | infrastructure-imports-only-core · infrastructure imports only application and domain | `imports-adapter` breaks infrastructure-imports-only-core | passed |
| architecture/infrastructure | no-framework-import · infrastructure files import no framework package | `imports-framework-package` breaks no-framework-import | passed |
| architecture/infrastructure | only-adapters-touch-environment · infrastructure adapters alone talk to the environment | `uses-platform-global` breaks only-adapters-touch-environment | passed |
| architecture/infrastructure | repository-never-news-adapter · infrastructure repositories construct no adapter | `news-adapter-in-default` breaks repository-never-news-adapter | passed |
| architecture/infrastructure | repository-never-news-adapter · infrastructure repositories construct no adapter | `news-adapter-in-method` breaks repository-never-news-adapter | passed |
| architecture/infrastructure | infrastructure-names-the-role · infrastructure names every object by its role | `class-named-helper` breaks infrastructure-names-the-role | passed |
| architecture/infrastructure | infrastructure-names-the-role · infrastructure names every object by its role | `file-named-util` breaks infrastructure-names-the-role | passed |
| architecture/infrastructure | infrastructure-throws-domain-exceptions · infrastructure throws only domain exceptions | `throws-raw-error` breaks infrastructure-throws-domain-exceptions | passed |
| architecture/infrastructure | infrastructure-throws-domain-exceptions · infrastructure throws only domain exceptions | `throws-own-exception-class` breaks infrastructure-throws-domain-exceptions | passed |
| architecture/infrastructure | infrastructure-throws-domain-exceptions · infrastructure throws only domain exceptions | `throws-without-cause` breaks infrastructure-throws-domain-exceptions | passed |
| architecture/infrastructure | infrastructure-throws-domain-exceptions · infrastructure throws only domain exceptions | `throws-shared-exception` breaks infrastructure-throws-domain-exceptions | passed |
| architecture/infrastructure | A reference module satisfies the whole layer | `reference` breaks no rule | passed |
| architecture/infrastructure | repository-returns-records · infrastructure repositories return records, not domain objects | `repository-builds-entity` breaks repository-returns-records | passed |
| architecture/infrastructure | repository-returns-records · infrastructure repositories return records, not domain objects | `repository-imports-entity` breaks repository-returns-records | passed |
| architecture/infrastructure | repository-depends-on-adapter-interface · infrastructure repositories receive their adapters typed by the adapter interface | `typed-by-adapter-class` breaks repository-depends-on-adapter-interface | passed |
| architecture/infrastructure | repository-depends-on-adapter-interface · infrastructure repositories receive their adapters typed by the adapter interface | `imports-adapter-file` breaks repository-depends-on-adapter-interface | passed |
| architecture/infrastructure | repository-depends-on-adapter-interface · infrastructure repositories receive their adapters typed by the adapter interface | `imports-adapter-with-extension` breaks repository-depends-on-adapter-interface | passed |
| architecture/infrastructure | repository-depends-on-adapter-interface · infrastructure repositories receive their adapters typed by the adapter interface | `typed-by-port` breaks repository-depends-on-adapter-interface | passed |
| architecture/infrastructure | repository-parses-nothing · an adapter parses what it returns | `repository-parses-adapter-output` breaks repository-parses-nothing | passed |
| architecture/infrastructure | Recorded rubric judgements | rubric S05 / domain-return is yes | passed |
| architecture/infrastructure | Recorded rubric judgements | rubric S05 / reference is no | passed |
| architecture/infrastructure | Recorded rubric judgements | rubric S10 / unparsed-record is yes | passed |
| architecture/infrastructure | Recorded rubric judgements | rubric S10 / reference is no | passed |
| architecture/infrastructure | Recorded rubric judgements | rubric S14 / three-resource-clients is yes | passed |
| architecture/infrastructure | Recorded rubric judgements | rubric S14 / reference is no | passed |
| architecture/lambda | lambda-handler-exports-handler · a Lambda module's handler is its function's entry | `handler-default-export` breaks lambda-handler-exports-handler | passed |
| architecture/lambda | lambda-routes-know-their-source · a Lambda route says whether it serves an API request or a domain event | `route-without-source` breaks lambda-routes-know-their-source | passed |
| architecture/linting | The architecture pipeline fails on any violation | A clean product | passed |
| architecture/linting | The architecture pipeline fails on any violation | One violation anywhere | passed |
| architecture/linting | A layer can be checked alone | Checking one layer of one module | passed |
| architecture/linting | A layer can be checked alone | Unknown layer | passed |
| architecture/linting | Linter tests are generated from the layer specs | A rule gains a counterexample in its spec | passed |
| architecture/linting | Linter tests are generated from the layer specs | Stale generated tests | passed |
| architecture/linting | Files that carry markup are checked like any other source file | the rule `no-environment` broken in `src/billing/domain/entities/invoice.entity.ts` is reported | passed |
| architecture/linting | Files that carry markup are checked like any other source file | the rule `no-environment` broken in `src/billing/domain/entities/invoice.entity.tsx` is reported | passed |
| factory/audit/audit | review-apart-from-verdict · review exits zero and runs after the deterministic tools | the review prints `0` warnings and exits zero | passed |
| factory/audit/audit | review-apart-from-verdict · review exits zero and runs after the deterministic tools | the review prints `3` warnings and exits zero | passed |
| factory/audit/audit | review-needs-configured-key · review refuses to run without the configured key | a `present` key leads to `the model is called and warnings print` | passed |
| factory/audit/audit | review-needs-configured-key · review refuses to run without the configured key | a `absent` key leads to `the variable's name prints and status is 2` | passed |
| factory/audit/audit | review-scopes-touched-files · review judges only the files touched since its last pass | `2` touched files after `none` are judged | passed |
| factory/audit/audit | review-scopes-touched-files · review judges only the files touched since its last pass | `2` touched files after `recorded` are judged | passed |
| factory/audit/audit | review-scopes-touched-files · review judges only the files touched since its last pass | `0` touched files after `recorded` are judged | passed |
| factory/audit/audit | review-scopes-touched-files · review judges only the files touched since its last pass | `0` touched files after `recorded under another rubric` are judged | passed |
| factory/audit/audit | review-narrows-to-lines · review narrows every finding from files to lines | a row found in `one method` is reported as `1` ranges | passed |
| factory/audit/audit | review-narrows-to-lines · review narrows every finding from files to lines | a row found in `two methods` is reported as `2` ranges | passed |
| factory/audit/audit | review-narrows-to-lines · review narrows every finding from files to lines | a row found in `the whole class header` is reported as `1` ranges | passed |
| factory/audit/audit | review-finding-names-row-and-certainty · every review warning names its row, certainty, file and lines | probability `0.93` against threshold `0.85` prints `S09 p=0.93 at the file and lines of the span` | passed |
| factory/audit/audit | review-finding-names-row-and-certainty · every review warning names its row, certainty, file and lines | probability `0.60` against threshold `0.85` prints `nothing` | passed |
| factory/audit/audit | review-finding-names-row-and-certainty · every review warning names its row, certainty, file and lines | probability `0.85` against threshold `0.85` prints `S05 p=0.85 at the file and lines of the span` | passed |
| factory/audit/audit | review-rows-are-generic · rubric questions name no product | the row `S09` worded as `this domain file names a technology, library or provider` is `accepted` | passed |
| factory/audit/audit | review-rows-are-generic · rubric questions name no product | the row `S09` worded as `this domain file names the payment provider of the product` is `rejected` | passed |
| factory/audit/audit | review-asks-core-and-schema-rows · review asks the rows of the core and the rows of the schema | a product of `clean-cli` is asked the rows `S05, S06` | passed |
| factory/audit/audit | review-asks-core-and-schema-rows · review asks the rows of the core and the rows of the schema | a product of `clean-react` is asked the rows `S05, S06, S01, S02` | passed |
| factory/audit/audit | review-judges-declared-modules · review judges the modules the product declares | modules declared at `factory/*` judge `3` of `3` files | passed |
| factory/audit/audit | review-judges-declared-modules · review judges the modules the product declares | modules declared at `src/*` judge `3` of `3` files | passed |
| factory/audit/audit | review-reports-incomplete · a review that judged nothing or skipped a row says so | `3` selected files and `0` rejected rows leave the review `complete` | passed |
| factory/audit/audit | review-reports-incomplete · a review that judged nothing or skipped a row says so | `0` selected files and `0` rejected rows leave the review `incomplete: no core file selected` | passed |
| factory/audit/audit | review-reports-incomplete · a review that judged nothing or skipped a row says so | `3` selected files and `1` rejected rows leave the review `incomplete: a row was rejected` | passed |
| factory/audit/audit | review-reports-incomplete · a review that judged nothing or skipped a row says so | `3` selected files and `0` rejected rows leave the review `incomplete: the model failed` | passed |
| factory/audit/audit | review-inventories-domain-entities · a bounded context with a domain has an entity | deleting the last entity raises an inventory warning | passed |
| factory/audit/audit | review-proposes-domain-service-owner · an ownership warning proposes a domain object | a domain service refers to its owner in the context | passed |
| factory/change-control/authorize-write | Product code is writable only while a change is in implementation | writing `src/orders/domain/order.entity.ts` with `0` change(s) in implementation is `refused` | passed |
| factory/change-control/authorize-write | Product code is writable only while a change is in implementation | writing `src/orders/domain/order.entity.ts` with `1` change(s) in implementation is `allowed` | passed |
| factory/change-control/authorize-write | Product code is writable only while a change is in implementation | writing `test/acceptance/orders/orders.steps.ts` with `0` change(s) in implementation is `refused` | passed |
| factory/change-control/authorize-write | Product code is writable only while a change is in implementation | writing `test/acceptance/orders/orders.steps.ts` with `1` change(s) in implementation is `allowed` | passed |
| factory/change-control/authorize-write | Product code is writable only while a change is in implementation | writing `README.md` with `0` change(s) in implementation is `allowed` | passed |
| factory/change-control/authorize-write | A refused write says how to proceed | a refused write to `src/orders/domain/order.entity.ts` names the `plan` phase | passed |
| factory/change-control/authorize-write | An agent never writes the harness | writing `factory.config.ts` is refused as `factory configuration` | passed |
| factory/change-control/authorize-write | An agent never writes the harness | writing `test/acceptance/orders/list-orders.feature.test.ts` is refused as `generated tests` | passed |
| factory/change-control/authorize-write | An agent never writes the harness | writing `openspec/schemas/clean-cli/schema.yaml` is refused as `installed schemas` | passed |
| factory/change-control/authorize-write | An agent never writes the harness | writing `openspec/specs/orders/list-orders/spec.md` is refused as `consolidated specs` | passed |
| factory/change-control/authorize-write | An agent never writes the harness | writing `openspec/adr/product/money.md` is refused as `consolidated decisions` | passed |
| factory/change-control/authorize-write | An agent never writes the harness | writing `openspec/runbooks/diagnose/logs.md` is refused as `consolidated procedures` | passed |
| factory/change-control/authorize-write | An agent never writes the harness | writing `openspec/changes/archive/2026-11-13-add-orders/plan.md` is refused as `archived changes` | passed |
| factory/change-control/authorize-write | An agent never writes the harness | writing `.claude/settings.json` is refused as `agent guards` | passed |
| factory/change-control/authorize-write | An agent never writes the harness | writing `.agents/skills/plan/SKILL.md` is refused as `agent skills` | passed |
| factory/change-control/authorize-write | An agent never writes the harness | writing `node_modules/factory/factory/main.js` is refused as `installed command` | passed |
| factory/change-control/authorize-write | A write that touches several files is refused when any of them is | one write touching `src/orders/domain/order.entity.ts, src/orders/index.ts` is `allowed` | passed |
| factory/change-control/authorize-write | A write that touches several files is refused when any of them is | one write touching `src/orders/domain/order.entity.ts, factory.config.ts` is `refused` | passed |
| factory/change-control/authorize-write | A write that touches several files is refused when any of them is | one write touching `README.md, src/orders/domain/order.entity.ts` is `refused` | passed |
| factory/change-control/authorize-write | A change's own artifacts are writable while it is active | writing `openspec/changes/add-orders/plan.md` of the active change `add-orders` is `allowed` | passed |
| factory/change-control/authorize-write | A change's own artifacts are writable while it is active | writing `openspec/changes/add-orders/specs/orders/list-orders/spec.md` of the active change `add-orders` is `allowed` | passed |
| factory/change-control/authorize-write | A change's own artifacts are writable while it is active | writing `openspec/changes/add-orders/plan.md` of the active change `add-orders` is `allowed` #2 | passed |
| factory/change-control/authorize-write | Product code opens only to a change whose schema builds it | with a `clean-cli` change in implementation, writing `src/orders/domain/order.entity.ts` is `allowed` | passed |
| factory/change-control/authorize-write | Product code opens only to a change whose schema builds it | with a `spec-plan` change in implementation, writing `src/orders/domain/order.entity.ts` is `refused` | passed |
| factory/change-control/authorize-write | Product code opens only to a change whose schema builds it | with a `spec-plan` change in implementation, writing `docs/outage.md` is `allowed` | passed |
| factory/change-control/authorize-write | A product's folder opens only to that product's change | with a change of `api` in implementation, writing `apps/api/src/orders/domain/order.entity.ts` is `allowed` | passed |
| factory/change-control/authorize-write | A product's folder opens only to that product's change | with a change of `api` in implementation, writing `apps/worker/src/billing/domain/charge.entity.ts` is `refused` | passed |
| factory/change-control/authorize-write | A product's folder opens only to that product's change | with a change of `contracts` in implementation, writing `packages/contracts/src/orders.ts` is `allowed` | passed |
| factory/change-control/authorize-write | A product's folder opens only to that product's change | with a change of `contracts` in implementation, writing `apps/api/src/orders/domain/order.entity.ts` is `refused` | passed |
| factory/change-control/authorize-write | A write the policy already resolved reads no work order | a write to `openspec/specs/a.md` reads the work orders `0` time(s) | passed |
| factory/change-control/authorize-write | A write the policy already resolved reads no work order | a write to `README.md` reads the work orders `0` time(s) | passed |
| factory/change-control/authorize-write | A write the policy already resolved reads no work order | a write to `src/orders/domain/order.entity.ts` reads the work orders `1` time(s) | passed |
| factory/change-control/authorize-write | A project protects more of its tree and unprotects none | with `infra/terraform` added, writing `infra/terraform/main.tf` is `refused` | passed |
| factory/change-control/authorize-write | A project protects more of its tree and unprotects none | with `nothing` added, writing `infra/terraform/main.tf` is `allowed` | passed |
| factory/change-control/authorize-write | A project protects more of its tree and unprotects none | removing `consolidated procedures` leaves `openspec/runbooks/diagnose/logs.md` `refused` | passed |
| factory/floor/dispatch-work-order | A ready change is handed to the runner the project configures | handing `add-orders` to the runner `none` gives `build add-orders in this session` | passed |
| factory/floor/dispatch-work-order | A ready change is handed to the runner the project configures | handing `add-orders` to the runner `session` gives `build add-orders in this session` | passed |
| factory/floor/dispatch-work-order | A ready change is handed to the runner the project configures | handing `add-orders` to the runner `command `remote {change}`` gives `the command received add-orders` | passed |
| factory/floor/dispatch-work-order | A ready change is handed to the runner the project configures | handing `add-orders` to the runner `command `remote {change}; exit 3`` gives `the command received add-orders` | passed |
| factory/floor/dispatch-work-order | A change that is not ready is not handed off | handing off a change that is `ready` hands off `add-orders` | passed |
| factory/floor/dispatch-work-order | A change that is not ready is not handed off | handing off a change that is `not approved` hands off `nothing` | passed |
| factory/floor/dispatch-work-order | A change that is not ready is not handed off | handing off a change that is `listing an open question` hands off `nothing` | passed |
| factory/floor/dispatch-work-order | A change that is not ready is not handed off | handing off a change that is `not approved` hands off `nothing` #2 | passed |
| factory/floor/dispatch-work-order | Implementation starts in the checkout that owns the plan | handing off from `project root` to `project root` gives `continue in this session` | passed |
| factory/floor/dispatch-work-order | Implementation starts in the checkout that owns the plan | handing off from `change worktree` to `change worktree` gives `continue in this session` | passed |
| factory/floor/dispatch-work-order | Implementation starts in the checkout that owns the plan | handing off from `project root` to `change worktree` gives `bind the implementation to change worktree` | passed |
| factory/inspection/hold-stage | An agent finishes only when the change's checks pass | finishing with checks that `pass` is `refused` | passed |
| factory/inspection/hold-stage | An agent finishes only when the change's checks pass | finishing with checks that `pass` is `refused` #2 | passed |
| factory/inspection/hold-stage | An agent finishes only when the change's checks pass | finishing with checks that `pass` is `refused` #3 | passed |
| factory/inspection/hold-stage | An agent finishes only when the change's checks pass | finishing with checks that `pass` is `refused` #4 | passed |
| factory/inspection/hold-stage | An agent finishes only when the change's checks pass | finishing with checks that `pass` is `allowed` | passed |
| factory/inspection/hold-stage | An agent finishes only when the change's checks pass | finishing with checks that `pass` is `allowed` #2 | passed |
| factory/inspection/hold-stage | An agent finishes only when the change's checks pass | finishing with checks that `fail` is `refused` | passed |
| factory/inspection/hold-stage | An agent finishes only when the change's checks pass | finishing with checks that `fail` is `refused` #2 | passed |
| factory/inspection/hold-stage | The third failure in a row hands the change to the person | after `0` failure(s) the change waits for `the agent` | passed |
| factory/inspection/hold-stage | The third failure in a row hands the change to the person | after `1` failure(s) the change waits for `the agent` | passed |
| factory/inspection/hold-stage | The third failure in a row hands the change to the person | after `2` failure(s) the change waits for `the person` | passed |
| factory/inspection/hold-stage | A helper agent is held like the main one | the `helper` agent finishing with checks that `fail` is `refused` | passed |
| factory/inspection/hold-stage | A helper agent is held like the main one | the `helper` agent finishing with checks that `pass` is `allowed` | passed |
| factory/inspection/hold-stage | An altered harness holds the agent | finishing with `generated tests` altered is `refused` | passed |
| factory/inspection/hold-stage | An altered harness holds the agent | finishing with `installed schemas` altered is `refused` | passed |
| factory/inspection/hold-stage | An altered harness holds the agent | finishing with `factory configuration` altered is `refused` | passed |
| factory/inspection/hold-stage | With no change in implementation the gate holds nobody | finishing with `0` change(s) in implementation is `allowed` | passed |
| factory/inspection/hold-stage | With no change in implementation the gate holds nobody | finishing with `0` change(s) in implementation is `allowed` #2 | passed |
| factory/inspection/hold-stage | A change is judged by the checks of its own schema | a `clean-cli` change finishing while the product's checks `fail` is `refused` | passed |
| factory/inspection/hold-stage | A change is judged by the checks of its own schema | a `spec-plan` change finishing while the product's checks `fail` is `allowed` | passed |
| factory/inspection/hold-stage | A change is judged by the checks of its own schema | a `spec-plan` change finishing while the product's checks `pass` is `allowed` | passed |
| factory/inspection/hold-stage | A change is judged by its own product alone | a change of `api` finishing while `api` fails is `refused` | passed |
| factory/inspection/hold-stage | A change is judged by its own product alone | a change of `api` finishing while `worker` fails is `allowed` | passed |
| factory/inspection/inspect-work-order | Evidence matches every scenario to what proves it | `3` of `3` scenario(s) passing makes the change `verified` | passed |
| factory/inspection/inspect-work-order | Evidence matches every scenario to what proves it | `2` of `3` scenario(s) passing makes the change `not verified` | passed |
| factory/inspection/inspect-work-order | Evidence matches every scenario to what proves it | `0` of `0` scenario(s) passing makes the change `verified` | passed |
| factory/inspection/inspect-work-order | A failing check is feedback, never a fix | `infrastructure` failing its check raises feedback and changes `0` product file(s) | passed |
| factory/inspection/inspect-work-order | A failing check is feedback, never a fix | `modules` failing its check raises feedback and changes `0` product file(s) | passed |
| factory/inspection/inspect-work-order | The rubric review runs only where its key is configured | with the review key `configured` the review is `run` and the change is `verified` | passed |
| factory/inspection/inspect-work-order | The rubric review runs only where its key is configured | with the review key `absent` the review is `skipped` and the change is `verified` | passed |
| factory/inspection/inspect-work-order | The rubric review runs only where its key is configured | with the review key `configured` the review is `incomplete` and the change is `not verified` | passed |
| factory/inspection/inspect-work-order | A review warning is recorded and fails nothing | `2` review warning(s) leave the change `verified` | passed |
| factory/inspection/inspect-work-order | A review warning is recorded and fails nothing | `0` review warning(s) leave the change `verified` | passed |
| factory/inspection/inspect-work-order | A procedure is exercised only in the environments where that is safe | a procedure tagged for `local` is recorded as `executed` | passed |
| factory/inspection/inspect-work-order | A procedure is exercised only in the environments where that is safe | a procedure tagged for `sandbox` is recorded as `executed` | passed |
| factory/inspection/inspect-work-order | A procedure is exercised only in the environments where that is safe | a procedure tagged for `prod` is recorded as `reviewed only` | passed |
| factory/inspection/inspect-work-order | A procedure is exercised only in the environments where that is safe | a procedure in `sandbox` probed `declined` with outcome `none` is recorded as `declined` and the change is `verified` | passed |
| factory/inspection/inspect-work-order | A procedure is exercised only in the environments where that is safe | a procedure in `sandbox` probed `declined` with outcome `passed` is recorded as `executed` and the change is `verified` | passed |
| factory/inspection/inspect-work-order | A procedure is exercised only in the environments where that is safe | a procedure in `sandbox` probed `2026-11-16` with outcome `none` is recorded as `not executed` and the change is `not verified` | passed |
| factory/inspection/inspect-work-order | A scenario is matched to the test generated from its spec, where generation writes it | verifying in `a project`, the scenarios of `orders/get-order` are read from `test/acceptance/orders/get-order.feature.test.ts` | passed |
| factory/inspection/inspect-work-order | A scenario is matched to the test generated from its spec, where generation writes it | verifying in `the command's repository`, the scenarios of `architecture/domain` are read from `schemas/shared/cores/clean-core/workstreams/app-domain/domain.feature.test.ts` | passed |
| factory/inspection/inspect-work-order | A scenario is matched to the test generated from its spec, where generation writes it | verifying in `the command's repository`, the scenarios of `factory/quality/inspect-work-order` are read from `test/acceptance/quality/inspect-work-order.feature.test.ts` | passed |
| factory/inspection/inspect-work-order | A scenario is matched to the test generated from its spec, where generation writes it | verifying in `a project`, the scenarios of `factory/quality/audit` are read from `test/acceptance/quality/audit.feature.test.ts` | passed |
| factory/inspection/inspect-work-order | A scenario is matched to the test generated from its spec, where generation writes it | verifying in `a project`, the scenarios of `api/orders/get-order` are read from `test/acceptance/orders/get-order.feature.test.ts` | passed |
| factory/inspection/inspect-work-order | A spec no test is generated from is proved by the person's word | in `the command's repository`, `flow/plan` with `0` generated test(s) and the person's word `none` is `unproved` | passed |
| factory/inspection/inspect-work-order | A spec no test is generated from is proved by the person's word | in `the command's repository`, `flow/plan` with `0` generated test(s) and the person's word `proved` is `proved by the person's word` | passed |
| factory/inspection/inspect-work-order | A spec no test is generated from is proved by the person's word | in `a project`, `orders/get-order` with `0` generated test(s) and the person's word `proved` is `unproved` | passed |
| factory/inspection/inspect-work-order | Verify proves the product works as a whole | on a `web` product, `nothing fails` makes the change `verified`, feedback on `nothing` | passed |
| factory/inspection/inspect-work-order | Verify proves the product works as a whole | on a `web` product, `no-unused-files names src/orders/framework/ui/orders-list/old-row.component.tsx` makes the change `not verified`, feedback on `react-framework` | passed |
| factory/inspection/inspect-work-order | Verify proves the product works as a whole | on a `web` product, `duplication-below-threshold names src/orders/domain/entities/order.entity.ts` makes the change `not verified`, feedback on `app-domain` | passed |
| factory/inspection/inspect-work-order | Verify proves the product works as a whole | on a `web` product, `the end-to-end test cancel-order fails` makes the change `not verified`, feedback on `the change` | passed |
| factory/inspection/inspect-work-order | Verify proves the product works as a whole | on a `node` product, `no-unused-files names src/orders/infrastructure/adapter-interfaces/order.adapter-interface.ts` makes the change `not verified`, feedback on `infrastructure` | passed |
| factory/inspection/inspect-work-order | Verify proves the product works as a whole | on a `node` product, `nothing fails, and it has no end-to-end tests` makes the change `verified`, feedback on `nothing` | passed |
| factory/inspection/inspect-work-order | Verify proves the product works as a whole | the end-to-end test `cancel-order` `passes` is recorded `passed` | passed |
| factory/inspection/inspect-work-order | Verify proves the product works as a whole | the end-to-end test `cancel-order` `fails` is recorded `failed` | passed |
| factory/inspection/inspect-work-order | A delta that only removes requirements needs no acceptance test | a removal with `nothing` needs `0` acceptance tests | passed |
| factory/inspection/inspect-work-order | A delta that only removes requirements needs no acceptance test | a removal with `an addition` needs `1` acceptance tests | passed |
| factory/inspection/inspect-work-order | A delta that only removes requirements needs no acceptance test | a removal with `a change` needs `1` acceptance tests | passed |
| factory/inspection/inspect-work-order | A delta that only removes requirements needs no acceptance test | a removal with `a rename` needs `1` acceptance tests | passed |
| factory/inspection/inspect-work-order | Repository suites prove each changed scenario by name | Repository assertion passing produces passed | passed |
| factory/inspection/inspect-work-order | Repository suites prove each changed scenario by name | Repository assertion failed produces failed | passed |
| factory/inspection/inspect-work-order | Repository suites prove each changed scenario by name | Repository assertion skipped produces failed | passed |
| factory/inspection/inspect-work-order | Repository suites prove each changed scenario by name | Repository assertion absent produces missing | passed |
| factory/inspection/inspect-work-order | Repository suites prove each changed scenario by name | Repository assertion other requirement produces missing | passed |
| factory/inspection/inspect-work-order | Repository suites prove each changed scenario by name | Repository assertion other title produces missing | passed |
| factory/planning/make-reading-copies | An artifact to show gets a reading copy outside the repository | the reading copy of `openspec/changes/add-orders/plan.md`, `missing`, is reported `stale` | passed |
| factory/planning/make-reading-copies | An artifact to show gets a reading copy outside the repository | the reading copy of `openspec/changes/add-orders/plan.md`, `written after the artifact`, is reported `fresh` | passed |
| factory/planning/make-reading-copies | An artifact to show gets a reading copy outside the repository | the reading copy of `openspec/changes/add-orders/plan.md`, `written before the artifact changed`, is reported `stale` | passed |
| factory/planning/make-reading-copies | An artifact to show gets a reading copy outside the repository | the reading copy of `openspec/adr/product/money.md`, `missing`, is reported `stale` | passed |
| factory/planning/make-reading-copies | The person's language overrides the project's | the language `es` of the project and `none` of the person names `a copy in es outside the repository` | passed |
| factory/planning/make-reading-copies | The person's language overrides the project's | the language `none` of the project and `pt` of the person names `a copy in pt outside the repository` | passed |
| factory/planning/make-reading-copies | The person's language overrides the project's | the language `es` of the project and `pt` of the person names `a copy in pt outside the repository` | passed |
| factory/planning/make-reading-copies | The person's language overrides the project's | the language `none` of the project and `none` of the person names `no copy` | passed |
| factory/planning/make-reading-copies | The person's language overrides the project's | the language `en` of the project and `none` of the person names `no copy` | passed |
| factory/planning/make-reading-copies | Only what the specification tool keeps gets a reading copy | asking a reading copy of `openspec/changes/add-orders/plan.md` exits with `0` | passed |
| factory/planning/make-reading-copies | Only what the specification tool keeps gets a reading copy | asking a reading copy of `src/orders/order.ts` exits with `1` | passed |
| factory/planning/make-reading-copies | Only what the specification tool keeps gets a reading copy | asking a reading copy of `README.md` exits with `1` | passed |
| factory/planning/raise-feedback | Feedback updates the change it is about | feedback from `the person` about `add-orders` leaves `1` active change(s) | passed |
| factory/planning/raise-feedback | Feedback updates the change it is about | feedback from `the completion gate` about `add-orders` leaves `1` active change(s) | passed |
| factory/planning/raise-feedback | Feedback updates the change it is about | feedback from `the verify phase` about `add-orders` leaves `2` active change(s) | passed |
| factory/planning/raise-feedback | Feedback updates the change it is about | feedback from `the archive` about `add-orders` leaves `1` active change(s) | passed |
| factory/planning/raise-feedback | Feedback updates the change it is about | a reviewer finding with `repair in the owned repo` and `one specified outcome` leads to `track and test a separate repair` | passed |
| factory/planning/raise-feedback | Feedback updates the change it is about | a reviewer finding with `repair in the owned repo` and `two plausible outcomes` leads to `ask which outcome to require` | passed |
| factory/planning/raise-feedback | Feedback updates the change it is about | a reviewer finding with `no authority` and `one specified outcome` leads to `ask for the repair decision` | passed |
| factory/planning/raise-feedback | Feedback reopens only what it invalidates | feedback naming phase `2` turns the done phases `1, 2` into `1` | passed |
| factory/planning/raise-feedback | Feedback reopens only what it invalidates | feedback naming phase `1` turns the done phases `1, 2` into `none` | passed |
| factory/planning/raise-feedback | Feedback reopens only what it invalidates | feedback naming phase `2` turns the done phases `1` into `1` | passed |
| factory/planning/raise-feedback | Feedback the agent cannot settle becomes an open question | feedback needing `1` decision(s) from the person leaves the change `not ready` | passed |
| factory/planning/raise-feedback | Feedback the agent cannot settle becomes an open question | feedback needing `0` decision(s) from the person leaves the change `ready` | passed |
| factory/standardization/standardize-work-order | Only a verified change is archived | `add-orders` with evidence `verified` is `archived` | passed |
| factory/standardization/standardize-work-order | Only a verified change is archived | `add-orders` with evidence `not verified` is `still active` | passed |
| factory/standardization/standardize-work-order | Only a verified change is archived | `add-orders` with evidence `absent` is `still active` | passed |
| factory/standardization/standardize-work-order | The plan's tags are applied to the consolidated decisions | `@adds` on `money-in-cents` turns the decisions `none` into `money-in-cents` | passed |
| factory/standardization/standardize-work-order | The plan's tags are applied to the consolidated decisions | `@modifies:money-in-cents` on `money-in-cents` turns the decisions `money-in-cents` into `money-in-cents` | passed |
| factory/standardization/standardize-work-order | The plan's tags are applied to the consolidated decisions | `@replaces:money-in-cents` on `money-as-decimal` turns the decisions `money-in-cents` into `money-as-decimal` | passed |
| factory/standardization/standardize-work-order | The plan's tags are applied to the consolidated decisions | `@renames:money-in-cents` on `integer-money` turns the decisions `money-in-cents` into `integer-money` | passed |
| factory/standardization/standardize-work-order | The plan's tags are applied to the consolidated decisions | `@removes:no-router` on `no-router` turns the decisions `money-in-cents, no-router` into `money-in-cents` | passed |
| factory/standardization/standardize-work-order | Every consolidated block names the change that last wrote it | `money-in-cents` written by `add-orders` on `2026-11-20` has the origin `2026-11-20-add-orders` | passed |
| factory/standardization/standardize-work-order | Every consolidated block names the change that last wrote it | `money-in-cents` written by `tune-money` on `2026-12-01` has the origin `2026-12-01-tune-money` | passed |
| factory/standardization/standardize-work-order | Consolidation keeps the decision and leaves the narrative in the change | a block listing `2` alternative(s) consolidates with `0` | passed |
| factory/standardization/standardize-work-order | A tag that no longer holds stops the archive and raises feedback | `@replaces:money-in-cents` on `money-as-decimal` against `none` leaves `use-decimals` `still active` | passed |
| factory/standardization/standardize-work-order | A tag that no longer holds stops the archive and raises feedback | `@adds` on `money-in-cents` against `money-in-cents` leaves `add-orders` `still active` | passed |
| factory/standardization/standardize-work-order | A block another change rewrote since the plan saw it stops the archive | `money-in-cents` seen as `2026-11-20-add-orders` and now `2026-11-20-add-orders` leaves `tune-money` `archived` | passed |
| factory/standardization/standardize-work-order | A block another change rewrote since the plan saw it stops the archive | `money-in-cents` seen as `2026-11-20-add-orders` and now `2026-11-25-add-prices` leaves `tune-money` `still active` | passed |
| factory/standardization/standardize-work-order | Decisions consolidate by area and topic | `money-in-cents` of area `product` and topic `money` is consolidated in `openspec/adr/product/money.md` | passed |
| factory/standardization/standardize-work-order | Decisions consolidate by area and topic | `ci-runs-checks` of area `production` and topic `delivery` is consolidated in `openspec/adr/production/delivery.md` | passed |
| factory/standardization/standardize-work-order | Procedures consolidate by purpose and topic | `prod-logs` of purpose `diagnose` and topic `logs` is consolidated in `openspec/runbooks/diagnose/logs.md` | passed |
| factory/standardization/standardize-work-order | Procedures consolidate by purpose and topic | `local-setup` of purpose `setup` and topic `local` is consolidated in `openspec/runbooks/setup/local.md` | passed |
| factory/standardization/standardize-work-order | Spec deltas are merged and the generated tests follow them | `add-orders` with `2` delta spec(s) leaves `2` merged and `0` stale test(s) | passed |
| factory/standardization/standardize-work-order | Spec deltas are merged and the generated tests follow them | `diagnose-checkout` with `0` delta spec(s) leaves `0` merged and `0` stale test(s) | passed |
| factory/standardization/standardize-work-order | Archiving with no change named archives every verified change, oldest first | archiving everything archives `add-orders, tune-money` and leaves `add-refunds` | passed |
| factory/standardization/standardize-work-order | Archiving with no change named archives every verified change, oldest first | archiving everything archives `none` and leaves `add-refunds` | passed |
| factory/standardization/standardize-work-order | With products, decisions consolidate under their product | `money-in-cents` of the product `api` is consolidated in `openspec/adr/api/product/money.md` | passed |
| factory/standardization/standardize-work-order | A consolidated decision keeps who took it | a `decision` tagged `@by:person` consolidates tagged `@by:person` | passed |
| factory/standardization/standardize-work-order | A consolidated decision keeps who took it | a `procedure` tagged `@by:agent` consolidates tagged `@by:agent` | passed |
| factory/standardization/standardize-work-order | A consolidated decision keeps who took it | a `requirement` tagged `@by:person` consolidates tagged `@by:person` | passed |
| flow/plan-validation | A plan with an open question is not ready | a plan listing `0` open question(s) is `ready` | passed |
| flow/plan-validation | A plan with an open question is not ready | a plan listing `1` open question(s) is `not ready` | passed |
| flow/plan-validation | Every durable block carries exactly one operation tag | the `decision` block `money-in-cents` with `1` operation tag(s) makes the change `ready` | passed |
| flow/plan-validation | Every durable block carries exactly one operation tag | the `decision` block `money-in-cents` with `0` operation tag(s) makes the change `not ready` | passed |
| flow/plan-validation | Every durable block carries exactly one operation tag | the `decision` block `money-in-cents` with `2` operation tag(s) makes the change `not ready` | passed |
| flow/plan-validation | Every durable block carries exactly one operation tag | the `procedure` block `prod-logs` with `0` operation tag(s) makes the change `not ready` | passed |
| flow/plan-validation | An operation tag holds against the consolidated tree | `@adds` on `money-in-cents` against the consolidated decisions `none` is `ready` | passed |
| flow/plan-validation | An operation tag holds against the consolidated tree | `@adds` on `money-in-cents` against the consolidated decisions `money-in-cents` is `not ready` | passed |
| flow/plan-validation | An operation tag holds against the consolidated tree | `@replaces:money-in-cents` on `money-as-decimal` against the consolidated decisions `money-in-cents` is `ready` | passed |
| flow/plan-validation | An operation tag holds against the consolidated tree | `@replaces:money-in-cents` on `money-as-decimal` against the consolidated decisions `none` is `not ready` | passed |
| flow/plan-validation | An operation tag holds against the consolidated tree | `@modifies:money-in-cents` on `money-in-cents` against the consolidated decisions `money-in-cents` is `ready` | passed |
| flow/plan-validation | An operation tag holds against the consolidated tree | `@removes:no-router` on `no-router` against the consolidated decisions `none` is `not ready` | passed |
| flow/plan-validation | An operation on a standing block records the origin it saw | `@modifies:money-in-cents` with base `2026-11-01-add-money` on a block of origin `2026-11-01-add-money` is `ready` | passed |
| flow/plan-validation | An operation on a standing block records the origin it saw | `@modifies:money-in-cents` with base `2026-11-01-add-money` on a block of origin `2026-11-08-add-refunds` is `not ready` | passed |
| flow/plan-validation | An operation on a standing block records the origin it saw | `@removes:money-in-cents` with base `none` on a block of origin `2026-11-01-add-money` is `not ready` | passed |
| flow/plan-validation | A decision says where it applies and what enforces it | a decision block lacking `@applies` makes the change not ready | passed |
| flow/plan-validation | A decision says where it applies and what enforces it | a decision block lacking `@enforced` makes the change not ready | passed |
| flow/plan-validation | A decision says where it applies and what enforces it | a decision block lacking `@area` makes the change not ready | passed |
| flow/plan-validation | A decision says where it applies and what enforces it | a decision block lacking `@topic` makes the change not ready | passed |
| flow/plan-validation | A procedure says its purpose and its environments | a procedure block lacking `@purpose` makes the change not ready | passed |
| flow/plan-validation | A procedure says its purpose and its environments | a procedure block lacking `@env` makes the change not ready | passed |
| flow/plan-validation | A procedure says its purpose and its environments | a procedure block lacking `@topic` makes the change not ready | passed |
| flow/plan-validation | A procedure says its purpose and its environments | a procedure of purpose `diagnose` makes the change `ready` | passed |
| flow/plan-validation | A procedure says its purpose and its environments | a procedure of purpose `setup` makes the change `ready` | passed |
| flow/plan-validation | A procedure says its purpose and its environments | a procedure of purpose `misc` makes the change `not ready` | passed |
| flow/plan-validation | A procedure holds where a secret is kept, never the secret | a procedure step holding `the name of the secret's store` makes the change `ready` | passed |
| flow/plan-validation | A procedure holds where a secret is kept, never the secret | a procedure step holding `a value shaped like an access key` makes the change `not ready` | passed |
| flow/plan-validation | Every task belongs to one workstream of the schema | a task naming `app-domain` placed `inside a phase` makes the change `ready` | passed |
| flow/plan-validation | Every task belongs to one workstream of the schema | a task naming `react-ui` placed `inside a phase` makes the change `not ready` | passed |
| flow/plan-validation | Every task belongs to one workstream of the schema | a task naming `app-domain` placed `outside a phase` makes the change `not ready` | passed |
| flow/plan-validation | Every task belongs to one workstream of the schema | a task naming `none` placed `inside a phase` makes the change `not ready` | passed |
| flow/plan-validation | Every task belongs to one workstream of the schema | a task naming `none` placed `inside a phase` makes the change `ready` | passed |
| flow/plan-validation | Every task belongs to one workstream of the schema | a task naming `app-domain` placed `inside a phase` makes the change `not ready` | passed |
| flow/plan-validation | Every task belongs to one workstream of the schema | a task naming `none` placed `outside a phase` makes the change `not ready` | passed |
| flow/plan-validation | A change without delta specs says so | `1` delta spec(s) with the no-behaviour mark `absent` is `ready` | passed |
| flow/plan-validation | A change without delta specs says so | `0` delta spec(s) with the no-behaviour mark `set` is `ready` | passed |
| flow/plan-validation | A change without delta specs says so | `0` delta spec(s) with the no-behaviour mark `absent` is `not ready` | passed |
| flow/plan-validation | A change without delta specs says so | `1` delta spec(s) with the no-behaviour mark `set` is `not ready` | passed |
| flow/plan-validation | A change names one declared product of its schema | a `clean-cli` change naming `api` is `ready` | passed |
| flow/plan-validation | A change names one declared product of its schema | a `spec-plan` change naming `contracts` is `ready` | passed |
| flow/plan-validation | A change names one declared product of its schema | a `spec-plan` change naming `api` is `not ready` | passed |
| flow/plan-validation | A change names one declared product of its schema | a `clean-cli` change naming `web` is `not ready` | passed |
| flow/plan-validation | A change names one declared product of its schema | a `clean-cli` change naming `none` is `not ready` | passed |
| flow/plan-validation | Linked changes name each other | `add-orders-api` linking `add-orders-web`, which links `add-orders-api`, is `ready` | passed |
| flow/plan-validation | Linked changes name each other | `add-orders-api` linking `add-orders-web`, which links `none`, is `not ready` | passed |
| flow/plan-validation | Linked changes name each other | `add-orders-api` linking `missing-change`, which links `none`, is `not ready` | passed |
| flow/plan-validation | An access procedure records that it was probed | a procedure of purpose `access` probed `2026-11-16` makes the change `ready` | passed |
| flow/plan-validation | An access procedure records that it was probed | a procedure of purpose `access` probed `declined` makes the change `ready` | passed |
| flow/plan-validation | An access procedure records that it was probed | a procedure of purpose `access` probed `none` makes the change `not ready` | passed |
| flow/plan-validation | An access procedure records that it was probed | a procedure of purpose `access` probed `yesterday` makes the change `not ready` | passed |
| flow/plan-validation | An access procedure records that it was probed | a procedure of purpose `diagnose` probed `none` makes the change `ready` | passed |
| flow/plan-validation | Every screen a web change lists is approved | a `clean-react` change with a screen approved `2026-11-16` and `1` spike task(s) is `ready` | passed |
| flow/plan-validation | Every screen a web change lists is approved | a `clean-react` change with a screen approved `declined` and `1` spike task(s) is `ready` | passed |
| flow/plan-validation | Every screen a web change lists is approved | a `clean-react` change with a screen approved `none` and `1` spike task(s) is `not ready` | passed |
| flow/plan-validation | Every screen a web change lists is approved | a `clean-react` change with a screen approved `yesterday` and `1` spike task(s) is `not ready` | passed |
| flow/plan-validation | Every screen a web change lists is approved | a `clean-react` change with a screen approved `2026-11-16` and `1` spike task(s) is `not ready` | passed |
| flow/plan-validation | Every screen a web change lists is approved | a `clean-react` change with a screen approved `2026-11-16` and `1` spike task(s) is `not ready` #2 | passed |
| flow/plan-validation | Every screen a web change lists is approved | a `clean-react` change with a screen approved `2026-11-16` and `1` spike task(s) is `not ready` #3 | passed |
| flow/plan-validation | Every screen a web change lists is approved | a `clean-react` change with a screen approved `none` and `1` spike task(s) is `not ready` #2 | passed |
| flow/plan-validation | Every screen a web change lists is approved | a `clean-react` change with a screen approved `none` and `0` spike task(s) is `ready` | passed |
| flow/plan-validation | Every screen a web change lists is approved | a `clean-cli` change with a screen approved `none` and `0` spike task(s) is `ready` | passed |
| flow/plan-validation | Every decision names who took it | a `line under Decisions` tagged `@by:person` makes the change `ready` | passed |
| flow/plan-validation | Every decision names who took it | a `line under Decisions` tagged `@by:agent` makes the change `ready` | passed |
| flow/plan-validation | Every decision names who took it | a `line under Decisions` tagged `none` makes the change `not ready` | passed |
| flow/plan-validation | Every decision names who took it | a `line under Decisions` tagged `@by:person @by:agent` makes the change `not ready` | passed |
| flow/plan-validation | Every decision names who took it | a `line under Decisions` tagged `@by:someone` makes the change `not ready` | passed |
| flow/plan-validation | Every decision names who took it | a `architecture decision` tagged `@by:person` makes the change `ready` | passed |
| flow/plan-validation | Every decision names who took it | a `architecture decision` tagged `none` makes the change `not ready` | passed |
| flow/plan-validation | Every decision names who took it | a `procedure` tagged `@by:agent` makes the change `ready` | passed |
| flow/plan-validation | Every decision names who took it | a `procedure` tagged `none` makes the change `not ready` | passed |
| flow/plan-validation | Every decision names who took it | a `screen` tagged `@by:person` makes the change `ready` | passed |
| flow/plan-validation | Every decision names who took it | a `screen` tagged `none` makes the change `not ready` | passed |
| flow/plan-validation | Every decision names who took it | a `added requirement` tagged `@by:agent` makes the change `ready` | passed |
| flow/plan-validation | Every decision names who took it | a `added requirement` tagged `none` makes the change `not ready` | passed |
| flow/plan-validation | Every decision names who took it | a `modified requirement` tagged `@by:person` makes the change `ready` | passed |
| flow/plan-validation | Every decision names who took it | a `modified requirement` tagged `none` makes the change `not ready` | passed |
| flow/plan-validation | A change is ready only once the person approved its plan | a plan approved `2026-11-17` makes the change `ready` | passed |
| flow/plan-validation | A change is ready only once the person approved its plan | a plan approved `none` makes the change `not ready` | passed |
| flow/plan-validation | A change is ready only once the person approved its plan | a plan approved `yesterday` makes the change `not ready` | passed |
| flow/plan-validation | An architecture decision the agent took states its basis | an architecture decision tagged `@by:person` against the consolidated decisions `none` is `ready` | passed |
| flow/plan-validation | An architecture decision the agent took states its basis | an architecture decision tagged `@by:agent` against the consolidated decisions `none` is `not ready` | passed |
| flow/plan-validation | An architecture decision the agent took states its basis | an architecture decision tagged `@by:agent @basis:no-fork` against the consolidated decisions `none` is `ready` | passed |
| flow/plan-validation | An architecture decision the agent took states its basis | an architecture decision tagged `@by:agent @basis:precedent:rounding` against the consolidated decisions `rounding` is `ready` | passed |
| flow/plan-validation | An architecture decision the agent took states its basis | an architecture decision tagged `@by:agent @basis:precedent:rounding` against the consolidated decisions `none` is `not ready` | passed |
| flow/plan-validation | An architecture decision the agent took states its basis | an architecture decision tagged `@by:agent @basis:hunch` against the consolidated decisions `none` is `not ready` | passed |
| flow/plan-validation | An architecture decision the agent took states its basis | an architecture decision tagged `@by:agent @basis:no-fork @basis:precedent:rounding` against the consolidated decisions `rounding` is `not ready` | passed |
| flow/plan-validation | The decision model judges the basis of an agent's architecture decision | a decision tagged `@basis:no-fork` with the key `configured` and a model sure at `0.95` is `ready` | passed |
| flow/plan-validation | The decision model judges the basis of an agent's architecture decision | a decision tagged `@basis:no-fork` with the key `configured` and a model sure at `0.60` is `not ready` | passed |
| flow/plan-validation | The decision model judges the basis of an agent's architecture decision | a decision tagged `@basis:no-fork` with the key `configured` and a model sure at `unreachable` is `not ready` | passed |
| flow/plan-validation | The decision model judges the basis of an agent's architecture decision | a decision tagged `@basis:no-fork` with the key `absent` and a model sure at `unreachable` is `ready` | passed |
| flow/plan-validation | The decision model judges the basis of an agent's architecture decision | a decision tagged `@basis:precedent:rounding` with the key `configured` and a model sure at `0.92` is `ready` | passed |
| flow/plan-validation | The decision model judges the basis of an agent's architecture decision | a decision tagged `@basis:precedent:rounding` with the key `configured` and a model sure at `0.40` is `not ready` | passed |
| flow/plan-validation | The decision model judges the basis of an agent's architecture decision | a decision tagged `@basis:no-fork` judged at `0.95` is asked `once` when its text `stays` | passed |
| flow/plan-validation | The decision model judges the basis of an agent's architecture decision | a decision tagged `@basis:no-fork` judged at `0.95` is asked `twice` when its text `changes` | passed |
| flow/plan | A backend change draws its sagas in Mermaid while planning | a change that `adds a saga` draws `a Mermaid flowchart` and asks `1` question(s) about the engine | passed |
| flow/plan | A backend change draws its sagas in Mermaid while planning | a change that `changes a saga's compensation` draws `a Mermaid flowchart of that part` and asks `0` question(s) about the engine | passed |
| flow/plan | A backend change draws its sagas in Mermaid while planning | a change that `changes no saga` draws `nothing` and asks `0` question(s) about the engine | passed |
| implementer | The end-to-end tests of a web product run through the command | on a `web` product, the tool exiting `0` makes `factory gauge run e2e` exit `0` | passed |
| implementer | The end-to-end tests of a web product run through the command | on a `web` product, the tool exiting `1` makes `factory gauge run e2e` exit `1` | passed |
| implementer | The end-to-end tests of a web product run through the command | on a `web` product, the tool exiting `2` makes `factory gauge run e2e` exit `2` | passed |
| implementer | The end-to-end tests of a web product run through the command | on a `web` product, the tool exiting `3` makes `factory gauge run e2e` exit `2` | passed |
| implementer | The end-to-end tests of a web product run through the command | on a `node` product, the tool exiting `0` makes `factory gauge run e2e` exit `2` | passed |
| implementer | A workstream can be checked alone | `app-domain` evaluates `entity-validates-with-schema` | passed |
| implementer | A workstream can be checked alone | `infrastructure` evaluates `repository-depends-on-adapter-interface` | passed |
| implementer | A workstream can be checked alone | `adapters` evaluates `adapter-implements-interface` | passed |
| implementer | A workstream can be checked alone | `modules` evaluates `modules-are-isolated` | passed |
| implementer | A workstream can be checked alone | `modules` evaluates `entity-validates-with-schema` | passed |
| implementer | A workstream can be checked alone | `app-domain` leaves `repository-implements-interface` out | passed |
| implementer | A workstream can be checked alone | `infrastructure` leaves `use-case-is-class-with-execute` out | passed |
| implementer | A workstream can be checked alone | `infrastructure` leaves `adapter-implements-interface` out | passed |
| implementer | A workstream can be checked alone | `adapters` leaves `repository-depends-on-adapter-interface` out | passed |
| implementer | A workstream can be checked alone | `app-domain` checked on module `billing` | passed |
| implementer | A workstream can be checked alone | the unknown workstream `nothing` | passed |
| implementer | Acceptance tests are generated from the product specs | the product spec `openspec/specs/demo/do-thing/spec.md` generates `2` tests | passed |
| implementer | Acceptance tests are generated from the product specs | the product spec `openspec/specs/examples/demo/do-thing/spec.md` generates `2` tests | passed |
| implementer | Acceptance tests are generated from the product specs | a product spec changed after generation is stale | passed |
| implementer | The implementer prepares the configured roots before any workstream | the missing root `src` is created from `modules` | passed |
| implementer | The implementer prepares the configured roots before any workstream | the missing root `packages` is created from `modules` | passed |
| implementer | The implementer prepares the configured roots before any workstream | the missing root `test/acceptance` is created from `acceptance` | passed |
| implementer | The implementer prepares the configured roots before any workstream | the missing root `test/integration` is created from `integration` | passed |
| implementer | The implementer prepares the configured roots before any workstream | the missing root `test/unit` is created from `unit` | passed |
| implementer | Prepare lays the agreed base and touches nothing that exists | the module root `src` gets the base `default` | passed |
| implementer | Prepare lays the agreed base and touches nothing that exists | the module root `modules` gets the base `shared/domain, core/lib` | passed |
| implementer | Prepare lays the agreed base and touches nothing that exists | an existing root `src` is left as it is | passed |
| implementer | Module rules hold whatever the module root contains | the module rules exist with `0` modules | passed |
| implementer | Module rules hold whatever the module root contains | the module rules exist with `1` modules | passed |
| implementer | Module rules hold whatever the module root contains | the module rules exist with `3` modules | passed |
| implementer | Each product's specs and acceptance tests live under that product | the spec `openspec/specs/api/orders/list/spec.md` of `api` generates `apps/api/test/acceptance/orders/list.feature.test.ts` | passed |
| implementer | Each product's specs and acceptance tests live under that product | the spec `openspec/specs/worker/billing/charge/spec.md` of `worker` generates `apps/worker/test/acceptance/billing/charge.feature.test.ts` | passed |
| implementer | Checks run over each product alone | a rule broken in `api` fails `api` | passed |
| implementer | Checks run over each product alone | a rule broken in `worker` fails `worker` | passed |
| implementer | Whole-product checks belong to no workstream | `factory line check --workstream modules` evaluates `no-unused-files` `no` | passed |
| implementer | Whole-product checks belong to no workstream | `factory line check --workstream modules` evaluates `no-unused-exports` `no` | passed |
| implementer | Whole-product checks belong to no workstream | `factory line check --workstream modules` evaluates `duplication-below-threshold` `no` | passed |
| implementer | Whole-product checks belong to no workstream | `factory line check` evaluates `no-unused-files` `yes` | passed |
| implementer | Whole-product checks belong to no workstream | `factory line check` evaluates `no-unused-exports` `yes` | passed |
| implementer | Whole-product checks belong to no workstream | `factory line check` evaluates `duplication-below-threshold` `yes` | passed |
| implementer | Whole-product checks see the same product the zones see | `tools/build.ts` is reported by `no-unused-files` as `no` | passed |
| implementer | Whole-product checks see the same product the zones see | `tools/build.ts` is reported by `no-unused-exports` as `no` | passed |
| implementer | Whole-product checks see the same product the zones see | `tools/build.ts` is reported by `duplication-below-threshold` as `no` | passed |
| implementer | Whole-product checks see the same product the zones see | `tools/build.ts` is reported by `no-unused-files` as `yes` | passed |
| implementer | Whole-product checks see the same product the zones see | `test/unit/orders/domain/order.entity.test.ts` is reported by `no-unused-files` as `no` | passed |

## Checks

Every check passes.

## Review

Run: 0 warning(s).

## Procedures

None.
