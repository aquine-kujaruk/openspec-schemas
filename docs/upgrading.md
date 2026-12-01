# Upgrading

## CLI and framework names

When upgrading to a release with `clean-lambda`, change `clean-backend` to `clean-cli` in `factory.config.ts`, `openspec/config.yaml` and the metadata of any active work order using that schema. In active plans and workstream configurations, rename `controllers` to `cli-framework` and `react` to `react-framework` where they name workstreams. Update scripts and hooks to use the noun-verb commands listed by `pnpm exec factory help`.

## Rules that change with an update

From 0.18, every passing `pnpm exec factory line check` records in `.factory-rules.json`, at the product's root, the rules it passed: each rule and rubric row with a hash of its definition and its cases. Commit it. After an update, `pnpm exec factory equipment inspect` compares the installed rules with that record and reports as `outdated` each added or changed rule the code breaks, with its files, and as a `note` each one the code keeps and each one that left. `pnpm exec factory standard compare` prints the same comparison. The `plan` skill offers a change named `adapt-to-rules-<version>` that adapts the code; once `factory line check` passes, the record moves to the new rules and `factory equipment inspect` stops reporting them. A project with no record yet is judged against every rule once.

## Migrating an app the Strangler Fig way

1. Rename the old app's folder to `apps/<app>-legacy`. In `factory.config.ts`, set its entry to `"<app>-legacy": { root: "apps/<app>-legacy", legacy: true }`.
2. Declare the new app at `apps/<app>` with its new schema.
3. Plan changes for the new app context by context. Copy the tests and code you need from the legacy app and adapt them to the new schema.
4. Confirm the new app runs and passes `pnpm exec factory line check --product <app>`.
5. Delete the legacy folder and its entry when the migration ends, or keep both while the old app still serves production.

To fix the old app during the migration, plan a change that names the legacy product as `x-product` and uses a schema that builds no product code.

## From 0.3 to 0.4

The workstream `clean-architecture` is now called `modules`; it owns the same rules and the entry. A plan written before 0.4 whose tasks name `clean-architecture` is reported not ready: rename those tasks to `modules`. A project's `factory.config.ts` that sets a topology under `workstreams` renames the key the same way. A configuration can now name its platform, `platform: "web"` or `platform: "node"`.
