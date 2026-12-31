---
name: input-boundary
over: entries
layers:
  - handlers
  - e2e
questions:
  - question: odd-values
    asks: Does the entry answer as the spec says to values that are empty, absent, huge, repeated or of another type?
  - question: declared-against-taken
    asks: Does what the entry declares that it takes and gives match what it takes and gives?
  - question: both-sides
    asks: Do the side that calls and the side that answers agree on the names, the types and the errors?
---

What enters the product is not what the code expects of it.

List every value the entry takes: the path, the query, the body, the headers, the arguments. For each one, try in your head the empty one, the absent one, one of another type, one too long and one with characters nobody expected. Follow it to the line that accepts or refuses it, and compare that answer with the spec.

Then put what the entry declares beside what it does: its schema, its usage line, its types. At last, find who calls it, and compare the names, the types and the failures each side knows.

When the file is an end-to-end test, it stands for the entry it calls: judge that entry.

It is `clear` when you name the line that refuses or takes the oddest value. It is `not applicable` when the entry takes nothing, or when nothing of this change calls it. It is a finding when a value gets an answer the spec does not give, or when two descriptions of the same entry differ: name both places.

What it looked like when it was missed:

- A text made only of spaces passed as a name, because the check asked for one character at least.
- The declared schema said that a field was optional, and the entry failed without it.
