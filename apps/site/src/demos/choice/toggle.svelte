<script lang="ts">
	import { Toggle } from "@hmziqrs/brand-svelte/ui/toggle";
	import Bold from "@lucide/svelte/icons/bold";
</script>

<div class="flex flex-wrap items-center gap-3">
	<Toggle aria-label="Bold">
		<Bold class="lucide size-4" />
	</Toggle>
	<Toggle variant="outline">
		<Bold class="lucide size-4" />
		Bold
	</Toggle>
</div>
