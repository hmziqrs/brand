<script lang="ts">
	import { cn } from "$brand/brand-utils.js";
	import { copyRow } from "@hmziqrs/brand-core/recipes";
	import type { CopyRowProps } from "@hmziqrs/brand-core/props";
	import Command from "./command.svelte";
	import CopyButton from "./copy-button.svelte";
	import { brandkit_common_copy } from "$paraglide/messages/brandkit_common_copy.js";
	import { brandkit_kit_share_copy } from "$paraglide/messages/brandkit_kit_share_copy.js";

	let {
		value,
		kind = "command",
		size = "card",
		width = "fit",
		copy = "label",
		labels,
		oncopied,
		"data-slot": slot = "copy-row",
		class: className,
		...rest
	}: CopyRowProps & { oncopied?: (text: string) => void; class?: string } = $props();

	const display = $derived(kind === "url" ? value.replace("https://", "") : value);
	const copyLabel = $derived(labels?.copy ?? (kind === "url" ? brandkit_kit_share_copy() : brandkit_common_copy()));
</script>

<div data-slot={slot} class={cn(copyRow.base, copyRow.width[width], copyRow.frame[size], copy === "none" ? copyRow.edge[size].bare : copyRow.edge[size].button, className)} {...rest}>
	{#if kind === "url"}
		<code dir="ltr" class={copyRow.url}>{display}</code>
	{:else if kind === "text"}
		<span class={copyRow.value[size]}>{display}</span>
	{:else}
		<div dir="ltr" class={copyRow.value[size]}>
			<Command command={value} />
		</div>
	{/if}
	{#if copy !== "none"}
		<CopyButton text={value} label={copy === "label" ? copyLabel : undefined} labels={copy === "icon" ? { copy: copyLabel } : undefined} {oncopied} class={copyRow.button[size]} />
	{/if}
</div>
