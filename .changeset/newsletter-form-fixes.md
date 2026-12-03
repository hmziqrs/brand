---
"@hmziq/brand-core": patch
"@hmziq/brand-astro": patch
---

Fix: `NewsletterForm` with a `captcha` slot fails closed: it sends nothing until the captcha has written a named field with a value, including while the widget's script is still loading (before, no field at all let the form through). `note={false}` leaves out the config's note, for a card that already says it. A 429 that names no wait now waits `retryAfter` seconds, from the prop or the newsletter config's new `retryAfter`, default 600 (ten minutes; it was 60).
