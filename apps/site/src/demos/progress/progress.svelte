<script lang="ts">
	import { Progress } from "@hmziqrs/brand-svelte/ui/progress";
</script>

<div class="flex min-w-0 flex-col gap-6">
	<div class="flex flex-col gap-3">
		<div class="flex items-center justify-between gap-4 text-sm">
			<span>Upload</span>
			<span class="text-muted-foreground">64%</span>
		</div>
		<Progress value={64} aria-label="Upload progress" />
	</div>
	<div class="flex flex-col gap-3">
		<div class="flex items-center justify-between gap-4 text-sm">
			<span>Import</span>
			<span class="text-muted-foreground">Done</span>
		</div>
		<Progress value={100} aria-label="Import progress" />
	</div>
</div>
