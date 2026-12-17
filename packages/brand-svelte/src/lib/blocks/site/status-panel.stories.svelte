<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import MailCheck from '@lucide/svelte/icons/mail-check'
	import MailX from '@lucide/svelte/icons/mail-x'
	import ButtonLink from './button-link.svelte'
	import StatusPanel from './status-panel.svelte'

	const { Story } = defineMeta({ id: 'site-status-panel', title: 'Sections/Pages/Status panel', component: StatusPanel, parameters: { layout: 'centered' } })
</script>

<Story name="Unsubscribed" asChild>
	<StatusPanel title="You are unsubscribed" lede="No more letters will reach this address. Changed your mind? Sign up again any time." tone="success">
		{#snippet icon()}<MailCheck class="lucide" />{/snippet}
		{#snippet actions()}<ButtonLink href="/" size="lg">Back home</ButtonLink>{/snippet}
	</StatusPanel>
</Story>

<Story name="Failed" tags={['!dev', '!autodocs']} asChild>
	<StatusPanel title="That link has expired" lede="Unsubscribe links last seven days. Use the link in a newer letter, or write to us." tone="destructive">
		{#snippet icon()}<MailX class="lucide" />{/snippet}
		{#snippet actions()}
			<ButtonLink href="/" size="lg">Back home</ButtonLink>
			<ButtonLink href="/contact" size="lg" variant="outline">Contact</ButtonLink>
		{/snippet}
	</StatusPanel>
</Story>
