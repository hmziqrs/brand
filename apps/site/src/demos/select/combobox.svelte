<script lang="ts">
	import { Combobox } from "@hmziqrs/brand-svelte/ui/combobox";

	const timeZones = [
		{ value: "utc", label: "UTC" },
		{ value: "london", label: "London" },
		{ value: "berlin", label: "Berlin" },
		{ value: "new-york", label: "New York" },
		{ value: "los-angeles", label: "Los Angeles" },
		{ value: "tokyo", label: "Tokyo" },
	];

	let zone = $state<string | undefined>("london");
</script>

<div class="w-72 max-w-full min-w-0">
	<Combobox
		label="Time zone"
		options={timeZones}
		value={zone}
		onValueChange={(value) => (zone = value)}
		placeholder="Pick a time zone"
		searchPlaceholder="Search time zones"
		empty="No time zone found"
	/>
</div>
