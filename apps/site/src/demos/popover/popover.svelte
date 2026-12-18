<script lang="ts">
	import { Button } from "@hmziqrs/brand-svelte/ui/button";
	import {
		Popover,
		PopoverClose,
		PopoverContent,
		PopoverDescription,
		PopoverHeader,
		PopoverTitle,
		PopoverTrigger,
	} from "@hmziqrs/brand-svelte/ui/popover";
</script>

<div class="flex min-w-0 flex-col items-start gap-3">
	<Popover>
		<PopoverTrigger>
			{#snippet child({ props })}
				<Button {...props} variant="outline">Share</Button>
			{/snippet}
		</PopoverTrigger>
		<PopoverContent align="start">
			<PopoverHeader>
				<PopoverTitle>Share this page</PopoverTitle>
				<PopoverDescription>Send the link to a colleague.</PopoverDescription>
			</PopoverHeader>
			<PopoverClose>
				{#snippet child({ props })}
					<Button {...props} size="sm">Done</Button>
				{/snippet}
			</PopoverClose>
		</PopoverContent>
	</Popover>
</div>
