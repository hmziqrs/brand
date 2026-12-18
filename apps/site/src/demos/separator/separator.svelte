<script lang="ts">
	import { Separator } from "@hmziqrs/brand-svelte/ui/separator";
</script>

<div class="flex w-full max-w-sm min-w-0 flex-col gap-4 text-sm">
	<div class="flex h-8 items-center gap-3">
		<span>Draft</span>
		<Separator orientation="vertical" />
		<span>Published</span>
		<Separator orientation="vertical" />
		<span>Archived</span>
	</div>
	<Separator />
	<p class="text-muted-foreground">Horizontal below the row, vertical between the labels.</p>
</div>
