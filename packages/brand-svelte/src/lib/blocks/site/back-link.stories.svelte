<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import BackLink from './back-link.svelte'

	const { Story } = defineMeta({
		id: 'piece-back-link',
		title: 'Components/Navigation/BackLink',
		component: BackLink,
		parameters: { layout: 'centered' },
	})
</script>

<Story name="Default" args={{ href: '#', label: 'All posts' }} />
