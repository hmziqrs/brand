<script lang="ts">
	import { Field, FieldDescription, FieldLabel } from "@hmziqrs/brand-svelte/ui/field";
	import { Input } from "@hmziqrs/brand-svelte/ui/input";
</script>

<Field class="max-w-sm">
	<FieldLabel for="index-email">Email</FieldLabel>
	<Input id="index-email" name="email" type="email" placeholder="you@example.com" />
	<FieldDescription>We send your receipts to this address.</FieldDescription>
</Field>
