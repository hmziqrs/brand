<script lang="ts">
import { Button } from "@hmziqrs/brand-svelte/ui/button";
	import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@hmziqrs/brand-svelte/ui/item";
	import FileText from "@lucide/svelte/icons/file-text";
	import Users from "@lucide/svelte/icons/users";
</script>

<div class="flex w-full max-w-lg min-w-0 flex-col gap-3">
	<Item variant="outline">
		<ItemMedia variant="icon">
			<FileText />
		</ItemMedia>
		<ItemContent>
			<ItemTitle>Brand guide</ItemTitle>
			<ItemDescription>Colours, type and spacing for the product.</ItemDescription>
		</ItemContent>
		<ItemActions>
			<Button href="/docs/components/list-row/" variant="outline" size="sm">Open</Button>
		</ItemActions>
	</Item>
	<Item variant="muted">
		<ItemMedia variant="icon">
			<Users />
		</ItemMedia>
		<ItemContent>
			<ItemTitle>Team seats</ItemTitle>
			<ItemDescription>8 of 10 seats are in use.</ItemDescription>
		</ItemContent>
	</Item>
</div>
