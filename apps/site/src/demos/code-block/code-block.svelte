<script lang="ts">
	import CodeBlock from "@hmziqrs/brand-svelte/components/code-block.svelte";
	import type { CodeBlockFile } from "@hmziqrs/brand-core/props";

	const files: CodeBlockFile[] = [
		{ label: "Install", lang: "bash", code: "bun add @hmziqrs/brand-svelte" },
		{
			label: "Save.svelte",
			lang: "svelte",
			code: `import { Button } from "@hmziqrs/brand-svelte/ui/button";

<Button>Save</Button>`,
		},
	];
</script>

<CodeBlock {files} />
