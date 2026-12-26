<script lang="ts">
	import { cn } from "$brand/brand-utils.js";
	import type { WindowChromeProps } from "@hmziqrs/brand-core/props";
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";

	let {
		title,
		dots = true,
		icon,
		actions,
		class: className,
		...rest
	}: Omit<WindowChromeProps, "title"> &
		Omit<HTMLAttributes<HTMLDivElement>, keyof WindowChromeProps | "title" | "children"> & {
			title: string | Snippet;
			icon?: Snippet;
			actions?: Snippet;
			class?: string;
		} = $props();
</script>

<div data-slot="window-chrome" class={cn("relative grid h-11 min-w-0 grid-cols-[1fr_minmax(0,auto)_1fr] items-center gap-3 border-b border-foreground/10 px-4 text-sm text-foreground/70 select-none", className)} {...rest}>
	<span data-slot="window-chrome-start" class="flex items-center gap-3">
		{#if dots}
			<span aria-hidden="true" data-slot="window-chrome-dots" class="flex shrink-0 gap-2"><i class="size-3 rounded-full bg-red"></i><i class="size-3 rounded-full bg-yellow-fill"></i><i class="size-3 rounded-full bg-green"></i></span>
		{/if}
		<span data-slot="window-chrome-icon" class="flex shrink-0 items-center text-muted-foreground empty:hidden [&>svg]:size-4 [&>svg]:shrink-0">{#if icon}{@render icon()}{/if}</span>
	</span>
	<span data-slot="window-chrome-title" class="min-w-0 truncate text-center">{#if typeof title === "string"}{title}{:else}{@render title()}{/if}</span>{" "}
	<span data-slot="window-chrome-actions" class="flex items-center gap-2 justify-self-end empty:hidden">{#if actions}{@render actions()}{/if}</span>
</div>
