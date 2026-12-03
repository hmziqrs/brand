<script lang="ts">
	import SiteHead from '$brand/blocks/site/site-head.svelte';
	import ReleaseTimelinePage from '$brand/blocks/content/release-timeline-page.svelte';
	import { changelog, releases } from '#lib/example.js';
</script>

<SiteHead site="svelte-app" title="Changelog · svelte-app" description="Every release, every change. Example content." url="https://example.com/changelog" />

<ReleaseTimelinePage {releases} {...changelog} filters />
