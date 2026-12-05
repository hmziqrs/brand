---
"@hmziq/brand-core": patch
---

Fix: state races found by a TLA+ audit. The theme runtime follows what storage holds when another tab writes, so a late storage event no longer undoes a newer choice. `onConsent` no longer runs on a grant that a later `writeConsent` in the same dispatch took back. The live carousel plays on the first Play press under reduced motion, counts time once when `onIndex` moves focus, and ignores `select` after `destroy` or with no scenes. `mountEach` keeps mounting and unmounting the other elements when one callback throws, and reports the error.
