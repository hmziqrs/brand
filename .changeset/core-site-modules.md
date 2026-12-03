---
"@hmziq/brand-core": patch
---

Feature: new core modules, each its own export. `site` (`defineSite`, the site config with `link`, `isCurrent`, `isExternal`, `topicTone`, `date` and `handle`), `vocabulary` (the shared types: `Picture`, `Link`, `NavItem`, `Social`, `Author`, `Newsletter`, `PostItem`, `TocItem`, `Channel` and the rest), `recipes` (the `type` class strings, `focusRing`, `measure`, `rail`, `iconSize`), `social` (the platform registry, `socialIcon`, `shareHref`, `shareOrder`), `theme`, `page` (`onPage`, `mountEach`), `paths` (`joinBase`, `stripBase`, `absoluteUrl`), `head` (`headTags` on one origin, `themeColors`), `structured-data` (JSON-LD), `icon-pack` (`webManifest`), `consent`, `format` (`formatDate`, `isoDate`), `vite` (`brandSite`, `brandTextures`) and `prose.css`. `simple-icons` is now a core dependency.
