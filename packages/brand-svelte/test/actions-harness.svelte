<script lang="ts">
	import ConfirmAction from "$brand/blocks/app/actions/confirm-action.svelte";
	import RecordSheet from "$brand/blocks/app/actions/record-sheet.svelte";
	import { Button } from "$brand/ui/button/index.js";
	import { Input } from "$brand/ui/input/index.js";
	import { fakeRequest, workspaces } from "@hmziqrs/brand-core/app/demo-data";

	type Story =
		| "destructive"
		| "default"
		| "delete"
		| "delete-hang"
		| "pending"
		| "error"
		| "sheet"
		| "sheet-dirty"
		| "sheet-pending"
		| "sheet-error";

	let { scenario }: { scenario: Story } = $props();

	const works = () => fakeRequest(undefined);
	const hangs = () => new Promise<undefined>(() => {});
	const refuses = () => fakeRequest({ message: "We couldn't delete the workspace. Try again." }, { ms: 300 });

	let emails = $state("");
	let role = $state("Member");
	let sheetOpen = $state(false);
</script>

{#snippet removeTrigger(props: Record<string, unknown>)}
	<Button {...props} variant="outline" size="sm" class="text-destructive">Remove 2 members</Button>
{/snippet}

{#snippet signOutTrigger(props: Record<string, unknown>)}
	<Button {...props} variant="outline" size="sm">Sign out everywhere</Button>
{/snippet}

{#snippet deleteTrigger(props: Record<string, unknown>)}
	<Button {...props} variant="destructive">Delete this workspace</Button>
{/snippet}

{#snippet inviteForm(ariaBusy: boolean)}
	<form
		id="scenario-invite"
		class="flex flex-col gap-4 py-4"
		aria-busy={ariaBusy || undefined}
		onsubmit={(event) => event.preventDefault()}
	>
		<div class="flex flex-col gap-2">
			<label class="text-sm font-medium" for="scenario-emails">Emails</label>
			<Input id="scenario-emails" name="emails" bind:value={emails} placeholder="ada@example.com, grace@example.com" />
		</div>
		<div class="flex flex-col gap-2">
			<label class="text-sm font-medium" for="scenario-role">Role</label>
			<select
				id="scenario-role"
				name="role"
				bind:value={role}
				class="h-9 rounded-control border border-border bg-background px-3 text-sm shadow-raised outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
			>
				<option>Admin</option>
				<option>Member</option>
				<option>Viewer</option>
			</select>
		</div>
	</form>
{/snippet}

<div class="flex min-h-24 items-center bg-background px-4 py-4">
	{#if scenario === "destructive"}
		<ConfirmAction
			trigger={removeTrigger}
			title="Remove 2 members?"
			description="They lose access to everything in Paperplane. You can invite them again later."
			confirmLabel="Remove members"
			onConfirm={works}
			successMessage="Removed 2 members."
		/>
	{:else if scenario === "default"}
		<ConfirmAction
			trigger={signOutTrigger}
			tone="default"
			title="Sign out of all devices?"
			description="Every signed-in session ends, including this one."
			confirmLabel="Sign out everywhere"
			onConfirm={works}
			successMessage="Signed out of all devices."
		/>
	{:else if scenario === "delete"}
		<ConfirmAction
			trigger={deleteTrigger}
			title="Delete this workspace?"
			description="Events, dashboards and members go with it. This can't be undone."
			confirmLabel="Delete workspace"
			confirmText={workspaces[0].name}
			onConfirm={works}
			successMessage="Workspace deleted."
		/>
	{:else if scenario === "delete-hang"}
		<ConfirmAction
			trigger={deleteTrigger}
			title="Delete this workspace?"
			description="Events, dashboards and members go with it. This can't be undone."
			confirmLabel="Delete workspace"
			confirmText={workspaces[0].name}
			onConfirm={hangs}
		/>
	{:else if scenario === "pending"}
		<ConfirmAction
			trigger={removeTrigger}
			title="Remove 2 members?"
			description="They lose access to everything in Paperplane. You can invite them again later."
			confirmLabel="Remove members"
			onConfirm={hangs}
		/>
	{:else if scenario === "error"}
		<ConfirmAction
			trigger={deleteTrigger}
			title="Delete this workspace?"
			description="Events, dashboards and members go with it. This can't be undone."
			confirmLabel="Delete workspace"
			onConfirm={refuses}
		/>
	{:else}
		<RecordSheet
			bind:open={sheetOpen}
			title="Invite people"
			description="They'll get an email with a link to join Paperplane."
			dirty={scenario !== "sheet"}
			pending={scenario === "sheet-pending"}
			error={scenario === "sheet-error" ? "We couldn't send these invites. Try again." : undefined}
			formId="scenario-invite"
			submitLabel="Send invites"
		>
			{@render inviteForm(scenario === "sheet-pending")}
		</RecordSheet>
		<Button onclick={() => (sheetOpen = true)}>Invite people</Button>
	{/if}
</div>
