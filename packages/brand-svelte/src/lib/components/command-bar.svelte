<script lang="ts">
	import CopyRow from "./copy-row.svelte";
	import type { CommandBarProps } from "@hmziqrs/brand-core/props";

	let {
		command,
		copy = true,
		labels,
		oncopied,
		onCopied,
		class: className,
		...rest
	}: CommandBarProps & { oncopied?: () => void; onCopied?: () => void; class?: string } = $props();
</script>

<CopyRow {...rest} value={command} kind="command" size="card" width="fit" copy={copy ? "label" : "none"} {labels} oncopied={oncopied ?? onCopied} class={className} data-slot="command-bar" />
