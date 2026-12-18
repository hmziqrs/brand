<script lang="ts">
	import PasswordInput from "@hmziqrs/brand-svelte/blocks/app/auth/password-input.svelte";
	import { Label } from "@hmziqrs/brand-svelte/ui/label";
</script>

<div class="flex w-full max-w-sm min-w-0 flex-col gap-2">
	<Label for="password-svelte">Password</Label>
	<PasswordInput id="password-svelte" placeholder="Enter a password" />
</div>
