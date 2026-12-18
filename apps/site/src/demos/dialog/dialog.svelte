<script lang="ts">
	import * as Dialog from "@hmziqrs/brand-svelte/ui/dialog";
	import { Button } from "@hmziqrs/brand-svelte/ui/button";
</script>

<Dialog.Root>
	<Dialog.Trigger>
		{#snippet child({ props })}
			<Button variant="outline" {...props}>Project details</Button>
		{/snippet}
	</Dialog.Trigger>
	<Dialog.Content>
		<Dialog.Header>
			<Dialog.Title>Project details</Dialog.Title>
			<Dialog.Description>Owner and region for this project.</Dialog.Description>
		</Dialog.Header>
		<p class="text-sm text-muted-foreground">Region: EU West. Owner: the team admin.</p>
		<Dialog.Footer>
			<Dialog.Close>
				{#snippet child({ props })}
					<Button variant="outline" {...props}>Close</Button>
				{/snippet}
			</Dialog.Close>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
