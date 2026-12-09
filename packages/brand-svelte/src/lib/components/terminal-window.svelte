<script lang="ts">
	import { cn } from "$brand/utils.js";
	import SquareTerminal from "@lucide/svelte/icons/square-terminal";
	import type { TerminalWindowProps } from "@hmziqrs/brand-core/props";
	import type { HTMLAttributes } from "svelte/elements";

	let {
		title,
		icon,
		actions,
		class: className,
		children,
		...rest
	}: Omit<TerminalWindowProps, "title"> & Omit<HTMLAttributes<HTMLDivElement>, keyof TerminalWindowProps> & {
		title: import("svelte").Snippet | string;
		icon?: import("svelte").Snippet;
		actions?: import("svelte").Snippet;
		class?: string;
		children?: import("svelte").Snippet;
	} = $props();
</script>

<div data-slot="terminal" class={cn("dark min-w-0 overflow-hidden rounded-card border bg-background text-foreground", className)} {...rest}>
	<div class="flex h-10 items-center gap-2 border-b pr-2 pl-4 text-sm text-muted-foreground [&>svg]:size-4">
		{#if icon}{@render icon?.()}{:else}<SquareTerminal class="lucide" />{/if}
		<span class="min-w-0 truncate">{#if typeof title === "string"}{title}{:else}{@render title()}{/if}</span>
		{#if actions}<span class="ml-auto flex gap-1">{@render actions()}</span>{/if}
	</div>
	{@render children?.()}
</div>
