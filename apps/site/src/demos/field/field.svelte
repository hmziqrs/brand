<script lang="ts">
	import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@hmziqrs/brand-svelte/ui/field";
	import { Input } from "@hmziqrs/brand-svelte/ui/input";
</script>

<FieldSet class="max-w-sm">
	<FieldLegend>Contact details</FieldLegend>
	<FieldGroup>
		<Field>
			<FieldLabel for="field-name">Full name</FieldLabel>
			<Input id="field-name" name="name" value="Maya Fernandes" />
			<FieldDescription>Shown on your invoices.</FieldDescription>
		</Field>
		<Field data-invalid="true">
			<FieldLabel for="field-phone">Phone</FieldLabel>
			<Input id="field-phone" name="phone" type="tel" value="0123" aria-invalid="true" />
			<FieldError>Enter a phone number with the country code.</FieldError>
		</Field>
	</FieldGroup>
</FieldSet>
