<script lang="ts">
	import DocsSearch from "@hmziqrs/brand-svelte/blocks/content/docs-search.svelte";

	const items = [
	  { title: "Rail", href: "/docs/components/rail/", slug: "components/rail", locale: "en", group: "Navigation" },
	  { title: "Tab strip", href: "/docs/components/tab-strip/", slug: "components/tab-strip", locale: "en", group: "Navigation" },
	  { title: "Nav bar", href: "/docs/components/nav-bar/", slug: "components/nav-bar", locale: "en", group: "Navigation" },
	  { title: "Tag", href: "/docs/components/tag/", slug: "components/tag", locale: "en", group: "Surfaces" },
	];
</script>

<DocsSearch {items} locale="en" hotkey={false} class="w-full max-w-[26rem]" />
