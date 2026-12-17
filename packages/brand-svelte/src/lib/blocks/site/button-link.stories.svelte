<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import ButtonLink from './button-link.svelte'

	const { Story } = defineMeta({
		id: 'piece-button-link',
		title: 'Components/Navigation/ButtonLink',
		component: ButtonLink,
		parameters: { layout: 'centered' },
	})
</script>

<Story name="Default" asChild>
	<div class="flex flex-wrap gap-3">
		<ButtonLink href="#">Read the docs</ButtonLink>
		<ButtonLink href="#" variant="outline">See the changelog</ButtonLink>
	</div>
</Story>
