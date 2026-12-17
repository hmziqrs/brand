<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import DocsSidebar from './docs-sidebar.svelte'

	const { Story } = defineMeta({ id: 'content-docs-sidebar', title: 'Components/Navigation/Docs sidebar', component: DocsSidebar })

	const menu = [
		{
			group: 'Getting started',
			pages: [
				{ title: 'Install', slug: 'install', badge: 'New' },
				{ title: 'Configuration', slug: 'configuration' },
				{ title: 'Guides', slug: 'guides', children: [{ title: 'First query', slug: 'guides/first-query' }, { title: 'Caching', slug: 'guides/caching' }] },
			],
		},
		{
			group: 'Reference',
			pages: [{ title: 'API', slug: 'reference/api' }],
		},
		{
			group: null,
			pages: [{ title: 'GitHub', href: 'https://github.com/example/example' }],
		},
	]
	const hrefForSlug = (slug: string) => '/docs/' + slug
</script>

<Story name="Default" asChild>
	<div class="w-56 px-6 py-8">
		<DocsSidebar {menu} currentSlug="guides/first-query" {hrefForSlug} />
	</div>
</Story>