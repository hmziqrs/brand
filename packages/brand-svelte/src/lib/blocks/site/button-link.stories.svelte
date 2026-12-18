<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import { Button } from '$brand/ui/button/index.js';

	const { Story } = defineMeta({
		id: 'piece-button-link',
		title: 'Components/Navigation/ButtonLink',
		component: Button,
		parameters: { layout: 'centered' },
	})
</script>

<Story name="Default" asChild>
	<div class="flex flex-wrap gap-3">
		<Button href="#">Read the docs</Button>
		<Button href="#" variant="outline">See the changelog</Button>
	</div>
</Story>
