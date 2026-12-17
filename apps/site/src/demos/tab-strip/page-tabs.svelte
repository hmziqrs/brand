<script lang="ts">
	import { PageTabs } from "@hmziqrs/brand-svelte";

	const href = "/docs/components/tab-strip/#page-tabs";
</script>

<PageTabs
	label="Project"
	tabs={[
		{ label: "Overview", href, active: true },
		{ label: "Members", href, count: 12 },
	]}
/>
