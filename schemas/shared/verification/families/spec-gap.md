---
name: spec-gap
over: requirements
questions:
  - question: every-sentence
    asks: Does the code do every sentence of this requirement, and what the plan says of it?
---

The code does less than a sentence of a spec, or than a row of the plan, asks for.

Take the requirement sentence by sentence, with each row of its examples. For each sentence, find the code that serves it, from the entry to the answer the person gets, and name the line that decides it. Then read what the plan says of the same behaviour: a row of a table, a limit, a default, a text. Do not stop at the first sentence that holds, because the one that is missing is seldom the first.

A name that promises the behaviour proves nothing: read what the code does. A passing test proves nothing either, because another checkpoint judges the tests.

It is `clear` when every sentence has its code, and you name the line that serves the hardest one. It is a finding when a sentence has no code, or has code that does something else: quote the sentence as what was expected.

What it looked like when it was missed:

- The spec said that a refused operation tells the person why. The code refused it and showed the same notice for every cause.
- A row of the plan gave a default for a value nobody chose. The code took the value when it was given, and failed when it was not.
