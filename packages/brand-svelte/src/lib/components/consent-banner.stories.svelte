<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import { openConsent } from '@hmziqrs/brand-core/consent'
	import { Button } from '$brand/ui/button/index.js'
	import ConsentBanner from './consent-banner.svelte'

	const keys = {
		card: 'storybook-consent-card',
		bar: 'storybook-consent-bar',
		plain: 'storybook-consent-plain',
		notice: 'storybook-consent-notice',
		choices: 'storybook-consent-choices',
	}

	const { Story } = defineMeta({
		id: 'custom-consent-banner',
		title: 'Components/Feedback/Consent banner',
		component: ConsentBanner,
		parameters: { layout: 'fullscreen' },
		beforeEach: () => {
			for (const key of Object.values(keys)) localStorage.removeItem(key)
		},
	})
</script>

{#snippet reopen(key: string)}
	<Button variant="outline" size="sm" onclick={() => openConsent(key)}>Cookie settings</Button>
{/snippet}

<Story name="Card" asChild>
	<div class="relative min-h-[30rem] p-6">{@render reopen(keys.card)}<ConsentBanner floating={false} storageKey={keys.card} class="absolute start-6 bottom-6" /></div>
</Story>

<Story name="Bar" tags={['!dev', '!autodocs']} asChild>
	<div class="relative flex min-h-[20rem] flex-col justify-between"><div class="p-6">{@render reopen(keys.bar)}</div><ConsentBanner variant="bar" storageKey={keys.bar} /></div>
</Story>

<Story name="Plain labels" tags={['!dev', '!autodocs']} asChild>
	<div class="relative min-h-[20rem] p-6">{@render reopen(keys.plain)}<ConsentBanner floating={false} storageKey={keys.plain} class="absolute start-6 bottom-6" title={false} kinds={[{ id: "analytics", label: "Analytics", body: "Counts visits." }]} lede="This site uses analytics to understand how content performs." labels={{ decline: "Decline", accept: "Accept" }} /></div>
</Story>

<Story name="Notice" tags={['!dev', '!autodocs']} asChild>
	<div class="relative min-h-[20rem] p-6">{@render reopen(keys.notice)}<ConsentBanner mode="notice" floating={false} storageKey={keys.notice} policy="/privacy" class="absolute start-6 bottom-6" /></div>
</Story>

<Story name="Choices" tags={['!dev', '!autodocs']} asChild>
	<div class="relative min-h-[34rem] p-6">{@render reopen(keys.choices)}<ConsentBanner floating={false} storageKey={keys.choices} policy="/privacy" kinds={[{ id: "analytics", label: "Analytics", body: "Counts visits so we can see which pages help." }, { id: "media", label: "Embeds", body: "Loads videos and posts from other sites." }]} class="absolute start-6 bottom-6" /></div>
</Story>
