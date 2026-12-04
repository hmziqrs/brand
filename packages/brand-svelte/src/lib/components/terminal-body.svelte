<script lang="ts">
	import { cn, styleText } from "$brand/utils.js";
	import type { TerminalBodyProps } from "@hmziq/brand-core/props";

	let { class: className, style, children, ...rest }: TerminalBodyProps & { class?: string; children?: import("svelte").Snippet } & Record<string, unknown> = $props();
</script>

<div class={cn("min-h-50 overflow-x-auto px-5 py-5 font-mono text-sm leading-[1.9]", className)} style={typeof style === "string" ? style || undefined : styleText(style)} {...rest}>
	{@render children?.()}
</div>
