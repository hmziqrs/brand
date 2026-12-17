<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import SectionBlock from './section-block.svelte'

	const { Story } = defineMeta({
		id: 'sections-section-block',
		title: 'Sections/Site Sections/Section block',
		component: SectionBlock,
		parameters: { layout: 'fullscreen' },
	})
</script>

<Story name="Default" asChild>
	<SectionBlock title="Four chores your app stops doing by hand." lede="Every tile runs the real state machine.">
		<div class="grid gap-4 sm:grid-cols-2">
			<p class="rounded-card p-6 ring-1 ring-foreground/10">Refetch on focus</p>
			<p class="rounded-card p-6 ring-1 ring-foreground/10">Approve from the inbox</p>
		</div>
	</SectionBlock>
</Story>

<Story name="Band" tags={['!dev', '!autodocs']} asChild>
	<SectionBlock band="gray" title="Pick the project closest to yours." lede="Each one names the stack we reach for first.">
		<p class="text-foreground/85">Filter by where it runs.</p>
	</SectionBlock>
</Story>

<Story name="Custom head" tags={['!dev', '!autodocs']} asChild>
	<SectionBlock>
		{#snippet head()}<p class="text-xl font-medium">A head of your own</p>{/snippet}
		<p class="text-foreground/85">The default head is replaced by the head snippet.</p>
	</SectionBlock>
</Story>
