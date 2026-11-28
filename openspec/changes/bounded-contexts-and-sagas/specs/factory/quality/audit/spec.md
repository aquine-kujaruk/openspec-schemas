## REMOVED Requirements

### Requirement: review-apart-from-verdict · review exits zero and runs after the deterministic tools

**Reason**: the use case moves to the bounded context `audit` (decision `factory-bounded-contexts`).

**Migration**: `openspec/specs/factory/audit/audit/spec.md` holds it.

### Requirement: review-needs-configured-key · review refuses to run without the configured key

**Reason**: the use case moves to the bounded context `audit` (decision `factory-bounded-contexts`).

**Migration**: `openspec/specs/factory/audit/audit/spec.md` holds it.

### Requirement: review-scopes-touched-files · review judges only the files touched since its last pass

**Reason**: the use case moves to the bounded context `audit` (decision `factory-bounded-contexts`).

**Migration**: `openspec/specs/factory/audit/audit/spec.md` holds it.

### Requirement: review-narrows-to-lines · review narrows every finding from files to lines

**Reason**: the use case moves to the bounded context `audit` (decision `factory-bounded-contexts`).

**Migration**: `openspec/specs/factory/audit/audit/spec.md` holds it.

### Requirement: review-finding-names-row-and-certainty · every review warning names its row, certainty, file and lines

**Reason**: the use case moves to the bounded context `audit` (decision `factory-bounded-contexts`).

**Migration**: `openspec/specs/factory/audit/audit/spec.md` holds it.

### Requirement: review-rows-are-generic · rubric questions name no product

**Reason**: the use case moves to the bounded context `audit` (decision `factory-bounded-contexts`).

**Migration**: `openspec/specs/factory/audit/audit/spec.md` holds it.

### Requirement: review-asks-core-and-schema-rows · review asks the rows of the core and the rows of the schema

**Reason**: the use case moves to the bounded context `audit` (decision `factory-bounded-contexts`).

**Migration**: `openspec/specs/factory/audit/audit/spec.md` holds it.

### Requirement: review-judges-declared-modules · review judges the modules the product declares

**Reason**: the use case moves to the bounded context `audit` (decision `factory-bounded-contexts`).

**Migration**: `openspec/specs/factory/audit/audit/spec.md` holds it.

### Requirement: review-reports-incomplete · a review that judged nothing or skipped a row says so

**Reason**: the use case moves to the bounded context `audit` (decision `factory-bounded-contexts`).

**Migration**: `openspec/specs/factory/audit/audit/spec.md` holds it.
