<script lang="ts">
  import LivePages from "$brand/blocks/live/live-pages.svelte";
  import { livePageLinks } from "@hmziq/brand-core/live-pages";
  import type { LivePagesProps } from "@hmziq/brand-core/props";
  let { variant = "overview", autoplay = true, links = livePageLinks, wordmark }: LivePagesProps = $props();
</script>

<LivePages {variant} {autoplay} {links} {wordmark} />
