<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import Section from './section.svelte'

	const { Story } = defineMeta({
		id: 'piece-section',
		title: 'Sections/Layout/Section',
		component: Section,
		parameters: { layout: 'fullscreen' },
	})
</script>

<Story name="Default" asChild>
	<div class="py-12">
		<Section title="Four chores your app stops doing by hand." lede="Each one runs the same state machine in every client.">
			<div class="grid gap-4 sm:grid-cols-2">
				<p class="rounded-card p-6 ring-1 ring-foreground/10">Refetch on focus</p>
				<p class="rounded-card p-6 ring-1 ring-foreground/10">Retry with backoff</p>
			</div>
		</Section>
	</div>
</Story>
