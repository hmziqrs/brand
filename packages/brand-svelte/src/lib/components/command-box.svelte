<script lang="ts">
	import CopyRow from "./copy-row.svelte";
	import type { CommandBoxProps } from "@hmziqrs/brand-core/props";

	let { command, oncopied, onCopied, class: className, ...rest }: CommandBoxProps & { oncopied?: () => void; onCopied?: () => void; class?: string } = $props();
</script>

<CopyRow {...rest} value={command} kind="command" size="control" width="wide" copy="icon" oncopied={oncopied ?? onCopied} class={className} data-slot="command-box" />
