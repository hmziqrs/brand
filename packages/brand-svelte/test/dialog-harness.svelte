<script lang="ts">
	import { buttonVariants } from '$brand/ui/button/index.js'
	import {
		Dialog,
		DialogClose,
		DialogContent,
		DialogDescription,
		DialogFooter,
		DialogHeader,
		DialogTitle,
		DialogTrigger,
	} from '$brand/ui/dialog/index.js'
</script>

<Dialog>
	<DialogTrigger>Open</DialogTrigger>
	<DialogContent>
		<DialogHeader>
			<DialogTitle>Are you absolutely sure?</DialogTitle>
			<DialogDescription>
				This action cannot be undone. This will permanently delete your account and remove your data from
				our servers.
			</DialogDescription>
		</DialogHeader>
		<DialogFooter class="gap-4">
			<DialogClose class={buttonVariants({ variant: 'outline' })}>Cancel</DialogClose>
			<DialogClose class={buttonVariants()}>Continue</DialogClose>
		</DialogFooter>
	</DialogContent>
</Dialog>
