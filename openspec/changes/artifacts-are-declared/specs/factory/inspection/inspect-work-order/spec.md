## ADDED Requirements

### Requirement: Verify leaves its evidence outside the change

`@by:person`

The verify phase SHALL record a passing verdict as the digest of the verified code in the change's metadata (`x-verified`), SHALL remove it when the change is not verified, and SHALL write the readable evidence to a file under the system's temporary folder, printing its path, so that it goes into the pull request. It SHALL write no file into the change's folder.

#### Scenario Outline: verifying a change `<verdict>` records `<metadata>` and writes `<files>` file(s) into the change

- **GIVEN** a built change with `<scenarios>` scenario(s) <!-- builtChangeWithScenarios -->
- **AND** `<passing>` of them pass their acceptance test <!-- scenariosPassing -->
- **AND** every check of its workstreams passes <!-- everyCheckPasses -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** the change is reported `<verdict>` <!-- changeReportedAs -->
- **AND** its metadata records `<metadata>` <!-- metadataRecords -->
- **AND** verify wrote `<files>` file(s) into the change's folder <!-- filesWrittenIntoChange -->

##### Examples:

  | scenarios | passing | verdict      | metadata               | files |
  | --------- | ------- | ------------ | ---------------------- | ----- |
  | 3         | 3       | verified     | the digest of the code | 0     |
  | 3         | 2       | not verified | no verification        | 0     |
