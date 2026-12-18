<script lang="ts">
	import { Button } from "@hmziqrs/brand-svelte/ui/button";
	import {
		DropdownMenu,
		DropdownMenuCheckboxItem,
		DropdownMenuContent,
		DropdownMenuItem,
		DropdownMenuLabel,
		DropdownMenuRadioGroup,
		DropdownMenuRadioItem,
		DropdownMenuSeparator,
		DropdownMenuSub,
		DropdownMenuSubContent,
		DropdownMenuSubTrigger,
		DropdownMenuTrigger,
	} from "@hmziqrs/brand-svelte/ui/dropdown-menu";

	let statusBar = $state(true);
	let lineNumbers = $state(false);
	let density = $state("comfortable");
</script>

<DropdownMenu>
	<DropdownMenuTrigger>
		{#snippet child({ props })}
			<Button variant="outline" {...props}>View</Button>
		{/snippet}
	</DropdownMenuTrigger>
	<DropdownMenuContent align="start" class="w-56">
		<DropdownMenuLabel>Show</DropdownMenuLabel>
		<DropdownMenuCheckboxItem bind:checked={statusBar}>Status bar</DropdownMenuCheckboxItem>
		<DropdownMenuCheckboxItem bind:checked={lineNumbers}>Line numbers</DropdownMenuCheckboxItem>
		<DropdownMenuSeparator />
		<DropdownMenuLabel>Density</DropdownMenuLabel>
		<DropdownMenuRadioGroup bind:value={density}>
			<DropdownMenuRadioItem value="comfortable">Comfortable</DropdownMenuRadioItem>
			<DropdownMenuRadioItem value="compact">Compact</DropdownMenuRadioItem>
		</DropdownMenuRadioGroup>
		<DropdownMenuSeparator />
		<DropdownMenuSub>
			<DropdownMenuSubTrigger>Share</DropdownMenuSubTrigger>
			<DropdownMenuSubContent>
				<DropdownMenuItem>Email</DropdownMenuItem>
				<DropdownMenuItem>Copy link</DropdownMenuItem>
			</DropdownMenuSubContent>
		</DropdownMenuSub>
	</DropdownMenuContent>
</DropdownMenu>
