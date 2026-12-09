<script lang="ts">
	import { cn } from "$brand/utils.js";
	import Command from "./command.svelte";
	import CopyButton from "./copy-button.svelte";
	import type { CommandBarProps } from "@hmziqrs/brand-core/props";

	let {
		command,
		copy = true,
		onCopied,
		class: className,
	}: CommandBarProps & { onCopied?: () => void; class?: string } = $props();
</script>

<div data-slot="command-bar" class={cn("flex w-fit max-w-full min-w-0 items-center gap-4 rounded-card border pl-6 text-sm", copy ? "py-2 pr-2" : "py-3 pr-6", className)}>
	<div class="min-w-0 flex-1 overflow-x-auto whitespace-nowrap">
		<Command {command} />
	</div>
	{#if copy}<CopyButton text={command} label="Copy" {onCopied} />{/if}
</div>
