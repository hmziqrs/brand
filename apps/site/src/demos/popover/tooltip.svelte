<script lang="ts">
	import { Button } from "@hmziqrs/brand-svelte/ui/button";
	import * as Tooltip from "@hmziqrs/brand-svelte/ui/tooltip";
</script>

<Tooltip.Provider>
	<div class="flex min-w-0 flex-wrap items-center gap-3">
		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<Button {...props} variant="outline">Copy link</Button>
				{/snippet}
			</Tooltip.Trigger>
			<Tooltip.Content>Copy the page address</Tooltip.Content>
		</Tooltip.Root>
		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<Button {...props} variant="ghost">Print</Button>
				{/snippet}
			</Tooltip.Trigger>
			<Tooltip.Content>Open the print dialog</Tooltip.Content>
		</Tooltip.Root>
	</div>
</Tooltip.Provider>
