<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import TopicChips from './topic-chips.svelte'

	const { Story } = defineMeta({ id: 'content-topic-chips', title: 'Components/Content & Docs/Topic chips', component: TopicChips })
</script>

<script lang="ts">
	import type { Tone } from '@hmziqrs/brand-core/tones'
	const tones: Record<string, Tone> = { Rust: 'orange', GPUI: 'blue', Tooling: 'teal', Writing: 'purple' }
	let topic = $state('Rust')
</script>

<Story name="Default" asChild>
	<TopicChips items={['Rust', 'GPUI', 'Tooling', 'Writing']} bind:value={topic} onChange={(t) => (topic = t)} tone={(t) => tones[t]} />
</Story>
