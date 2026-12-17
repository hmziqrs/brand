<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import LinkBar from './link-bar.svelte'

	const { Story } = defineMeta({ id: 'content-link-bar', title: 'Components/Code & Copy/Link bar', component: LinkBar, parameters: { layout: 'centered' } })
</script>

<Story name="Default" asChild>
	<LinkBar url="https://freeoxide.com/gpui-query" />
</Story>
