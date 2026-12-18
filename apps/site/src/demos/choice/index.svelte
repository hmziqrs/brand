<script lang="ts">
	import { Checkbox } from "@hmziqrs/brand-svelte/ui/checkbox";
	import { Label } from "@hmziqrs/brand-svelte/ui/label";
	import { Switch } from "@hmziqrs/brand-svelte/ui/switch";
</script>

<div class="flex flex-col gap-4">
	<Label class="flex items-center gap-2">
		<Checkbox checked />
		Send me a copy of my receipts
	</Label>
	<label class="flex items-center gap-2 text-base font-medium">
		<Switch checked />
		Email alerts
	</label>
</div>
