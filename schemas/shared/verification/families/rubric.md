---
name: rubric
over: changed-files
---

The code breaks a rule of the architecture that no linter can decide. Each question is a row of the rubric of this product, asked over the files of its layers.

Read the whole file before you answer, and open what it imports when the question is about who should own something. Answer the question that is asked and no other: a file may break one row and hold the rest.

The question describes the fault, so a yes is a finding and a no is `clear`. For `clear`, name the line you would show to someone who says the opposite. It is `not applicable` when the file holds nothing the row speaks of. For a finding, name the first line that breaks the row, and quote the rule from the rubric as what was expected.

The decision model asks the same rows at another checkpoint, from one file at a time. You can follow an import and it cannot: look first where a rule crosses from one file to another.

What it looks like:

- A use case adds up two amounts and decides which one wins, although an entity of its module holds both.
- A class of the core has the name of the service that answers today, so it would have to be renamed with the provider.
