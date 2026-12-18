<script lang="ts">
	import { Calendar } from "@hmziqrs/brand-svelte/ui/calendar";

	let selected = $state("");

	function format(date: { year: number; month: number; day: number }) {
		return new Date(date.year, date.month - 1, date.day).toLocaleDateString("en-US", {
			day: "numeric",
			month: "long",
			year: "numeric",
		});
	}
</script>

<div class="flex min-w-0 flex-col gap-3">
	<Calendar type="single" captionLayout="dropdown" onValueChange={(date) => {
		if (date) selected = format(date);
	}} />
	<p class="text-sm text-muted-foreground">{selected ? `Selected: ${selected}` : "No date selected"}</p>
</div>
