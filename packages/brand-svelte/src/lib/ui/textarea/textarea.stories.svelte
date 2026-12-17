<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import { Button } from '$brand/ui/button/index.js'
	import { Label } from '$brand/ui/label/index.js'
	import { Textarea } from '$brand/ui/textarea/index.js'

	const { Story } = defineMeta({
		id: 'ui-base-textarea',
		title: 'Primitives/Inputs & Controls/Textarea',
		component: Textarea,
		parameters: { layout: 'centered' },
	})
</script>

<Story name="Default" asChild>
	<Textarea placeholder="Type your message here." />
</Story>

<Story name="Disabled" tags={['!dev', '!autodocs']} asChild>
	<Textarea placeholder="Type your message here." disabled />
</Story>

<Story name="With Label" tags={['!dev', '!autodocs']} asChild>
	<div class="grid w-full gap-2">
		<Label for="message">Your message</Label>
		<Textarea placeholder="Type your message here." id="message" />
	</div>
</Story>

<Story name="With Text" tags={['!dev', '!autodocs']} asChild>
	<div class="grid w-full gap-2">
		<Label for="message-2">Your Message</Label>
		<Textarea placeholder="Type your message here." id="message-2" />
		<p class="text-muted-foreground text-sm">Your message will be copied to the support team.</p>
	</div>
</Story>

<Story name="With Button" tags={['!dev', '!autodocs']} asChild>
	<div class="grid w-full gap-2">
		<Textarea placeholder="Type your message here." />
		<Button type="submit">Send Message</Button>
	</div>
</Story>
