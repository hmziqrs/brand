<script lang="ts">
	import { cn } from "$brand/utils.js";
	import type { Snippet } from "svelte";
	import type { SettingsSectionProps } from "@hmziqrs/brand-core/props";

	let {
		title,
		description,
		tone = "default",
		footer,
		children,
		class: className,
	}: Omit<SettingsSectionProps, "title" | "description"> & {
		title: Snippet | string;
		description?: Snippet | string;
		footer?: Snippet;
		children: Snippet;
		class?: string;
	} = $props();

	const titleId = $props.id();
</script>

<section
	data-slot="settings-section"
	aria-labelledby={titleId}
	class={cn("flex flex-col gap-6 lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-x-12", className)}
>
	<div class="flex flex-col gap-2 lg:pt-6">
		<h2 id={titleId} class="text-base font-medium">
			{#if typeof title === "string"}{title}{:else}{@render title()}{/if}
		</h2>
		{#if description}
			<p class="max-w-prose text-sm text-muted-foreground">
				{#if typeof description === "string"}{description}{:else}{@render description()}{/if}
			</p>
		{/if}
	</div>
	<div class={cn("rounded-card border border-border", tone === "destructive" && "border-destructive/40")}>
		<div class="divide-y divide-border">
			{@render children()}
		</div>
		{#if footer}
			<div data-slot="settings-section-footer">
				{@render footer()}
			</div>
		{/if}
	</div>
</section>
