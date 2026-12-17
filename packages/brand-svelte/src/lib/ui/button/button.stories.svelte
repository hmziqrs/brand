<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import Loader2 from '@lucide/svelte/icons/loader-2'
	import Mail from '@lucide/svelte/icons/mail'
	import ArrowRight from '@lucide/svelte/icons/arrow-right'
	import { Button } from '$brand/ui/button/index.js'
	import Rings from '$brand/components/rings.svelte'
	import ShaderMaterial from '$brand/components/shader-material.svelte'

	const glassStages = ['copper-sweep', 'etched-silk']
	const darkStages = ['cast-iron', 'carbon-twill', 'black-ice', 'lava-fissures']

	const { Story } = defineMeta({
		id: 'ui-base-button',
		title: 'Primitives/Inputs & Controls/Button',
		component: Button,
		parameters: { layout: 'centered' },
	})
</script>

<Story name="Default" asChild>
	<Button>Button</Button>
</Story>

<Story name="Outline" tags={['!dev', '!autodocs']} asChild>
	<Button variant="outline">Button</Button>
</Story>

<Story name="Ghost" tags={['!dev', '!autodocs']} asChild>
	<Button variant="ghost">Button</Button>
</Story>

<Story name="Secondary" tags={['!dev', '!autodocs']} asChild>
	<Button variant="secondary">Button</Button>
</Story>

<Story name="Destructive" tags={['!dev', '!autodocs']} asChild>
	<Button variant="destructive">Button</Button>
</Story>

<Story name="Link" tags={['!dev', '!autodocs']} asChild>
	<Button variant="link">Button</Button>
</Story>

<Story name="Glass" tags={['!dev', '!autodocs']} asChild parameters={{ layout: 'fullscreen' }}>
	<div class="grid sm:grid-cols-2">
		{#each glassStages as preset (preset)}
			<div class="relative isolate grid min-h-80 place-items-center overflow-hidden p-8">
				<ShaderMaterial rendering="image" {preset} controls={false} class="absolute inset-0 -z-10" />
				<div class="flex flex-wrap items-center justify-center gap-3">
					<Button variant="glass">Read the story</Button>
					<Button variant="glass">See the kit<ArrowRight class="lucide" aria-hidden="true" data-icon="inline-end" /></Button>
					<Button variant="glass" size="icon" title="Mail"><Mail class="lucide" aria-hidden="true" /></Button>
				</div>
			</div>
		{/each}
	</div>
</Story>

<Story name="Glass Dark" tags={['!dev', '!autodocs']} asChild parameters={{ layout: 'fullscreen' }}>
	<div class="grid sm:grid-cols-2">
		{#each darkStages as preset (preset)}
			<div class="relative isolate grid min-h-64 place-items-center overflow-hidden p-8">
				<ShaderMaterial rendering="image" {preset} controls={false} class="absolute inset-0 -z-10" />
				<div class="flex flex-wrap items-center justify-center gap-3">
					<Button variant="glass-dark">Read the story</Button>
					<Button variant="glass-dark">See the kit<ArrowRight class="lucide" aria-hidden="true" data-icon="inline-end" /></Button>
				</div>
			</div>
		{/each}
	</div>
</Story>

<Story name="Glass In A Hero" tags={['!dev', '!autodocs']} asChild parameters={{ layout: 'fullscreen' }}>
	<div class="relative isolate flex min-h-[32rem] items-center overflow-hidden px-6 py-24 md:px-16">
		<ShaderMaterial rendering="image" preset="copper-sweep" controls={false} class="absolute inset-0 -z-10" />
		<div class="flex max-w-xl flex-col gap-6">
			<h1 class="text-title font-medium text-balance">One look for every site.</h1>
			<div class="flex flex-wrap gap-3">
				<Button size="lg">Get started</Button>
				<Button variant="glass" size="lg">Read the story</Button>
			</div>
		</div>
	</div>
</Story>

<Story name="Glass Over Rings" tags={['!dev', '!autodocs']} asChild parameters={{ layout: 'fullscreen' }}>
	<div class="relative isolate grid min-h-[26rem] items-center overflow-hidden p-6 md:p-12">
		<Rings seed="glass-button" class="absolute top-1/2 left-1/2 -z-10 w-[46rem] max-w-none -translate-1/2" />
		<div class="flex flex-wrap justify-center gap-3">
			<Button variant="glass">Read the story</Button>
			<Button variant="glass">See the kit</Button>
		</div>
	</div>
</Story>

<Story name="Loading" tags={['!dev', '!autodocs']} asChild>
	<Button variant="outline" disabled>
		<Loader2 class="lucide mr-2 h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
		Button
	</Button>
</Story>

<Story name="With Icon" tags={['!dev', '!autodocs']} asChild>
	<Button variant="secondary">
		<Mail class="lucide mr-2 h-4 w-4" aria-hidden="true" />
		Login with Email Button
	</Button>
</Story>

<Story name="Small" tags={['!dev', '!autodocs']} asChild>
	<Button size="sm">Button</Button>
</Story>

<Story name="Large" tags={['!dev', '!autodocs']} asChild>
	<Button size="lg">Button</Button>
</Story>

<Story name="Icon" tags={['!dev', '!autodocs']} asChild>
	<Button variant="secondary" size="icon" title="Mail"><Mail class="lucide" aria-hidden="true" /></Button>
</Story>

<Story name="Icon Small" tags={['!dev', '!autodocs']} asChild>
	<Button variant="secondary" size="icon-sm" title="Mail"><Mail class="lucide" aria-hidden="true" /></Button>
</Story>

<Story name="Icon Large" tags={['!dev', '!autodocs']} asChild>
	<Button variant="secondary" size="icon-lg" title="Mail"><Mail class="lucide" aria-hidden="true" /></Button>
</Story>

<Story name="Disabled" tags={['!dev', '!autodocs']} asChild>
	<Button disabled>Button</Button>
</Story>
