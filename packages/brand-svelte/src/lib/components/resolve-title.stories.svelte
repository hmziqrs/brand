<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import ResolveTitle from './resolve-title.svelte'

	const { Story } = defineMeta({
		id: 'custom-resolve-title',
		title: 'Primitives/Brand marks/Resolve title',
		component: ResolveTitle,
		parameters: { layout: 'fullscreen' },
	})
</script>

<Story name="Default" asChild>
	<section data-pointer-host class="flex min-h-[24rem] items-center justify-center px-6 text-center">
		<ResolveTitle text="EXAMPLE LABS" class="text-display font-normal text-foreground [text-indent:0.16em]" />
	</section>
</Story>
