<script lang="ts">
	import { Button } from "@hmziqrs/brand-svelte/ui/button";
	import { Calendar } from "@hmziqrs/brand-svelte/ui/calendar";
	import { Label } from "@hmziqrs/brand-svelte/ui/label";
	import { Popover, PopoverContent, PopoverTrigger } from "@hmziqrs/brand-svelte/ui/popover";
	import ChevronDown from "@lucide/svelte/icons/chevron-down";

	let open = $state(false);
	let selected = $state("");

	function format(date: { year: number; month: number; day: number }) {
		return new Date(date.year, date.month - 1, date.day).toLocaleDateString("en-US", {
			day: "numeric",
			month: "long",
			year: "numeric",
		});
	}
</script>

<div class="flex flex-col gap-3">
	<Label for="appointment-date">Appointment date</Label>
	<Popover bind:open>
		<PopoverTrigger>
			{#snippet child({ props })}
				<Button {...props} id="appointment-date" variant="outline" class="w-48 justify-between font-normal">
					{selected || "Select date"}
					<ChevronDown class="size-4" aria-hidden="true" />
				</Button>
			{/snippet}
		</PopoverTrigger>
		<PopoverContent class="w-auto overflow-hidden p-0" align="start">
			<Calendar
				type="single"
				onValueChange={(date) => {
					if (!date) return;
					selected = format(date);
					open = false;
				}}
			/>
		</PopoverContent>
	</Popover>
</div>
