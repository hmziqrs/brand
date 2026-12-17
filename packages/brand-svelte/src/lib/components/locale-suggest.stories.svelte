<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import LocaleSuggest from './locale-suggest.svelte'

	const { Story } = defineMeta({
		id: 'custom-locale-suggest',
		title: 'Components/Navigation/Locale suggest',
		component: LocaleSuggest,
		parameters: { layout: 'fullscreen' },
	})
</script>

<Story name="Default" asChild>
	<div class="relative flex min-h-[16rem] flex-col justify-end">
		<LocaleSuggest path="/docs/intro" />
	</div>
</Story>
