---
"@hmziq/brand-core": patch
"@hmziq/brand-astro": patch
---

Feature: Svelte gains `SocialIcon` and `ThemedImage`, and `Byline` uses them. `FooterSocials`, `SiteFooter` and `CalmFooter` take `socials`, and `SiteFooter` takes `maker` and the calm variant, which `CalmFooter` now delegates to. Core's `SiteFooterProps` and `FooterSocialsProps` gain `socials` and `variant`; `PersonalHeroProps.socials` takes the core `PersonalSocialLink` (label and href), and each kit adds its icon.
