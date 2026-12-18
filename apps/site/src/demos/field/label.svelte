<script lang="ts">
	import { Input } from "@hmziqrs/brand-svelte/ui/input";
	import { Label } from "@hmziqrs/brand-svelte/ui/label";
</script>

<div class="flex max-w-sm flex-col gap-4">
	<div class="flex flex-col gap-2">
		<Label for="label-city">City</Label>
		<Input id="label-city" name="city" value="Berlin" />
	</div>
	<div class="flex flex-col gap-2">
		<Label for="label-postal">Postal code</Label>
		<Input id="label-postal" name="postal" value="10115" />
	</div>
</div>
