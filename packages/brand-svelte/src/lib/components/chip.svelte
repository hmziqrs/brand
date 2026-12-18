<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import type { Snippet } from "svelte";
	import { cn } from "$brand/brand-utils.js";
	import Marker from "$brand/components/marker.svelte";
	import Tag from "$brand/components/tag.svelte";
	import { chip } from "@hmziqrs/brand-core/recipes";
	import type { ChipProps } from "@hmziqrs/brand-core/props";

	let {
		pressed,
		href,
		tone,
		count,
		class: className,
		children,
		...rest
	}: ChipProps & Omit<HTMLAttributes<HTMLElement>, keyof ChipProps | "class"> & { class?: string; children?: Snippet } = $props();

	const cls = $derived(cn(chip, className));
</script>

{#if href}
	<a {href} data-slot="chip" class={cls} {...rest}>
		{#if tone}<Marker class="size-1.75 border-[1.5px]" style={{ color: `var(--${tone})` }} />{/if}
		{@render children?.()}
		{#if count !== undefined}<Tag>{count}</Tag>{/if}
	</a>
{:else}
	<button type="button" aria-pressed={pressed} data-slot="chip" class={cls} {...rest}>
		{#if tone}<Marker class="size-1.75 border-[1.5px]" style={{ color: `var(--${tone})` }} />{/if}
		{@render children?.()}
		{#if count !== undefined}<Tag>{count}</Tag>{/if}
	</button>
{/if}
