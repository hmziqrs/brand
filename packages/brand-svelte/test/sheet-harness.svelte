<script lang="ts">
	import {
		Sheet,
		SheetClose,
		SheetContent,
		SheetDescription,
		SheetFooter,
		SheetHeader,
		SheetTitle,
		SheetTrigger,
	} from "$brand/ui/sheet/index.js";
</script>

<Sheet>
	<SheetTrigger>Open</SheetTrigger>
	<SheetContent>
		<SheetHeader>
			<SheetTitle>Are you absolutely sure?</SheetTitle>
			<SheetDescription>
				This action cannot be undone. This will permanently delete your account and remove your data from
				our servers.
			</SheetDescription>
		</SheetHeader>
		<SheetFooter>
			<SheetClose class="hover:underline">Cancel</SheetClose>
			<SheetClose class="rounded-button bg-primary px-4 py-2 text-primary-foreground">Submit</SheetClose>
		</SheetFooter>
	</SheetContent>
</Sheet>
