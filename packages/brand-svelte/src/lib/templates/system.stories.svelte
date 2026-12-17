<script module lang="ts">
	import { defineMeta } from "@storybook/addon-svelte-csf";
	import SystemOverview from "./system-overview.svelte";

	const { Story } = defineMeta({
		id: "system-overview",
		title: "Primitives/Foundations/System overview",
		parameters: { layout: "fullscreen" },
	});
</script>

<Story name="All components" asChild>
	<SystemOverview />
</Story>
