<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import SocialIcon from './social-icon.svelte'
	import type { SocialPlatform } from '@hmziqrs/brand-core/social'

	const platforms: { platform: SocialPlatform; label: string }[] = [
		{ platform: 'github', label: 'GitHub' },
		{ platform: 'x', label: 'X' },
		{ platform: 'linkedin', label: 'LinkedIn' },
		{ platform: 'bluesky', label: 'Bluesky' },
		{ platform: 'youtube', label: 'YouTube' },
		{ platform: 'rss', label: 'RSS' },
		{ platform: 'mail', label: 'Email' },
	]

	const { Story } = defineMeta({
		id: 'piece-social-icon',
		title: 'Components/Navigation/SocialIcon',
		component: SocialIcon,
		parameters: { layout: 'centered' },
	})
</script>

<Story name="Default" asChild>
	<ul class="flex flex-wrap gap-6">
		{#each platforms as item (item.platform)}
			<li class="flex flex-col items-center gap-2">
				<SocialIcon platform={item.platform} label={item.label} />
				<span class="text-xs text-muted-foreground">{item.label}</span>
			</li>
		{/each}
	</ul>
</Story>
