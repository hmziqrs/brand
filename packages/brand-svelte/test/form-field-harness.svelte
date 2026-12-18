<script lang="ts">
	import type { FormResult } from "$brand/blocks/app/auth/types.js";
	import { Button } from "$brand/ui/button/index.js";
	import FieldRoot from "$brand/ui/field/field.svelte";
	import FieldDescription from "$brand/ui/field/field-description.svelte";
	import FieldError from "$brand/ui/field/field-error.svelte";
	import FieldGroup from "$brand/ui/field/field-group.svelte";
	import FieldLabel from "$brand/ui/field/field-label.svelte";
	import { Input } from "$brand/ui/input/index.js";

	let { onSubmitted }: { onSubmitted?: () => void } = $props();

	let username = $state("");
	let result = $state<FormResult>(undefined);

	const invalid = $derived(result?.field === "username");

	function submit(event: SubmitEvent) {
		event.preventDefault();
		result = username.trim().length >= 6 ? undefined : { message: "Username must be at least 6 characters.", field: "username" };
		onSubmitted?.();
	}
</script>

<form class="w-full max-w-sm space-y-8" onsubmit={submit}>
	<FieldGroup>
		<FieldRoot data-invalid={invalid ? "true" : undefined}>
			<FieldLabel for="form-username">Username</FieldLabel>
			<Input id="form-username" name="username" placeholder="username" bind:value={username} aria-invalid={invalid ? true : undefined} />
			<FieldDescription>This is your public display name.</FieldDescription>
			<FieldError errors={invalid ? [result!] : []} />
		</FieldRoot>
	</FieldGroup>
	<Button type="submit">Submit</Button>
</form>
