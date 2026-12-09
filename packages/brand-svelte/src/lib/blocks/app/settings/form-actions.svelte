<script lang="ts">
	import Loader2 from "@lucide/svelte/icons/loader-2";
	import Marker from "$brand/components/marker.svelte";
	import Notice from "$brand/components/notice.svelte";
	import { Button } from "$brand/ui/button/index.js";
	import { cn } from "$brand/utils.js";
	import type { FormActionsProps } from "@hmziqrs/brand-core/props";
	import { untrack, type Snippet } from "svelte";

	let {
		dirty,
		pending,
		saved = false,
		error,
		cancel,
		submitLabel = "Save changes",
		form,
		class: className,
	}: FormActionsProps & { cancel?: Snippet<[disabled: boolean]>; class?: string } = $props();

	let inBrowser = $state(false);
	$effect(() => {
		inBrowser = true;
	});
	const saveDisabled = $derived(pending || (!error && inBrowser && !dirty));

	let savedVisible = $state(untrack(() => saved));
	$effect(() => {
		if (!saved) {
			savedVisible = false;
			return;
		}
		savedVisible = true;
		const timer = setTimeout(() => (savedVisible = false), 4000);
		return () => clearTimeout(timer);
	});
</script>

<div data-slot="form-actions" class={cn("border-t border-border px-4 py-4 sm:px-6", className)}>
	{#if error}
		<div class="mb-4">
			<Notice tone="destructive" title={error} />
		</div>
	{/if}
	<div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
		<p class="flex min-h-6 items-center gap-2 text-sm text-muted-foreground">
			{#if savedVisible}
				<span role="status" class="inline-flex items-center gap-2 text-success">
					<Marker filled class="text-success" />
					Saved
				</span>
			{:else if dirty && !pending}
				<Marker class="text-warning" />
				You have unsaved changes
			{/if}
		</p>
		<div class="flex flex-wrap items-center gap-2 sm:justify-end">
			{#if dirty || pending}
				{@render cancel?.(pending)}
			{/if}
			<Button type="submit" form={form} disabled={saveDisabled}>
				{#if pending}
					<Loader2 class="lucide size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
					Saving…
				{:else}
					{submitLabel}
				{/if}
			</Button>
		</div>
	</div>
</div>
