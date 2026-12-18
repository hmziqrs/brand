<script lang="ts">
	import {
		Menubar,
		MenubarCheckboxItem,
		MenubarContent,
		MenubarItem,
		MenubarMenu,
		MenubarSeparator,
		MenubarTrigger,
	} from "@hmziqrs/brand-svelte/ui/menubar";

	let wrapLines = $state(true);
</script>

<Menubar>
	<MenubarMenu>
		<MenubarTrigger>File</MenubarTrigger>
		<MenubarContent>
			<MenubarItem>New file</MenubarItem>
			<MenubarItem>Open</MenubarItem>
			<MenubarSeparator />
			<MenubarItem>Save</MenubarItem>
		</MenubarContent>
	</MenubarMenu>
	<MenubarMenu>
		<MenubarTrigger>Edit</MenubarTrigger>
		<MenubarContent>
			<MenubarItem>Undo</MenubarItem>
			<MenubarItem>Redo</MenubarItem>
			<MenubarSeparator />
			<MenubarItem>Cut</MenubarItem>
			<MenubarItem>Copy</MenubarItem>
			<MenubarItem>Paste</MenubarItem>
		</MenubarContent>
	</MenubarMenu>
	<MenubarMenu>
		<MenubarTrigger>View</MenubarTrigger>
		<MenubarContent>
			<MenubarCheckboxItem bind:checked={wrapLines}>Wrap lines</MenubarCheckboxItem>
		</MenubarContent>
	</MenubarMenu>
</Menubar>
