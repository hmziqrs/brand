<script lang="ts">
	import { type } from "@hmziq/brand-core/recipes";
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import { cn } from "$brand/utils.js";
	import type { HeroNotesProps } from "@hmziq/brand-core/props";

	let { class: className, children, ...rest }: HeroNotesProps & Omit<HTMLAttributes<HTMLDivElement>, keyof HeroNotesProps | "class"> & { class?: string; children?: Snippet } = $props();
</script>

<div data-slot="hero-notes" class={cn("flex flex-wrap items-center gap-x-5 gap-y-2", type.small, className)} {...rest}>
	{@render children?.()}
</div>
