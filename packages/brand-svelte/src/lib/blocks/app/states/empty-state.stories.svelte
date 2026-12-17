<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import EmptyState from './empty-state.svelte'

	const { Story } = defineMeta({
		id: 'app-states',
		title: 'App/Feedback/States',
		component: EmptyState,
		parameters: { layout: 'padded' },
	})
</script>

<script lang="ts">
	import Users from '@lucide/svelte/icons/users'
	import NoResults from './no-results.svelte'
	import ErrorState from './error-state.svelte'
	import { Button } from '$brand/ui/button/index.js'
</script>

{#snippet inviteAction()}
	<Button type="button">Invite people</Button>
{/snippet}

<Story name="Empty, first use" asChild>
	<div class="flex min-h-96 flex-col bg-background">
		<EmptyState
			icon={Users}
			title="No members yet"
			description="Invite your team to see the same dashboards."
			actions={inviteAction}
		/>
	</div>
</Story>

<Story name="Empty, no results" asChild>
	<div class="flex min-h-96 flex-col bg-background">
		<NoResults query="ada" clearHref="/app/members" noun="members" />
	</div>
</Story>

<Story name="Empty, filtered" tags={['!dev', '!autodocs']} asChild>
	<div class="flex min-h-96 flex-col bg-background">
		<NoResults filtered clearHref="/app/members?role=&status=" noun="members" />
	</div>
</Story>

<Story name="Empty, rings" tags={['!dev', '!autodocs']} asChild>
	<div class="flex min-h-96 flex-col bg-background">
		<EmptyState art="rings" seed="paperplane" title="No reports yet" description="Save one and it shows up here." />
	</div>
</Story>

<Story name="Empty, section size" tags={['!dev', '!autodocs']} asChild>
	<div class="flex min-h-72 flex-col bg-background">
		<EmptyState
			icon={Users}
			size="section"
			title="No members yet"
			description="Invite your team to see the same dashboards."
			actions={inviteAction}
		/>
	</div>
</Story>

<Story name="Empty, compact size" tags={['!dev', '!autodocs']} asChild>
	<div class="flex min-h-40 flex-col bg-background">
		<EmptyState icon={Users} size="compact" title="No saved views yet" description="Save one from any report." />
	</div>
</Story>

<Story name="Empty, mobile" tags={['!dev', '!autodocs']} parameters={{ viewport: { defaultViewport: 'phone360' } }} asChild>
	<div class="flex min-h-96 flex-col gap-2 bg-background">
		<NoResults query="ada" clearHref="/app/members" noun="members" />
		<EmptyState icon={Users} size="compact" title="No saved views yet" />
		<div class="rounded-card border border-border p-4">
			<ErrorState
				size="compact"
				onRetry={() => {
				}}
			/>
		</div>
	</div>
</Story>
