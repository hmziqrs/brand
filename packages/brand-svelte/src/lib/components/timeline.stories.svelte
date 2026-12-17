<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import Timeline from './timeline.svelte'

	const steps = [
		{ id: 'plan', label: 'Plan' },
		{ id: 'build', label: 'Build' },
		{ id: 'ship', label: 'Ship' },
	]

	const { Story } = defineMeta({
		id: 'custom-timeline',
		title: 'Components/Content & Docs/Timeline',
		component: Timeline,
		parameters: { layout: 'centered' },
	})
</script>

<Story name="Rail" asChild>
	<div class="w-80">
		<Timeline items={steps} variant="rail" current={(step) => step.id === 'build'}>
			{#snippet item(step)}
				<p class="text-sm text-foreground">{step.label}</p>
			{/snippet}
		</Timeline>
	</div>
</Story>

<Story name="Stack" tags={['!dev', '!autodocs']} asChild>
	<div class="w-80">
		<Timeline items={steps} current={(step) => step.id === 'build'}>
			{#snippet item(step)}
				<p class="text-sm text-foreground">{step.label}</p>
			{/snippet}
		</Timeline>
	</div>
</Story>

<Story name="Axis" tags={['!dev', '!autodocs']} asChild>
	<Timeline items={steps} variant="axis" current={(step) => step.id === 'ship'} class="grid grid-cols-3 gap-x-8">
		{#snippet item(step)}
			<p class="text-sm text-foreground">{step.label}</p>
		{/snippet}
	</Timeline>
</Story>
