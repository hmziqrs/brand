<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import { Skeleton } from '$brand/ui/skeleton/index.js'

	const { Story } = defineMeta({
		id: 'ui-base-skeleton',
		title: 'Primitives/Feedback/Skeleton',
		component: Skeleton,
		parameters: { layout: 'centered' },
	})
</script>

<Story name="Default" asChild>
	<div class="flex items-center space-x-4">
		<Skeleton class="h-12 w-12 rounded-full" />
		<div class="space-y-2">
			<Skeleton class="h-4 w-[250px]" />
			<Skeleton class="h-4 w-[200px]" />
		</div>
	</div>
</Story>
