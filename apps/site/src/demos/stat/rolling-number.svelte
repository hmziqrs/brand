<script lang="ts">
	import RollingNumber from "@hmziqrs/brand-svelte/components/rolling-number.svelte";
	import { Button } from "@hmziqrs/brand-svelte/ui/button";

	let value = $state(1249.5);
</script>

<div class="flex min-w-0 flex-col items-start gap-3" data-demo="rolling-number">
	<p class="text-figure font-medium"><RollingNumber {value} format={{ style: "currency", currency: "USD" }} locale="en-US" /></p>
	<Button variant="outline" size="sm" data-step onclick={() => (value += 10)}>Add 10</Button>
</div>
