<script lang="ts">
	import SearchModal from "@hmziqrs/brand-svelte/components/search-modal.svelte";

	const results = [
	  { id: "search-box", title: "SearchBox", excerpt: "Search input with a leading magnifier icon", kind: "Component", href: "/docs/components/search/#search-box" },
	  { id: "docs-search", title: "DocsSearch", excerpt: "Search button that opens a dialog of docs results", kind: "Component", href: "/docs/components/search/#docs-search" },
	  { id: "ui-command", title: "UiCommand", excerpt: "Filterable command list with groups and shortcut hints", kind: "Component", href: "/docs/components/search/#ui-command" },
	  { id: "command-palette", title: "CommandPalette", excerpt: "Palette with search field, grouped results and key hints", kind: "Component", href: "/docs/components/search/#command-palette" },
	  { id: "search-modal", title: "SearchModal", excerpt: "Dialog with search field and results over a dimmed page", kind: "Component", href: "/docs/components/search/#search-modal" },
	];

	let query = $state("");
	const shown = $derived(
		results.filter((item) => `${item.title} ${item.excerpt}`.toLowerCase().includes(query.trim().toLowerCase())),
	);
</script>

<div class="flex min-w-0 flex-col gap-3">
	<p class="text-sm text-muted-foreground">Press ⌘K or Ctrl K to open the search.</p>
	<SearchModal {query} results={shown} onquery={(value) => (query = value)} />
</div>
