<script lang="ts">
	import WindowChrome from "@hmziqrs/brand-svelte/components/window-chrome.svelte";
	import Folder from "@lucide/svelte/icons/folder";
</script>

<div class="flex flex-col gap-6">
	<div class="overflow-hidden rounded-card border border-border">
		<WindowChrome title="Q3 close">
			{#snippet icon()}<Folder class="lucide size-4" />{/snippet}
			{#snippet actions()}<span class="text-xs text-foreground/75">Saved</span>{/snippet}
		</WindowChrome>
		<p class="p-4 text-sm text-foreground">Thirty-eight invoices are still open.</p>
	</div>
	<div class="overflow-hidden rounded-card border border-border">
		<WindowChrome title="Preview" dots={false} />
		<p class="p-4 text-sm text-foreground">The title bar has no dots.</p>
	</div>
</div>
