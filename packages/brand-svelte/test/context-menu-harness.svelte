<script lang="ts">
	import {
		ContextMenu,
		ContextMenuContent,
		ContextMenuItem,
		ContextMenuTrigger,
	} from "$brand/ui/context-menu/index.js";
</script>

<ContextMenu>
	<ContextMenuTrigger
		class="flex h-48 w-96 items-center justify-center rounded-control border border-dashed bg-accent text-sm"
	>
		Right click here
	</ContextMenuTrigger>
	<ContextMenuContent class="w-32">
		<ContextMenuItem>Profile</ContextMenuItem>
		<ContextMenuItem>Billing</ContextMenuItem>
		<ContextMenuItem>Team</ContextMenuItem>
		<ContextMenuItem>Subscription</ContextMenuItem>
	</ContextMenuContent>
</ContextMenu>
