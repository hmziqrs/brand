<script lang="ts">
	import { Spinner } from "@hmziqrs/brand-svelte/ui/spinner";
	import { Button } from "@hmziqrs/brand-svelte/ui/button";
</script>

<div class="flex flex-wrap items-center gap-6 text-sm">
	<div class="flex items-center gap-3">
		<Spinner />
		<span>Loading usage data</span>
	</div>
	<Button variant="outline" disabled>
		<Spinner />
		Saving
	</Button>
</div>
