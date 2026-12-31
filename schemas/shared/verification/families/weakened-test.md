---
name: weakened-test
over: scenarios
questions:
  - question: every-row
    asks: Does the test hold every row and every value of the examples of this scenario, as the spec writes them?
---

A test was made to pass by asking less of the product.

Put the examples of the scenario beside the test. Count the rows of both, and compare each value. Then read the history of the test in this branch with `git log -p -- <file>`: a value that was loosened, a case that was skipped, an exact text that became a fragment, a wait that became longer.

A generated test has every row because a command writes it. Its steps are written by hand, so look there: a step may take a value and never use it, or treat two rows as one.

It is `clear` when you name the line of the test that holds the last row. It is a finding when a row or a value of the spec is absent, skipped or accepted in a looser form: quote the row as what was expected.

What it looks like:

- A step takes the expected text and only checks that some text is there, so every row passes with the same answer.
- One row of the examples failed, and its case is now skipped with a comment that says it is slow.
