<script lang="ts">
	import ShellParts from "./shell-parts.svelte";

	let { command }: { command: string } = $props();
</script>

<code class="font-mono">
	<span class="text-primary select-none">$ </span>
	<ShellParts {command} />
</code>
