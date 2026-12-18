<script lang="ts">
	import { Label } from "$brand/ui/label/index.js";
	import { RadioGroup, RadioGroupItem } from "$brand/ui/radio-group/index.js";
</script>

<RadioGroup value="comfortable" class="grid gap-2 grid-cols-[1rem_1fr] items-center">
	<RadioGroupItem value="default" id="r1" />
	<Label for="r1">Default</Label>
	<RadioGroupItem value="comfortable" id="r2" />
	<Label for="r2">Comfortable</Label>
	<RadioGroupItem value="compact" id="r3" />
	<Label for="r3">Compact</Label>
</RadioGroup>
