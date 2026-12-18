<script lang="ts">
	import type { FormResult } from '$brand/blocks/app/auth/types.js'
	import { Button } from '$brand/ui/button/index.js'
	import { FieldDescription, FieldError, FieldGroup, FieldLabel, Field } from '$brand/ui/field/index.js'
	import { Input } from '$brand/ui/input/index.js'

	let username = $state('')
	let touched = $state(false)
	let result = $state<FormResult>(undefined)

	const invalid = $derived(touched && result?.field === 'username')

	const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

	async function submit(event: SubmitEvent) {
		event.preventDefault()
		await sleep(25)
		result =
			username.trim().length >= 6
				? undefined
				: { message: 'Username must be at least 6 characters.', field: 'username' }
	}
</script>

<form class="w-full max-w-sm space-y-8" onsubmit={submit}>
	<FieldGroup>
		<Field data-invalid={invalid ? 'true' : undefined}>
			<FieldLabel for="form-action-username">Username</FieldLabel>
			<Input
				id="form-action-username"
				name="username"
				placeholder="username"
				bind:value={username}
				oninput={() => (touched = true)}
				onblur={() => (touched = true)}
				aria-invalid={invalid ? true : undefined}
			/>
			<FieldDescription>This is your public display name.</FieldDescription>
			<FieldError errors={invalid ? [result!] : []} />
		</Field>
	</FieldGroup>
	<Button type="submit">Submit</Button>
</form>
