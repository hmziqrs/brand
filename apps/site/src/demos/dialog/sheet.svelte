<script lang="ts">
	import * as Sheet from "@hmziqrs/brand-svelte/ui/sheet";
	import { Button } from "@hmziqrs/brand-svelte/ui/button";
</script>

<Sheet.Root>
	<Sheet.Trigger>
		{#snippet child({ props })}
			<Button variant="outline" {...props}>Open filters</Button>
		{/snippet}
	</Sheet.Trigger>
	<Sheet.Content>
		<Sheet.Header>
			<Sheet.Title>Filters</Sheet.Title>
			<Sheet.Description>Narrow the list by status and owner.</Sheet.Description>
		</Sheet.Header>
		<Sheet.Footer>
			<Sheet.Close>
				{#snippet child({ props })}
					<Button variant="outline" {...props}>Done</Button>
				{/snippet}
			</Sheet.Close>
		</Sheet.Footer>
	</Sheet.Content>
</Sheet.Root>
