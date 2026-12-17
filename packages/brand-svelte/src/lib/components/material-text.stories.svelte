<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import MaterialText from './material-text.svelte'

	const { Story } = defineMeta({
		id: 'custom-material-text',
		title: 'Primitives/Brand marks/Material text',
		component: MaterialText,
		parameters: { layout: 'centered' },
		args: { class: 'w-full max-w-2xl' },
	})
</script>

<Story name="Copper" />
<Story name="Foil" tags={['!dev', '!autodocs']} args={{ look: { material: 'folded-foil', text: 'Folded\nin foil.' } }} />
<Story name="Mono" tags={['!dev', '!autodocs']} args={{ look: { font: 'mono', material: 'brushed-alloy', text: 'Material\ntype.' } }} />
<Story name="Still" tags={['!dev', '!autodocs']} args={{ paused: true }} />
<Story name="Carbon on orange" tags={['!dev', '!autodocs']} asChild>
	<div class="grid min-h-80 w-full max-w-2xl items-center rounded-card bg-primary p-6 text-on-brand sm:min-h-[28rem] sm:p-12">
		<MaterialText look={{ material: 'carbon-twill', text: 'Carbon\nfiber.', align: 'center', size: 144, weight: 800, zoom: 0.5, tintAmount: 0 }} />
	</div>
</Story>
