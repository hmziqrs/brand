<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import Slider from './slider.svelte'

	const { Story } = defineMeta({
		id: 'ui-base-slider',
		title: 'Primitives/Inputs & Controls/Slider',
		component: Slider,
		parameters: { layout: 'centered' },
	})
</script>

<Story name="Default" asChild>
	<Slider type="single" value={33} max={100} step={1} aria-label="Progress" />
</Story>

<Story name="Vertical" tags={['!dev', '!autodocs']} asChild>
	<Slider
		type="single"
		value={33}
		max={100}
		step={1}
		orientation="vertical"
		class="h-40"
		aria-label="Progress"
	/>
</Story>

<Story name="Disabled" tags={['!dev', '!autodocs']} asChild>
	<Slider type="single" value={33} max={100} step={1} disabled aria-label="Progress" />
</Story>
