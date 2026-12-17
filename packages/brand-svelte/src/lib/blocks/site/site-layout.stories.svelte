<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import SiteLayout from './site-layout.svelte'
	import SitePage from './site-page.svelte'

	const { Story } = defineMeta({
		id: 'piece-site-layout',
		title: 'Sections/Layout/SiteLayout',
		component: SiteLayout,
		parameters: { layout: 'fullscreen' },
	})
</script>

<Story name="Default" asChild>
	<SiteLayout head={{ title: 'Uses — hmziq', description: 'The editor, terminal and hardware behind every project.', url: 'https://hmziq.rs/uses' }} path="/uses" rhythm="page">
		<SitePage title="Uses" lede="The editor, terminal and hardware behind every project on this site.">
			<p class="max-w-prose text-foreground/85">Neovim with a small config, a tiling window manager and one external monitor.</p>
		</SitePage>
	</SiteLayout>
</Story>
