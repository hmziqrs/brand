<script lang="ts">
	import { delayed } from "$brand/blocks/app/state.svelte.js";
	import { cn } from "$brand/utils.js";
	import type { Snippet } from "svelte";
	import type { DataStateProps } from "@hmziq/brand-core/props";

	let {
		status,
		isEmpty = false,
		loading,
		error,
		empty,
		delay = 300,
		loadingLabel = "Loading",
		children,
		class: className,
	}: DataStateProps & {
		loading: Snippet;
		error: Snippet;
		empty?: Snippet;
		children: Snippet;
		class?: string;
	} = $props();

	// Read once at setup: changing `delay` later has no effect.
	// svelte-ignore state_referenced_locally
	const showSkeleton = delayed(() => status === "pending", delay);
</script>

<div
	data-slot="data-state"
	class={cn("min-w-0", className)}
	aria-busy={status === "pending" || undefined}
>
	{#if status === "error"}
		{@render error()}
	{:else if status === "pending" && showSkeleton.current}
		<span class="sr-only" role="status">{loadingLabel}</span>
		{@render loading()}
	{:else if status === "pending"}
		<!-- Still inside the delay: a fast load simply appears. -->
	{:else if isEmpty && empty}
		{@render empty()}
	{:else}
		{@render children()}
	{/if}
</div>
