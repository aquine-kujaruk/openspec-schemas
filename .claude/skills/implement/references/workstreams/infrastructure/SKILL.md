---
name: infrastructure
description: Build the infrastructure workstream of the implementer: repository implementations, adapter interfaces and paginators, and one integration test per repository implementation over an in-memory adapter typed by the real adapter interface. Read from the implement skill.
---

# infrastructure

**Owns:** `src/<module>/infrastructure/` except `adapters`: `repository-implementations`, `adapter-interfaces`, and the emergent folders the configuration admits, such as `paginators`; and `test/integration/<module>/` (one `<x>-repository.test.ts` per repository implementation). The adapters are the `adapters` workstream.

**Paths:** every path here is written at the defaults. In a project with products, it sits in the folder of the change's product and under that product's configured roots (`pnpm exec factory process list` lists each product's folder): `src` stands for the module root, `test/acceptance` and `test/integration` for the acceptance and integration roots, and `openspec/specs/<module>` for `openspec/specs/<product>/<module>`. A scaffold's info string stays as written; only `mkdir -p` and `-o` take the product's path.

**Receives:** the repository interfaces of `app-domain` (it implements them exactly) and the domain props and exceptions they name. The adapter interfaces it declares are seams that `adapters` implements. The change's design fixes both, with the record → props mapping one line per field and the domain exception for each failure of the resource.

**Fakes:** the adapter, and only it. The adapter interface is real: its interface and its record schemas (the schema package) say which attributes the system needs and validate them. The integration test builds `new XRepositoryImplementation(new InMemoryXAdapter(records))`, where the in-memory adapter implements that adapter interface: the product's `in-memory-<x>.adapter.ts` once `adapters` has built it, or a class inside the test until then. Without the real adapter, repositories and adapter interfaces are pure code: map records to props, raise domain exceptions. A repository or adapter throws only the exceptions of its own module (or `ValidationException`), with the resource's error in `cause`; a shared adapter such as `HttpApiAdapter` receives from the module adapter the exception to throw.

## How

1. Read the `## reference` of `infrastructure.examples.md` and `integration.examples.md`.
2. Per resource: the adapter interface (record schema and interface) is already fixed, started from its scaffold at the seam step; write the repository implementation over it. A repository never imports an adapter or does `new XAdapter(`: the composition root injects it.
3. Per repository implementation, write `test/integration/<module>/<x>-repository.test.ts`: the mapping of every field the design names and the exception for every failure. Invent the records inside the adapter interface's schema, taking the Examples of the product specs as a guide where values overlap; no fixture comes from the artifacts. What several integration tests of a module share is a fixture, `test/integration/<module>/<x>.fixture.ts`, never a test and never a file outside the root; what the tests of several modules share is a fixture of `shared`, `test/integration/shared/<x>.fixture.ts`, and a module's tests import no other module's. When the behavior changes, rewrite the test inside the same seams.

Name the repository operation in its bounded context's language (S13). Inject adapters through their adapter interface (`repository-depends-on-adapter-interface`). Name what an adapter interface's methods return `XResponse`, and its schema `XResponseSchema` (`adapter-response-ends-in-response`). The adapter validates external records and the repository maps them into props (`repository-parses-nothing`). The use case hydrates the domain (`repository-returns-records`, S05, S19). A backend saga supplies results from other contexts as use-case input. Use the repository implementation suffix (`infrastructure-names-the-role`) and check the caller before exporting a helper.

**Check:** `pnpm exec factory line check --workstream infrastructure [--module <module>]`, plus `pnpm exec factory gauge run integration`.
