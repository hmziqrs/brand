<script lang="ts">
	import AuthDivider from "@hmziqrs/brand-svelte/blocks/app/auth/auth-divider.svelte";
	import { Button } from "@hmziqrs/brand-svelte/ui/button";
</script>

<div class="flex w-full max-w-sm min-w-0 flex-col gap-4">
	<Button variant="outline" class="w-full">Continue with Google</Button>
	<AuthDivider />
	<Button class="w-full">Continue with email</Button>
</div>
