<script lang="ts">
	import {
		Command,
		CommandEmpty,
		CommandGroup,
		CommandInput,
		CommandItem,
		CommandList,
		CommandSeparator,
		CommandShortcut,
	} from "@hmziqrs/brand-svelte/ui/command";
</script>

<Command class="rounded-control w-full max-w-[26rem] border shadow-none">
	<CommandInput placeholder="Type a command or search..." />
	<CommandList>
		<CommandEmpty>No results found.</CommandEmpty>
		<CommandGroup heading="Pages">
			<CommandItem>Search</CommandItem>
			<CommandItem>Button</CommandItem>
			<CommandItem>Input</CommandItem>
		</CommandGroup>
		<CommandSeparator />
		<CommandGroup heading="Actions">
			<CommandItem>Copy page link <CommandShortcut>⌘L</CommandShortcut></CommandItem>
		</CommandGroup>
	</CommandList>
</Command>
