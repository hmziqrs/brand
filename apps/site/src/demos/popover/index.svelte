<script lang="ts">
	import { Button } from "@hmziqrs/brand-svelte/ui/button";
	import * as Tooltip from "@hmziqrs/brand-svelte/ui/tooltip";
</script>

<Tooltip.Provider>
	<div class="flex min-w-0 flex-wrap items-center gap-3">
		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<Button {...props} variant="outline">Save draft</Button>
				{/snippet}
			</Tooltip.Trigger>
			<Tooltip.Content>Saves a copy without publishing</Tooltip.Content>
		</Tooltip.Root>
	</div>
</Tooltip.Provider>
