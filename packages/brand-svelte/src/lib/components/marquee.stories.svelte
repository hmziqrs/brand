<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import Marquee from './marquee.svelte'

	const { Story } = defineMeta({ id: 'custom-marquee', title: 'Components/Content & Docs/Marquee', component: Marquee, parameters: { layout: 'padded' } })
</script>

<script lang="ts">
	import { siGithub, siRust } from 'simple-icons'

	const items = [
		{ label: 'GitHub', href: '#github', icon: siGithub },
		{ label: 'Rust', href: '#rust', icon: siRust },
		{ label: 'Svelte', href: '#svelte', letter: 'S' },
		{ label: 'Astro', href: '#astro', letter: 'A' },
		{ label: 'TypeScript', href: '#typescript', letter: 'T' },
		{ label: 'Postgres', letter: 'P' },
	]
</script>

<Story name="Default" asChild>
	<Marquee {items} />
</Story>

<Story name="Slow" tags={['!dev', '!autodocs']} asChild>
	<Marquee {items} speed={80} />
</Story>