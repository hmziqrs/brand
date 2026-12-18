<script lang="ts">
	import {
		Menubar,
		MenubarContent,
		MenubarItem,
		MenubarMenu,
		MenubarSeparator,
		MenubarShortcut,
		MenubarTrigger,
	} from "$brand/ui/menubar/index.js";
</script>

<Menubar>
	<MenubarMenu>
		<MenubarTrigger>File</MenubarTrigger>
		<MenubarContent>
			<MenubarItem>
				New Tab <MenubarShortcut>⌘T</MenubarShortcut>
			</MenubarItem>
			<MenubarItem>New Window</MenubarItem>
			<MenubarSeparator />
			<MenubarItem disabled>Share</MenubarItem>
			<MenubarSeparator />
			<MenubarItem>Print</MenubarItem>
		</MenubarContent>
	</MenubarMenu>
</Menubar>
