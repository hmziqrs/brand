<script lang="ts">
	import { Button } from "@hmziqrs/brand-svelte/ui/button";
	import ConfirmAction from "@hmziqrs/brand-svelte/blocks/app/actions/confirm-action.svelte";
	import { fakeRequest } from "@hmziqrs/brand-core/app/demo-data";
</script>

<ConfirmAction
	title="Delete the Design team workspace?"
	description="Its projects and files are removed for everyone. This cannot be undone."
	confirmLabel="Delete workspace"
	confirmText="Design team"
	onConfirm={() => fakeRequest(undefined)}
>
	{#snippet trigger(props)}
		<Button {...props} variant="destructive">Delete</Button>
	{/snippet}
</ConfirmAction>
