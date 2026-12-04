---
"@hmziq/brand-core": patch
"@hmziq/brand-astro": patch
"@hmziq/brand-svelte": patch
---

Feature: Astro gains `CryptoDonate`, a port of the Svelte donate card, with all four looks (panel, compact, rows, band), the native coin picker and the wallet send flow.
Feature: The donate card's chain and wallet data, wallet discovery and selection helpers move to core `@hmziq/brand-core/donate/chains`, `donate/wallets` and `donate/state`; the Svelte kit re-exports them so existing imports keep working.
