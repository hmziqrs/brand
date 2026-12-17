<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import RollingNumber from './rolling-number.svelte'
	import { Button } from '$brand/ui/button/index.js'
	import { Slider } from '$brand/ui/slider/index.js'

	const { Story } = defineMeta({
		id: 'custom-rolling-number',
		title: 'Components/Tables & Charts/Rolling number',
		component: RollingNumber,
		parameters: { layout: 'centered' },
		args: { value: 1240 },
		argTypes: {
			value: { description: 'Number to show; it rolls when the value changes.' },
		},
	})
</script>

<script lang="ts">
	let seats = $state(12)
	let count = $state(1240)
</script>

<Story name="Price" asChild>
	<div class="flex max-w-md flex-col gap-4 rounded-card p-6 ring-1 ring-foreground/10">
		<div class="flex items-baseline justify-between text-sm"><span class="text-muted-foreground">People on your team</span><RollingNumber value={seats} class="font-medium" /></div>
		<Slider type="single" bind:value={seats} min={1} max={50} step={1} aria-label="People on your team" />
		<p class="flex items-baseline gap-2"><RollingNumber value={seats * 8} format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }} class="text-figure font-medium" /><span class="text-sm text-muted-foreground">a month</span></p>
	</div>
</Story>

<Story name="Counter" tags={['!dev', '!autodocs']} asChild>
	<div class="flex items-center gap-6">
		<RollingNumber value={count} class="text-figure font-medium" />
		<div class="flex gap-2">
			<Button variant="outline" onclick={() => (count -= 37)}>−37</Button>
			<Button variant="outline" onclick={() => (count += 128)}>+128</Button>
		</div>
	</div>
</Story>
