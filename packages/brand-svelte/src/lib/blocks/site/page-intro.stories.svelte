<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import PageIntro from './page-intro.svelte'

	const { Story } = defineMeta({ id: 'site-sections-page-intro', title: 'Sections/Heroes/Page intro', component: PageIntro })
</script>

<Story name="Default" asChild>
	<PageIntro>
		{#snippet title()}Questions people actually ask{/snippet}
		{#snippet lede()}Everything that came up more than twice while building it.{/snippet}
	</PageIntro>
</Story>

<Story name="Title only" tags={['!dev', '!autodocs']} asChild>
	<PageIntro>
		{#snippet title()}Changelog{/snippet}
	</PageIntro>
</Story>
