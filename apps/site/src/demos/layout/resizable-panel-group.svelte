<script lang="ts">
	import { ResizableHandle, ResizablePane, ResizablePaneGroup } from "@hmziqrs/brand-svelte/ui/resizable";
</script>

<ResizablePaneGroup direction="horizontal" class="h-48 rounded-card border">
	<ResizablePane defaultSize={35} minSize={20}>
		<div class="flex h-full items-center justify-center p-4 text-sm text-muted-foreground">Navigation</div>
	</ResizablePane>
	<ResizableHandle withHandle aria-valuenow={35} aria-valuemin={20} aria-valuemax={100} />
	<ResizablePane defaultSize={65}>
		<div class="flex h-full items-center justify-center p-4 text-sm text-muted-foreground">Content</div>
	</ResizablePane>
</ResizablePaneGroup>
