<script lang="ts">
	import { cn } from "$brand/utils.js";
	import Segmented from "$brand/components/segmented.svelte";
	import CommandBar from "$brand/components/command-bar.svelte";
	import Checks from "./checks.svelte";
	import type { InstallBlockProps } from "@hmziqrs/brand-core/props";

	let {
		commands,
		items,
		class: className,
	}: InstallBlockProps & { class?: string } = $props();

	let pm = $state<string | null>(null);
	const current = $derived(commands.find(([manager]) => manager === pm) ?? commands[0]);
</script>

<div data-slot="install-block" class={cn("flex max-w-[52rem] flex-col gap-4", className)}>
	<Segmented
		label="Package manager"
		value={current[0]}
		onValueChange={(v) => (pm = v)}
		options={commands.map(([manager]) => ({ value: manager, label: manager }))}
	/>
	<CommandBar command={current[1]} />
	<Checks {items} />
</div>
