<script lang="ts">
	import { Label } from "@hmziqrs/brand-svelte/ui/label";
	import { RadioGroup, RadioGroupItem } from "@hmziqrs/brand-svelte/ui/radio-group";

	let billing = $state("monthly");
</script>

<RadioGroup
	bind:value={billing}
	aria-label="Billing period"
	class="grid grid-cols-[1rem_1fr] items-center gap-x-2 gap-y-3"
>
	<RadioGroupItem value="monthly" id="billing-monthly" />
	<Label for="billing-monthly">Monthly</Label>
	<RadioGroupItem value="yearly" id="billing-yearly" />
	<Label for="billing-yearly">Yearly</Label>
</RadioGroup>
