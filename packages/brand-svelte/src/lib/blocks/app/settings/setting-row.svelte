<script lang="ts">
	import Loader2 from "@lucide/svelte/icons/loader-2";
	import Marker from "$brand/components/marker.svelte";
	import { Button } from "$brand/ui/button/index.js";
	import { cn } from "$brand/utils.js";
	import type { Snippet } from "svelte";
	import type { SettingRowProps } from "@hmziq/brand-core/props";

	let {
		label,
		description,
		for: htmlFor,
		orientation = "vertical",
		error,
		status = "idle",
		/** Runs the save again after it failed. */
		onRetry,
		children,
		class: className,
	}: Omit<SettingRowProps, "label" | "description"> & {
		label: Snippet | string;
		description?: Snippet | string;
		onRetry?: () => void;
		children: Snippet;
		class?: string;
	} = $props();

	const descriptionId = $derived(htmlFor ? `${htmlFor}-description` : undefined);
	const errorId = $derived(htmlFor ? `${htmlFor}-error` : undefined);

	const labelSnippet = $derived(typeof label === "string" ? undefined : label);
	const descriptionSnippet = $derived(typeof description === "string" ? undefined : description);

	// "Saved" starts from the prop so the server render shows it too; the timer runs in the browser only.
	let savedVisible = $state(status === "saved");
	$effect(() => {
		if (status !== "saved") {
			savedVisible = false;
			return;
		}
		savedVisible = true;
		const timer = setTimeout(() => (savedVisible = false), 2000);
		return () => clearTimeout(timer);
	});

	const shown = $derived(status === "saved" && !savedVisible ? "idle" : status);
</script>

{#snippet labelContent()}
	{#if labelSnippet}{@render labelSnippet()}{:else}{label}{/if}
{/snippet}

{#snippet descriptionContent()}
	{#if descriptionSnippet}{@render descriptionSnippet()}{:else}{description}{/if}
{/snippet}

{#snippet labelElement()}
	{#if htmlFor}
		<label for={htmlFor} class="text-sm font-medium">{@render labelContent()}</label>
	{:else}
		<p class="text-sm font-medium">{@render labelContent()}</p>
	{/if}
{/snippet}

{#snippet descriptionElement()}
	{#if description}
		<p id={descriptionId} class="text-sm text-muted-foreground">{@render descriptionContent()}</p>
	{/if}
{/snippet}

{#snippet errorElement()}
	{#if error}
		<p id={errorId} class="text-sm text-destructive">{error}</p>
	{/if}
{/snippet}

{#snippet saveStatus()}
	<span data-save-status="saving" role="status" class="hidden group-data-[status=saving]/row:inline-flex items-center gap-2 text-sm text-muted-foreground">
		<Loader2 class="lucide size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
		<span class="sr-only">Saving</span>
	</span>
	<span data-save-status="saved" role="status" class="hidden group-data-[status=saved]/row:inline-flex items-center gap-2 text-sm text-success">
		<Marker filled class="text-success" />
		Saved
	</span>
{/snippet}

{#snippet saveError()}
	<p data-save-status="error" class="hidden group-data-[status=error]/row:inline-flex flex-wrap items-center gap-2 text-sm text-destructive">
		Couldn't save.
		<Button type="button" variant="link" size="sm" class="h-auto p-0" onclick={onRetry}>Try again</Button>
	</p>
{/snippet}

<div data-slot="setting-row" data-status={shown} class={cn("group/row px-4 py-4 sm:px-6", className)}>
	{#if orientation === "horizontal"}
		<div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
			<div class="flex min-w-0 flex-col gap-1">
				{@render labelElement()}
				{@render descriptionElement()}
			</div>
			<div class="flex min-w-0 flex-col items-start gap-2 sm:items-end">
				<div class="flex flex-wrap items-center">
					{@render children()}
					{@render saveStatus()}
				</div>
				{@render errorElement()}
				{@render saveError()}
			</div>
		</div>
	{:else}
		<div class="flex flex-col gap-2">
			{@render labelElement()}
			{@render children()}
			{@render descriptionElement()}
			{@render errorElement()}
			<div class="flex flex-wrap items-center">
				{@render saveStatus()}
				{@render saveError()}
			</div>
		</div>
	{/if}
</div>
