<script lang="ts">
	import ConsentBanner from "@hmziqrs/brand-svelte/components/consent-banner.svelte";

	const kinds = [
		{ id: "analytics", label: "Analytics", body: "Counts page views so we can see which pages are read." },
		{ id: "preferences", label: "Preferences", body: "Remembers your theme and layout choices." },
	];
</script>

<div class="flex w-full min-w-0 flex-col gap-4">
	<ConsentBanner {kinds} floating={false} storageKey="docs-notice-consent-svelte" />
</div>
