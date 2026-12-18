<script lang="ts">
	import { Skeleton } from "@hmziqrs/brand-svelte/ui/skeleton";
</script>

<div class="flex w-full max-w-sm items-center gap-4">
	<Skeleton class="size-12 shrink-0 rounded-full" />
	<div class="flex min-w-0 flex-1 flex-col gap-2">
		<Skeleton class="h-4 w-3/4" />
		<Skeleton class="h-4 w-1/2" />
	</div>
</div>
