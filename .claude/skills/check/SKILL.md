---
name: check
description: Run the project's "done" checklist - lint, typecheck and the Jest suite - and report whether the work is ready. Use before declaring any task finished.
---

# Check

Run these from the project root, one after another, and keep going even if one fails so the user gets the full picture:

1. `npx expo lint`
2. `npx tsc --noEmit`
3. `npm test`

Then report, briefly:

- **Lint**: pass, or the errors (file:line and rule)
- **Typecheck**: pass, or the errors
- **Tests**: passed / failed / total. AGENTS.md records the expected count; if the total changed, say by how much and whether that's expected from the current work.
- **Suite health**: the Jest output must have **no** `console.error` / `console.warn` output, **no** "not wrapped in act(...)" warnings and **no** "A worker process has failed to exit gracefully" warning. Any of these counts as a failure even if every test passed.

If anything failed, say what you'd fix and ask before making the change, unless the user asked you to fix problems as part of the check.

If the test count changed for good, update the count in the Testing section of AGENTS.md.
