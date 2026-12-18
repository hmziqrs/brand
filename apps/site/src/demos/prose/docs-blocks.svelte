<script lang="ts">
	import DocsBlocks from "@hmziqrs/brand-svelte/blocks/content/docs-blocks.svelte";
	import type { DocsBlock } from "@hmziqrs/brand-core/docs-reference";

	const blocks: DocsBlock[] = [
		{ kind: "h2", id: "setup", text: "Setup" },
		{ kind: "p", html: "Install the package, then open the project." },
		{
			kind: "list",
			ordered: false,
			items: [{ html: "Use bun for installs." }, { html: "Run the build once." }],
		},
		{ kind: "code", files: [{ label: "Terminal", lang: "bash", code: "bun run build" }] },
		{ kind: "aside", tone: "note", title: "Note", blocks: [{ kind: "p", html: "The build output goes to the dist folder." }] },
		{
			kind: "table",
			head: ["Command", "Use"],
			rows: [
				["bun run build", "Build the site"],
				["bun run lint", "Check the code"],
			],
		},
	];
</script>

<DocsBlocks {blocks} prefix="docs" html={(s: string) => s} />
