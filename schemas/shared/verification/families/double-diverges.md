---
name: double-diverges
over: changed-files
layers:
  - integration
questions:
  - question: as-the-real-one
    asks: Does this double answer as the real adapter does, failures included?
---

A double in memory answers something the real thing would not, so every test over it proves a product that does not exist.

Open the interface that both implement, then the double and the real adapter side by side. Compare them method by method: what each gives when there is nothing, when the same thing is asked twice, when a value is refused and when the other side fails. Compare the order of a list and the form of a date or an amount too.

For the real adapter, read what the other side documents or what its contract test pins. Do not take the word of the double.

It is `clear` when you name the line of the double whose behaviour is hardest to get right, and the real one does the same. It is `not applicable` when the file holds no double, as most tests do. It is a finding when one of them gives, refuses or orders something the other does not: name the line of the double, and the place of the real one as what was expected.

What it looked like when it was missed:

- The double answered an empty list for a record that is not there, and the real server answered an error.
- The double kept what it was given as it came, and the real server cut the text at a limit.
