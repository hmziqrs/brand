<script lang="ts">
	import ShellParts from "./shell-parts.svelte";
	import type { CommandProps } from "@hmziqrs/brand-core/props";

	let { command }: CommandProps = $props();
</script>

<code class="font-mono">
	<span class="text-brand-ink select-none">$ </span>
	<ShellParts {command} />
</code>
