<script lang="ts">
	import AuthField from "@hmziqrs/brand-svelte/blocks/app/auth/auth-field.svelte";
	import { Input } from "@hmziqrs/brand-svelte/ui/input";
</script>

<form class="flex w-full max-w-sm flex-col gap-6" onsubmit={(event) => event.preventDefault()}>
	<AuthField label="Email" for="auth-email">
		{#snippet children({ id, describedBy })}
			<Input {id} name="email" type="email" placeholder="you@example.com" aria-describedby={describedBy} />
		{/snippet}
	</AuthField>
	<p class="text-sm text-muted-foreground">Error state</p>
	<AuthField label="Password" for="auth-password" error="Enter your password.">
		{#snippet beside()}
			<a href="#" class="text-sm text-primary underline-offset-4 hover:underline">Forgot password?</a>
		{/snippet}
		{#snippet children({ id, describedBy })}
			<Input {id} name="password" type="password" aria-invalid={true} aria-describedby={describedBy} />
		{/snippet}
	</AuthField>
</form>
