<script lang="ts">
	import { Button } from "@hmziqrs/brand-svelte/ui/button";
	import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@hmziqrs/brand-svelte/ui/field";
	import { Input } from "@hmziqrs/brand-svelte/ui/input";

	let username = $state("maya");
	let error = $state<string | undefined>(undefined);
	let saved = $state(false);

	function submit(event: SubmitEvent) {
		event.preventDefault();
		error = username.trim().length >= 6 ? undefined : "Username must be at least 6 characters.";
		saved = error === undefined;
	}
</script>

<form class="flex w-full max-w-sm flex-col gap-6" onsubmit={submit}>
	<FieldGroup>
		<Field data-invalid={error ? "true" : undefined}>
			<FieldLabel for="form-username">Username</FieldLabel>
			<Input id="form-username" name="username" bind:value={username} aria-invalid={error ? true : undefined} oninput={() => (saved = false)} />
			<FieldDescription>This is your public display name.</FieldDescription>
			{#if error}
				<FieldError>{error}</FieldError>
			{/if}
		</Field>
	</FieldGroup>
	<div class="flex items-center gap-3">
		<Button type="submit">Save</Button>
		{#if saved}
			<p class="text-sm text-success" role="status">Username saved.</p>
		{/if}
	</div>
</form>
