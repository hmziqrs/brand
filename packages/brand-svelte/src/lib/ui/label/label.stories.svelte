<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import { Label } from '$brand/ui/label/index.js'

	const { Story } = defineMeta({
		id: 'ui-base-label',
		title: 'Primitives/Inputs & Controls/Label',
		component: Label,
		parameters: { layout: 'centered' },
	})
</script>

<Story name="Default" asChild>
	<Label for="email">Your email address</Label>
</Story>
