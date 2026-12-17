<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import PullQuote from './pull-quote.svelte'

	const { Story } = defineMeta({ id: 'content-blog-pull-quote', title: 'Components/Content & Docs/Pull quote', component: PullQuote })
</script>

<script lang="ts">
	const goal = 'My personal goal is to never outsource the thinking.'
</script>

<Story name="Margin" asChild>
	<p class="relative max-w-[46rem] px-6 text-body">
		<PullQuote repeated>{goal}</PullQuote>
		AI is fast at prototyping and testing, but it gets some obvious things very wrong. {goal} I work through the core decisions myself and use AI to implement them.
	</p>
</Story>

<Story name="Left" tags={['!dev', '!autodocs']} asChild>
	<p class="relative max-w-[46rem] px-6 text-body">
		<PullQuote variant="left">{goal}</PullQuote>
		AI is fast at prototyping and testing, but it gets some obvious things very wrong.
	</p>
</Story>

<Story name="Ring" tags={['!dev', '!autodocs']} asChild>
	<div class="max-w-[46rem] px-6">
		<PullQuote variant="ring">{goal}</PullQuote>
	</div>
</Story>

<Story name="Signed" tags={['!dev', '!autodocs']} asChild>
	<div class="max-w-[46rem] px-6">
		<PullQuote variant="signed" sign="the lab's README">Maintaining five themes is a full-time job nobody asked for.</PullQuote>
	</div>
</Story>

<Story name="Tldr" tags={['!dev', '!autodocs']} asChild>
	<div class="max-w-[46rem] px-6">
		<PullQuote variant="tldr">Zero-admin blog on Astro + Cloudflare Pages. AI handled implementation, I handled architecture.</PullQuote>
	</div>
</Story>

<Story name="Oxide" tags={['!dev', '!autodocs']} asChild>
	<div class="max-w-[40rem] px-6">
		<PullQuote variant="oxide" repeated>{goal}</PullQuote>
	</div>
</Story>
