<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import Progress from './progress.svelte'

	const { Story } = defineMeta({
		id: 'ui-base-progress',
		title: 'Primitives/Feedback/Progress',
		component: Progress,
		parameters: { layout: 'centered' },
	})
</script>

<Story name="Default" asChild>
	<Progress aria-label="Progress" value={30} max={100} />
</Story>

<Story name="Indeterminate" tags={['!dev', '!autodocs']} asChild>
	<Progress aria-label="Loading" max={100} />
</Story>

<Story name="Completed" tags={['!dev', '!autodocs']} asChild>
	<Progress aria-label="Progress" value={100} max={100} />
</Story>
