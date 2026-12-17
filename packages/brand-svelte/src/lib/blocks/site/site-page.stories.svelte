<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import SitePage from './site-page.svelte'
	import ButtonLink from './button-link.svelte'

	const { Story } = defineMeta({
		id: 'piece-site-page',
		title: 'Sections/Layout/SitePage',
		component: SitePage,
		parameters: { layout: 'fullscreen' },
	})
</script>

<Story name="Default" asChild>
	<div class="py-12">
		<SitePage title="Uses" accent="Uses" lede="The editor, terminal and hardware behind every project on this site." back={{ label: 'All pages', href: '#' }}>
			{#snippet actions()}<ButtonLink href="#" variant="outline">Dotfiles</ButtonLink>{/snippet}
			<p class="max-w-prose text-foreground/85">Neovim with a small config, a tiling window manager and one external monitor.</p>
		</SitePage>
	</div>
</Story>
