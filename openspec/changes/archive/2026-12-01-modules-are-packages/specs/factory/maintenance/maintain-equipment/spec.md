## ADDED Requirements

### Requirement: Setup reports the workspace tool a product with module packages lacks

`@by:agent`

For each product whose module packages setting is on, setup SHALL report as `missing` the `vite-plus` package at the version the package pins when the project does not declare it at that version, naming the version, and SHALL report a Node the tool does not support (it needs `^22.18.0 || ^24.11.0 || >=26.0.0`). A project with no such product SHALL NOT be asked for it. Setup SHALL NOT install it.

#### Scenario Outline: a product with module packages `<packages>` whose project declares `<declared>` is reported `<report>`

- **GIVEN** a product whose module packages setting is `<packages>` <!-- productModulePackagesSetting -->
- **AND** the project declares `<declared>` <!-- projectDeclaresPackages -->
- **WHEN** setup runs without repair <!-- runSetupWithoutRepair -->
- **THEN** it reports `<requirement>` as `<report>` <!-- reportsRequirementAs -->
- **AND** it exits with status `<status>` <!-- setupExitStatus -->

##### Examples:

  | packages | declared         | requirement        | report       | status |
  | on       | nothing          | the workspace tool | missing      | 1      |
  | on       | vite-plus@1.8.0  | the workspace tool | not reported | 0      |
  | on       | vite-plus@1.7.0  | the workspace tool | missing      | 1      |
  | off      | nothing          | the workspace tool | not reported | 0      |
