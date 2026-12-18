<script lang="ts">
	import {
		Drawer,
		DrawerClose,
		DrawerContent,
		DrawerDescription,
		DrawerFooter,
		DrawerHeader,
		DrawerTitle,
		DrawerTrigger,
	} from '$brand/ui/drawer/index.js'
</script>

<Drawer>
	<DrawerTrigger>Open</DrawerTrigger>
	<DrawerContent>
		<DrawerHeader>
			<DrawerTitle>Are you sure absolutely sure?</DrawerTitle>
			<DrawerDescription>This action cannot be undone.</DrawerDescription>
		</DrawerHeader>
		<DrawerFooter>
			<DrawerClose class="rounded-button bg-primary px-4 py-2 text-primary-foreground">
				Submit
			</DrawerClose>
			<DrawerClose class="hover:underline">Cancel</DrawerClose>
		</DrawerFooter>
	</DrawerContent>
</Drawer>
