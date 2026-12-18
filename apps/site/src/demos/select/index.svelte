<script lang="ts">
	import { Combobox } from "@hmziqrs/brand-svelte/ui/combobox";

	const countries = [
		{ value: "austria", label: "Austria" },
		{ value: "germany", label: "Germany" },
		{ value: "japan", label: "Japan" },
		{ value: "serbia", label: "Serbia" },
		{ value: "united-kingdom", label: "United Kingdom" },
		{ value: "united-states", label: "United States" },
	];

	let country = $state<string | undefined>(undefined);
</script>

<div class="flex w-72 max-w-full min-w-0 flex-col gap-3">
	<Combobox
		label="Country"
		options={countries}
		value={country}
		onValueChange={(value) => (country = value)}
		placeholder="Pick a country"
		searchPlaceholder="Search countries"
		empty="No country found"
	/>
</div>
