<script lang="ts">
	import {
		Select,
		SelectContent,
		SelectGroup,
		SelectItem,
		SelectLabel,
		SelectTrigger,
		SelectValue,
	} from "@hmziqrs/brand-svelte/ui/select";

	let period = $state<string | undefined>(undefined);
</script>

<div class="min-w-0">
	<span id="billing-period-label" class="sr-only">Billing period</span>
	<Select type="single" bind:value={period}>
		<SelectTrigger id="billing-period" aria-labelledby="billing-period-label billing-period" class="w-56">
			<SelectValue placeholder="Choose a period" />
		</SelectTrigger>
		<SelectContent>
			<SelectGroup>
				<SelectLabel>Billing period</SelectLabel>
				<SelectItem value="Monthly">Monthly</SelectItem>
				<SelectItem value="Yearly">Yearly</SelectItem>
			</SelectGroup>
		</SelectContent>
	</Select>
</div>
