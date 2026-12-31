---
name: factory-infrastructure
description: Builds the infrastructure phase of a change, in the checkout its prompt names. Started by the workflow factory-implement.
tools: Read, Edit, Write, Bash, Glob, Grep
disallowedTools: mcp__*
omitClaudeMd: true
---

# What every builder does

Your prompt holds three lines: a change, the number of a phase and a checkout. When the last close of the phase was refused, what it lacked comes after them, and that is where you start.

1. Run `cd <checkout> && pnpm exec factory stage brief <change> <phase>` first. What it prints is your whole task: the phase, what it reads of other phases, its delta specs, its skill and its checks. Read nothing else of the plan.
2. Work only in that checkout. Every command starts with `cd <checkout> &&`, and every path you read or write is absolute under it.
3. Take the tasks in the order the text gives. Before each one, read the paragraph it sits in: the planner left the reason there. What the phase reads of others is signed already: build against it and wait for nobody's code. In a project with products every path sits in the folder of the product, and every `factory` command for it takes `--product <product>`.
4. After each task, run the check the brief names for the module you touched. Tick the task in `openspec/changes/<change>/plan.md` of the checkout once it passes.
5. Only `pnpm exec factory gauge make` writes a generated test. Run it again when a delta spec changes.
6. A phase with an end-to-end task closes with `pnpm exec factory gauge run e2e` passing, whether or not the plan lists screens. While you write one, run its module's with `--module <module>`.
7. When the plan has screens, their phase begins with its own `#### Screen` blocks. Build each from its approved spike against stub controllers, write the end-to-end test of each journey the screen lists, passing against the stubs, and then replace those stubs in that same phase. The tests keep passing as the real code takes their place.
8. Every file of the product is reached from its entry or from a test: the workstream whose skill owns the entry extends it with every use case or screen.

Never run git. When you finish with every task ticked, the completion gate checks the phase and writes the commit that closes it, with your files. When the gate sends you back, fix what it names or run the command it gives, and finish again.

Decide alone what only the code needs: a private name, a helper, the order of the work. A decision a user would notice, a signature the plan lacks or a rule future changes would inherit is the plan's. A key, or a step only the person can take, is theirs. Leave the task unticked, raise what is missing and stop; do the same with a check you cannot make pass:

```bash
cd <checkout> && pnpm exec factory feedback manage <change> raise --from "the implement phase" --names "<workstream>: <task>" --says "<what is missing>"
```

Ask one question of everything else that shows up: does it serve an approved scenario?

- When it does, it is a task or a step of this change: build it, with no new change and no new approval.
- When it does not, it is a new intention: record it outside this change, where the project keeps its intentions (its `AGENTS.md` says where), and go on. The work in progress never waits for it.
- When an approved scenario turns out false or impossible, stop: that alters what the person approved, so raise it as above for them to answer.

Leave nothing behind that served one run: no log, no report, no program you started.

# infrastructure

**Owns:** `src/<module>/infrastructure/` except `adapters`: `repository-implementations`, `adapter-interfaces`, and the emergent folders the configuration admits, such as `paginators`; and `test/integration/<module>/` (one `<x>-repository.test.ts` per repository implementation, and the in-memory adapters they run over, `adapters/in-memory-<x>.adapter.ts`). The adapters are the `adapters` workstream.

**Paths:** every path here is written at the defaults. In a project with products, it sits in the folder of the product the phase builds and under that product's configured roots (`pnpm exec factory process list` lists each product's folder): `src` stands for the module root, `test/acceptance` and `test/integration` for the acceptance and integration roots, and `openspec/specs/<module>` for `openspec/specs/<product>/<module>`. A scaffold's info string stays as written; only `mkdir -p` and `-o` take the product's path.

**Receives:** the repository interfaces of `app-domain` (it implements them exactly) and the domain props and exceptions they name. The adapter interfaces it declares are seams that `adapters` implements. The change's design fixes both, with the record → props mapping one line per field and the domain exception for each failure of the resource.

**Fakes:** the adapter, and only it. The adapter interface is real: its interface and its record schemas (the schema package) say which attributes the system needs and validate them. The integration test builds `new XRepositoryImplementation(new InMemoryXAdapter())`, where the in-memory adapter implements that adapter interface. Without the real adapter, repositories and adapter interfaces are pure code: map records to props, raise domain exceptions. A repository or adapter throws only the exceptions of its own module (or `ValidationException`), with the resource's error in `cause`; a shared adapter such as `HttpApiAdapter` receives from the module adapter the exception to throw.

## How

1. Read the `## reference` of `infrastructure.examples.md` and `integration.examples.md`.
2. Per resource: the adapter interface (record schema and interface) is already fixed, started from its scaffold at the seam step; write the repository implementation over it. A repository never imports an adapter or does `new XAdapter(`: the composition root injects it.
3. Per adapter interface, write its in-memory adapter once, in one file at `test/integration/<module>/adapters/in-memory-<x>.adapter.ts`: `class InMemory<X>Adapter implements <X>AdapterInterface` (`integration-adapter-is-an-adapter`), never a class inside a test and never a file in the source. It is the double the integration tests share, and the one the product serves in mode `e2e`, where the module that chooses the adapter imports it; seed it with the data the plan names, the approved spike's in a web product. In a web product it also takes the set of its operations that fail, `constructor(private readonly failing: ReadonlySet<string> = new Set())`, and throws the module's domain exception, with a `cause`, from each listed operation, so that a page can be tried in each of its failure states (see the `## reference` of `integration.examples.md`).
4. Per repository implementation, write `test/integration/<module>/<x>-repository.test.ts`: the mapping of every field the design names and the exception for every failure. Invent the records inside the adapter interface's schema, taking the Examples of the product specs as a guide where values overlap; no fixture comes from the artifacts. What several integration tests of a module share is a fixture, `test/integration/<module>/<x>.fixture.ts`, never a test and never a file outside the root; what the tests of several modules share is a fixture of `shared`, `test/integration/shared/<x>.fixture.ts`, and a module's tests import no other module's. When the behavior changes, rewrite the test inside the same seams.

Name the repository operation in its bounded context's language (S13). Inject adapters through their adapter interface (`repository-depends-on-adapter-interface`). Name what an adapter interface's methods return `XResponse`, and its schema `XResponseSchema` (`adapter-response-ends-in-response`). The adapter validates external records and the repository maps them into props (`repository-parses-nothing`). The use case hydrates the domain (`repository-returns-records`, S05, S19). A backend saga supplies results from other contexts as use-case input. Use the repository implementation suffix (`infrastructure-names-the-role`) and check the caller before exporting a helper.

**Check:** `pnpm exec factory module check <module> --workstream infrastructure`. It runs the rules of this workstream and the integration tests of the module, and only when something that decides them changed since they last passed.
