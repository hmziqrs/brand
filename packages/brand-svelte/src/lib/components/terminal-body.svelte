<script lang="ts">
	import { cn, styleText } from "$brand/brand-utils.js";
	import type { TerminalBodyProps } from "@hmziqrs/brand-core/props";
	import { focusRing } from "@hmziqrs/brand-core/recipes";
	import { kitWord } from "@hmziqrs/brand-core/i18n/words";
	import { brandLocale } from "$brand/i18n.js";

	let { class: className, style, labels, children, ...rest }: TerminalBodyProps & { class?: string; children?: import("svelte").Snippet } & Record<string, unknown> = $props();
	const locale = brandLocale();
	const region = $derived({ tabindex: 0, role: "region", "aria-label": labels?.region ?? kitWord("terminalOutput", locale) });
</script>

<div class={cn("min-h-50 overflow-x-auto px-6 py-6 font-mono text-code", focusRing, "focus-visible:ring-inset", className)} style={typeof style === "string" ? style || undefined : styleText(style)} {...region} {...rest} data-slot="terminal-body">
	{@render children?.()}
</div>
