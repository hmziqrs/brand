<script lang="ts">
	import * as Drawer from "@hmziqrs/brand-svelte/ui/drawer";
	import { Button } from "@hmziqrs/brand-svelte/ui/button";
</script>

<Drawer.Root>
	<Drawer.Trigger>
		{#snippet child({ props })}
			<Button variant="outline" {...props}>Share project</Button>
		{/snippet}
	</Drawer.Trigger>
	<Drawer.Content>
		<Drawer.Header>
			<Drawer.Title>Share project</Drawer.Title>
			<Drawer.Description>Anyone with the link can view this project.</Drawer.Description>
		</Drawer.Header>
		<Drawer.Footer>
			<Drawer.Close>
				{#snippet child({ props })}
					<Button variant="outline" {...props}>Done</Button>
				{/snippet}
			</Drawer.Close>
		</Drawer.Footer>
	</Drawer.Content>
</Drawer.Root>
