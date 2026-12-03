---
"@hmziq/brand-astro": minor
---

Breaking: the post pieces change shape. PostHeader renders the h1 first, then the lede, the facts row, the byline and tags, then the cover; `back` is ignored (the way back sits under the byline in PostArticle), `summary` is now `lede`, `layout` is now `width`, and it adds `align` and `coverMode: "frame" | "band"` (the band runs the cover full width, then pins it under the nav as a strip). PostArticle takes the body in its default slot, set in `<Prose size="post">` beside the contents rail, with `toc`, `author`, `share`, `back`, `related`, `newsletter` and `header`; `intro`, `tldr`, `sections` and `quote` still render for one release when the slot is empty. Byline takes `author` (`name`, `symbol`, `links` deprecated). PictureCard titles are an h3 by default (`as`), take `summary` (`dek` deprecated), `image` and `size="row"`. ShareBar's X link sends `via` from the config's X handle and takes `networks`. Prose takes its styles from core's `prose.css`, sized by `size="post" | "page" | "compact"`, with `copy` for code blocks.

Migrate:
- Write the post body inside `<PostArticle post={...} url={...} toc={...}><Content /></PostArticle>` and remove your own Container, rail grid, `max-w-[40rem]`, `sticky top-24`, ShareBar, Byline and related-posts markup.
- On PostHeader: `summary` to `lede`, `layout="wide"` to `width="wide"`, and move `back` to PostArticle.
- On PictureCard: `dek` to `summary`.
- On Byline: `name`/`symbol`/`links` to `author={{ name, symbol, socials }}`.
- Drop Prose overrides such as `gap-*`, `text-[...]`, `[&_h2]:...` and `[&_p]:leading-...`; pick a `size` instead.
