<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import LocaleSwitcher from './locale-switcher.svelte'

	const { Story } = defineMeta({
		id: 'custom-locale-switcher',
		title: 'Components/Navigation/Locale switcher',
		component: LocaleSwitcher,
		parameters: { layout: 'fullscreen' },
	})
</script>

<Story name="Default" asChild>
	<div class="flex justify-end p-6">
		<LocaleSwitcher path="/docs/intro" />
	</div>
</Story>

<Story name="Arabic page" tags={['!dev', '!autodocs']} asChild>
	<div class="flex justify-end p-6">
		<LocaleSwitcher path="/docs/intro" locale="ar" />
	</div>
</Story>
