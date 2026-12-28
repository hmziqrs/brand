# Social images: the upload list

Every file here is generated (`bun run render-assets --only social`). Uploads are done by hand, from this list.

## The accounts

Personal accounts: GitHub `hmziqrs`, X `@hmziqrs`, LinkedIn `in/hmziqrs`.

| Account | Photo | Cover |
| --- | --- | --- |
| X `@hmziqrs` | `avatars/hmziq-400x400.png` | `x/header-1500x500.png` |
| LinkedIn `in/hmziqrs` | `avatars/hmziq-400x400.png` | `linkedin/background-1584x396.png` |
| GitHub `hmziqrs` | `avatars/hmziq-400x400.png` | — |

## GitHub repo previews

Upload each PNG manually in GitHub under **Repository → Settings → General → Social preview → Edit → Upload an image** (GitHub has no REST/GraphQL API to set repository social previews).

| Repo | File |
| --- | --- |
| `hmziqrs/brand` | `github/brand-1280x640.png` |
| `hmziqrs/claude-multi` | `github/claude-multi-1280x640.png` |

No preview exists for freeoxide, gpui-starter, gpui-query yet; each renders and uploads the day its repository name is confirmed. Files are PNG under 1 MB, as GitHub asks.

## Site cards

Each site's cards go live when that site serves its own head; until then they stay files here.

| Site | og:image | X card |
| --- | --- | --- |
| hmziq | `sites/hmziq/og-1200x630.png` | `sites/hmziq/x-1200x675.png` |
| Blog | `sites/blog/og-1200x630.png` | `sites/blog/x-1200x675.png` |
| Labs | `sites/labs/og-1200x630.png` | `sites/labs/x-1200x675.png` |
| freeoxide | `sites/freeoxide/og-1200x630.png` | `sites/freeoxide/x-1200x675.png` |
| gpui-starter | `sites/gpui-starter/og-1200x630.png` | `sites/gpui-starter/x-1200x675.png` |
| gpui-query | `sites/gpui-query/og-1200x630.png` | `sites/gpui-query/x-1200x675.png` |
| gpui-form | `sites/gpui-form/og-1200x630.png` | `sites/gpui-form/x-1200x675.png` |
| claude-multi | `sites/claude-multi/og-1200x630.png` | `sites/claude-multi/x-1200x675.png` |
| supernsh | `sites/supernsh/og-1200x630.png` | `sites/supernsh/x-1200x675.png` |
| supermotion | `sites/supermotion/og-1200x630.png` | `sites/supermotion/x-1200x675.png` |
| scode | `sites/scode/og-1200x630.png` | `sites/scode/x-1200x675.png` |
| oxlabs | `sites/oxlabs/og-1200x630.png` | `sites/oxlabs/x-1200x675.png` |

## Blog covers

`blog/cover-sample-1200x675.png`, `blog/og-sample-1200x630.png`, `blog/og-sample-rings-1200x630.png`, and `blog/og-sample-page-1200x630.png` prove the cover templates (`assets/social/source/post-cover.ts`); real covers render per post from its title and date.

## Facebook

`facebook/cover-sample-1702x630.png` proves the cover template (`assets/social/source/site-cover.ts`), at twice the 851 by 315 Facebook asks for. The name stays in the middle third, so the phone and computer crops keep it.

## YouTube

`youtube/thumbnail-sample-3840x2160.png` proves the 16:9 thumbnail template (`assets/social/source/thumbnail.ts`); real thumbnails render per video from its title. Nothing uploads until the channel is confirmed.

## Avatars

One per site (`avatars/<site>-400x400.png`), for any account a site opens later. Each keeps the mark's content inside the centered 40% circle, so platform circle crops are safe.
