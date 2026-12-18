<script lang="ts">
	import DocsSearch from "@hmziqrs/brand-svelte/blocks/content/docs-search.svelte";

	const items = [
	  { title: "Search", href: "/docs/components/search/", slug: "components/search", locale: "en", group: "Actions & inputs" },
	  { title: "Button", href: "/docs/components/button/", slug: "components/button", locale: "en", group: "Actions & inputs" },
	  { title: "Input", href: "/docs/components/input/", slug: "components/input", locale: "en", group: "Actions & inputs" },
	  { title: "Field", href: "/docs/components/field/", slug: "components/field", locale: "en", group: "Actions & inputs" },
	];
</script>

<DocsSearch {items} locale="en" hotkey={false} class="w-full max-w-[26rem]" />
