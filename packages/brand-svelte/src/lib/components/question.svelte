<script lang="ts">
	import type { QuestionProps } from "@hmziq/brand-core/props";
	import type { HTMLAttributes } from "svelte/elements";
	import Minus from "@lucide/svelte/icons/minus";
	import Plus from "@lucide/svelte/icons/plus";
	import { cn } from "$brand/utils.js";
	import Marker from "./marker.svelte";
	import Tag from "./tag.svelte";

	let {
		question,
		open = false,
		number,
		topic,
		class: className,
		children,
		...rest
	}: Omit<QuestionProps, "question"> & Omit<HTMLAttributes<HTMLDetailsElement>, keyof QuestionProps | "children"> & {
		question?: string | import("svelte").Snippet;
		children?: import("svelte").Snippet;
		class?: string;
	} = $props();
</script>

<details data-slot="question" {open} class={cn("group/q border-b", className)} {...rest}>
	<summary class="flex cursor-pointer list-none items-center gap-3 rounded-sm py-5 font-medium transition-colors outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
		{#if number === undefined}
			<Marker class="text-muted-foreground group-open/q:bg-current group-open/q:text-primary" />
		{:else}
			<span class="min-w-8 tabular-nums text-primary">{String(number).padStart(2, "0")}</span>
		{/if}
		<span>{#if typeof question === "string"}{question}{:else if question}{@render question()}{/if}</span>
		{#if topic}<Tag class="ml-auto">{topic}</Tag>{/if}
		<span class={cn("text-muted-foreground", topic ? "ml-3" : "ml-auto")} aria-hidden="true">
			<Plus class="lucide size-4 group-open/q:hidden" />
			<Minus class="lucide hidden size-4 group-open/q:block" />
		</span>
	</summary>
	<div class={cn("max-w-2xl pr-8 pb-5 text-sm leading-[1.7] text-muted-foreground", number === undefined ? "pl-6" : "pl-11")}>{@render children?.()}</div>
</details>
