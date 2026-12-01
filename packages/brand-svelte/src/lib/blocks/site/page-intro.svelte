<!-- The top of an inner page: the title and one paragraph. Nothing sits above the title. -->
<script lang="ts">
	import { cn } from "$brand/utils.js";
	import type { Snippet } from "svelte";

	let { title, lede, children, class: className }: { title: Snippet; lede?: Snippet; children?: Snippet; class?: string } = $props();
</script>

<div class={cn("flex max-w-xl flex-col gap-6", className)}>
	<h1 class="text-title font-medium text-balance">{@render title()}</h1>
	{#if lede}<p class="max-w-[34rem] text-lg leading-relaxed text-muted-foreground">{@render lede()}</p>{/if}
	{@render children?.()}
</div>
