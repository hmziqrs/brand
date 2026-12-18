<script lang="ts">
	import DragWindow from "@hmziqrs/brand-svelte/components/drag-window.svelte";
</script>

<div data-window-bounds class="relative h-64 overflow-hidden rounded-card border border-border">
	<DragWindow title="Notes.md" class="w-64 max-w-full">
		<p class="p-4 text-sm text-foreground">Drag the title bar, or focus it and use the arrow keys, to move this window. Double-click it or press Home to reset the position.</p>
	</DragWindow>
</div>
