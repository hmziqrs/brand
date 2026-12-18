<script module lang="ts">
	import type { ComponentProps } from 'svelte'
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import { hues } from '@hmziqrs/brand-core/color'
	import Chip from './chip.svelte'

	const { Story } = defineMeta({
		id: 'custom-chip',
		title: 'Components/Inputs/Chip',
		component: Chip,
		parameters: { layout: 'centered' },
		args: { pressed: false },
		argTypes: {
			pressed: { description: 'Pressed state: the border and text switch to foreground.', control: 'boolean' },
			tone: {
				description: 'Marker dot colour.',
				control: 'select',
				options: [undefined, ...hues],
			},
			count: { description: 'Count shown as a Tag after the label.', control: 'number' },
		},
	})
</script>

{#snippet template(args: ComponentProps<typeof Chip>)}
	<Chip {...args}>Design</Chip>
{/snippet}

<Story name="Default" {template} />

<Story name="Pressed" tags={['!dev', '!autodocs']} asChild>
	<div class="flex flex-wrap gap-2">
		<Chip pressed>Design</Chip>
		<Chip>Engineering</Chip>
	</div>
</Story>

<Story name="Tone and count" tags={['!dev', '!autodocs']} asChild>
	<div class="flex flex-wrap gap-2">
		<Chip tone="green" count={3}>Added</Chip>
		<Chip tone="teal" pressed count={1}>Fixed</Chip>
	</div>
</Story>

<Story name="As link" tags={['!dev', '!autodocs']} asChild>
	<Chip href="#">Docs</Chip>
</Story>
