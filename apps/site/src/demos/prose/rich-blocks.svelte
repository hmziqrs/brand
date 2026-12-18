<script lang="ts">
	import RichBlocks from "@hmziqrs/brand-svelte/blocks/content/rich-blocks.svelte";
	import type { RichBlocksProps } from "@hmziqrs/brand-core/props";

	const blocks: RichBlocksProps["blocks"] = [
		["h", "Setup"],
		["p", "Install the package and run the build once."],
		["ol", ["Open the project folder.", "Run the build.", "Open the output."]],
		["h", "Commands"],
		["ul", ["Build with bun run build.", "Check the code with bun run lint."]],
		["code", "bash", "bun run build"],
		["caps", "Note", "Rich blocks take short text. Use docs blocks for tables and notes."],
		["defs", [["Prose", "Styles plain HTML.", "/docs/components/prose/#prose"], ["Bullets", "Vertical list with markers."]]],
	];
</script>

<RichBlocks {blocks} />
