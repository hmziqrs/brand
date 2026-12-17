<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import CopyButton from './copy-button.svelte'

	const { Story } = defineMeta({
		id: 'custom-copy-button',
		title: 'Components/Code & Copy/Copy button',
		component: CopyButton,
		parameters: { layout: 'centered' },
	})
</script>

<Story name="With label" asChild>
	<CopyButton text="cargo add gpui-query" label="Copy" />
</Story>

<Story name="Icon only" tags={['!dev', '!autodocs']} asChild>
	<CopyButton text="cargo add gpui-query" />
</Story>
