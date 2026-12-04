<script lang="ts">
	import { type } from "@hmziq/brand-core/recipes";
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import { cn } from "$brand/utils.js";
	import type { KickerProps } from "@hmziq/brand-core/props";

	let { class: className, children, ...rest }: KickerProps & Omit<HTMLAttributes<HTMLParagraphElement>, keyof KickerProps | "class"> & { class?: string; children?: Snippet } = $props();
</script>

<p data-slot="kicker" class={cn(type.small, className)} {...rest}>{@render children?.()}</p>
