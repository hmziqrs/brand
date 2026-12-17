<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import CommitmentCards from './commitment-cards.svelte'

	const { Story } = defineMeta({
		id: 'sections-commitment-cards',
		title: 'Sections/Site Sections/Commitment cards',
		component: CommitmentCards,
		parameters: { layout: 'fullscreen' },
	})
</script>

<script lang="ts">
	import Container from '$brand/blocks/site/container.svelte'
	import { aboutData } from '$brand/blocks/site/stories-data-company.js'
</script>

<Story name="Default" asChild>
	<Container size="wide" class="py-16">
		<CommitmentCards data={aboutData.commitments} />
	</Container>
</Story>

<Story name="3D emblems" tags={['!dev', '!autodocs']} exportName="Emblems3D" asChild>
	<Container size="wide" class="py-16">
		<CommitmentCards accent={false} class="lg:[&_ol]:grid-cols-4" data={{ title: 'Have these ready', seed: 'recipe', items: [{ n: '01', emblem: 'claude', title: 'Claude', body: 'The CLI or the desktop app.' }, { n: '02', emblem: 'globe', title: 'Your sites', body: 'All the sites you have built so far.' }, { n: '03', emblem: 'star', title: 'Sites you love', body: 'Sites whose look you love.' }, { n: '04', emblem: 'hourglass', title: 'A couple of hours', body: 'What the first steps take.' }] }} />
	</Container>
</Story>
