<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import Colors from './colors.svelte'
	import CustomComponents from './custom-components.svelte'
	import Icons from './icons.svelte'
	import Introduction from './introduction.svelte'
	import Signature from './signature.svelte'
	import Typography from './typography.svelte'
	import Writing from './writing.svelte'

	const { Story } = defineMeta({
		id: 'brand',
		title: 'Primitives/Foundations/Brand guide',
		parameters: { layout: 'fullscreen' },
	})
</script>

<Story name="Introduction" asChild>
	<Introduction />
</Story>

<Story name="Typography" tags={['!dev', '!autodocs']} asChild>
	<Typography />
</Story>

<Story name="Colors" tags={['!dev', '!autodocs']} asChild>
	<Colors />
</Story>

<Story name="Writing" tags={['!dev', '!autodocs']} asChild>
	<Writing />
</Story>

<Story name="Icons" asChild>
	<Icons />
</Story>

<Story name="Signature" asChild>
	<Signature />
</Story>

<Story name="Custom components" asChild>
	<CustomComponents />
</Story>
