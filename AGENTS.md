Before exploring a change in this repository, follow the sequential change runbook in `openspec/runbooks/operate/delivery.md`. Resume any unfinished change at its first pending step.

Use Conventional Commits for changes that merge to `main`. CI sets the version and publishes release tags. Follow [the release runbook](openspec/runbooks/operate/release.md) to verify publication or recover a failed release.

# Pending in this repository

Plan each one as a change through the delivery runbook; remove its line once it is delivered.

- Run the same end-to-end files against the real product in the verification phase. Today they prove each framework seam at development time, over in-memory infrastructure. The direction the person gave on 2026-12-24: later, in the verification phase and in a sandbox in the cloud, which need not be the CI of the repository, the same files run against the real product, the client's for the app and the server's for what the app does not reach, such as background work, and the change goes up with that proof. Wait for the person to ask before planning it.
- In a new project with no `factory.config.ts`, the installer of `backend` pins the command and `equipment inspect` then breaks with the raw error of a schema: `clean-backend` asks for `transports` and nothing declares them. Setup should report the configuration the person has to write, as it does with a missing test runner. (Found in `only-claude`, 2026-12-30.)
- The installed `work-order inspect` says «no generated test ran» of a delta of `architecture/<layer>` in this repository: it looks for `*.rules.js`, its own extension, and the layers here are `.ts`, so each change of a rule runs it again with `pnpm run factory:dev`. It should look for the extension of the repository. The check that `stage start` prints here after each task, `--filter "...@factory/architecture"`, matches no package either. (Found in `interaction-state-in-a-reducer`, 2026-12-31.)
- A product of `clean-backend` whose `factory.config.ts` does not write `modulePackages` is read with `modulePackages: false`, although the schema and the guides say the default is `true`: `ConfigDefaultsResponseSchema` in `catalog.adapter-interface.ts` gives the field a default of `false`, which `.partial()` keeps, so the configuration of the project overrides that of its schema. The rules and the guard then do not hold the closed list of tests there. (Found in `suites-outside-the-product`, 2026-12-31.)

# Pending from consumer projects

Requests from projects that install the package, found while using it. Plan each one as a change through the delivery runbook; remove its line once a release ships it.

- The `create-pull-request` skill writes the pull request only in English. When the person asks for a pull request, the agent SHALL also write a reading copy of the whole pull request (title, description and evidence) in the person's language (`FACTORY_LANGUAGE`), in the same temporary folder `factory artifact read` uses for `openspec/` artifacts, and link it, as the flow instruction does for plans. The pull request itself stays in English. (From mau, 2026-12-01.)
- The duplication threshold of `duplication-below-threshold` (2%, semantic mode) is fixed by the package. A project should be able to set it, like any other check parameter, in `factory.config.ts`. (From mau, 2026-12-01.)
- The exception template of the `app-domain` workstream (`domain.examples.md`: one class per exception with its own constructor, readonly field and `super` call) produces semantic clones that `duplication-below-threshold` fails on once a module has a few dozen exceptions; so does a composition root that builds one use case per line. mau settled it with one-line exception classes over message templates in JSON (decision `exceptions-carry-only-their-message`). (From mau, 2026-12-01.)
- The installer pins APM 0.35.1, whose `apm approve` writes the approval key without the host while `apm install` looks it up as `github.com/<owner>/<repo>/<package>#packages-v<version>`, so hooks stay parked; a project needs both keys in `apm.yml`. (From mau, 2026-12-01.)
