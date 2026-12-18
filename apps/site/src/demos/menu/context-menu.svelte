<script lang="ts">
	import {
		ContextMenu,
		ContextMenuContent,
		ContextMenuItem,
		ContextMenuSeparator,
		ContextMenuTrigger,
	} from "@hmziqrs/brand-svelte/ui/context-menu";
</script>

<ContextMenu>
	<ContextMenuTrigger
		class="flex h-40 w-full items-center justify-center rounded-card border border-dashed text-sm text-muted-foreground"
	>
		Right-click this area
	</ContextMenuTrigger>
	<ContextMenuContent class="w-48">
		<ContextMenuItem>Copy link</ContextMenuItem>
		<ContextMenuItem>Duplicate</ContextMenuItem>
		<ContextMenuSeparator />
		<ContextMenuItem>Rename</ContextMenuItem>
	</ContextMenuContent>
</ContextMenu>
