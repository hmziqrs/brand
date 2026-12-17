<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import Badge from './badge.svelte'

	const { Story } = defineMeta({
		id: 'ui-base-badge',
		title: 'Primitives/Feedback/Badge',
		component: Badge,
		parameters: { layout: 'centered' },
	})
</script>

<Story name="Default" asChild>
	<Badge>Badge</Badge>
</Story>

<Story name="Secondary" tags={['!dev', '!autodocs']} asChild>
	<Badge variant="secondary">Badge</Badge>
</Story>

<Story name="Destructive" tags={['!dev', '!autodocs']} asChild>
	<Badge variant="destructive">Badge</Badge>
</Story>

<Story name="Outline" tags={['!dev', '!autodocs']} asChild>
	<Badge variant="outline">Badge</Badge>
</Story>
