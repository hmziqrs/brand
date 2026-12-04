<script lang="ts">
	import { type } from "@hmziq/brand-core/recipes";
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import { cn } from "$brand/utils.js";
	import type { HeroLedeProps } from "@hmziq/brand-core/props";

	let { class: className, children, ...rest }: HeroLedeProps & Omit<HTMLAttributes<HTMLParagraphElement>, keyof HeroLedeProps | "class"> & { class?: string; children?: Snippet } = $props();
</script>

<p data-slot="hero-lede" class={cn(type.lede, className)} {...rest}>
	{@render children?.()}
</p>
