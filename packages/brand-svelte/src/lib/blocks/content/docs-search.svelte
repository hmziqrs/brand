<script lang="ts">
	import Search from "@lucide/svelte/icons/search";
	import { cn } from "$brand/utils.js";
	import type { DocsSearchProps } from "@hmziqrs/brand-core/props";

	let {
		label = "Search the docs",
		value = $bindable(""),
		onChange,
		class: className,
	}: DocsSearchProps & { value?: string; onChange?: (value: string) => void; class?: string } = $props();

	let field = $state<HTMLInputElement>();

	function input(event: Event) {
		value = (event.currentTarget as HTMLInputElement).value;
		onChange?.(value);
	}
</script>

<svelte:window onkeydown={(e) => (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey) ? (e.preventDefault(), field?.focus()) : undefined)} />

<div data-slot="docs-search" class={cn("ml-2 hidden h-9 min-w-56 items-center gap-2 rounded-control border border-input pr-2 pl-3 text-sm transition-colors focus-within:border-foreground/30 md:flex", className)}>
	<Search class="lucide size-3.75 shrink-0 text-muted-foreground" />
	<input bind:this={field} type="search" aria-label={label} placeholder={label} {value} oninput={input} class="w-full bg-transparent text-foreground outline-none placeholder:text-muted-foreground" />
	<kbd class="ml-auto hidden h-5 shrink-0 items-center rounded-control border px-2 py-0 font-sans text-xs text-muted-foreground lg:inline-flex">⌘K</kbd>
</div>
