<script module lang="ts">
	import { defineMeta } from "@storybook/addon-svelte-csf";
	import Gallery from "./gallery.svelte";
	import type { Area } from "./roster";

	const { Story } = defineMeta({
		id: "catalog",
		title: "Catalog",
		component: Gallery,
		parameters: { layout: "fullscreen" },
	});
</script>

{#snippet template(args: { area: Area }, context: { globals: Record<string, unknown> })}
	<Gallery
		area={args.area}
		theme={typeof context.globals.theme === "string" ? context.globals.theme : undefined}
		locale={typeof context.globals.locale === "string" ? context.globals.locale : undefined}
	/>
{/snippet}

<Story name="Navigation" args={{ area: "navigation" }} {template} />
<Story name="Code & Copy" args={{ area: "code" }} {template} />
<Story name="Inputs & Controls" args={{ area: "inputs" }} {template} />
<Story name="Feedback" args={{ area: "feedback" }} {template} />
<Story name="Cards & Surfaces" args={{ area: "surfaces" }} {template} />
<Story name="Content & Docs" args={{ area: "content" }} {template} />
<Story name="Site Sections" args={{ area: "sections" }} {template} />
<Story name="App" args={{ area: "app" }} {template} />
