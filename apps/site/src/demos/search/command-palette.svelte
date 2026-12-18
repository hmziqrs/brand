<script lang="ts">
	import CommandPalette from "@hmziqrs/brand-svelte/components/command-palette.svelte";

	const groups = [
	  {
	    heading: "Components",
	    items: [
	      { id: "search-box", title: "SearchBox", subtitle: "Search input with a leading magnifier icon", kind: "Component", href: "/docs/components/search/#search-box" },
	      { id: "docs-search", title: "DocsSearch", subtitle: "Search button that opens a dialog of docs results", kind: "Component", href: "/docs/components/search/#docs-search" },
	      { id: "command-palette", title: "CommandPalette", subtitle: "Palette with search field, grouped results and key hints", kind: "Component", href: "/docs/components/search/#command-palette" },
	    ],
	  },
	  {
	    heading: "Pages",
	    items: [
	      { id: "button", title: "Button", kind: "Page", href: "/docs/components/button/" },
	      { id: "input", title: "Input", kind: "Page", href: "/docs/components/input/" },
	    ],
	  },
	];
</script>

<CommandPalette {groups} modal={false} placeholder="Search pages" class="w-full max-w-[42rem]" />
