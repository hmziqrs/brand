<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import KindTag from './kind-tag.svelte'

	const { Story } = defineMeta({ id: 'content-changelog-kind-tag', title: 'Components/Feedback/Kind tag', component: KindTag })
</script>

<Story name="Default" asChild>
	<p class="flex flex-wrap items-center gap-2 px-6">
		<KindTag kind="Added" count={2} />
		<KindTag kind="Changed" />
		<KindTag kind="Fixed" count={3} />
		<KindTag kind="Blog" />
	</p>
</Story>
