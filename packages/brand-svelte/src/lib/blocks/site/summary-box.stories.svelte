<script module>
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import SummaryBox from './summary-box.svelte'

	const { Story } = defineMeta({ id: 'content-summary-box', title: 'Components/Content & Docs/Summary box', component: SummaryBox })
</script>

<Story name="Default" asChild>
	<div class="max-w-[46rem]">
		<SummaryBox label="TL;DR">
			One brand kit, two framework ports, one look they both match. Everything else is detail.
		</SummaryBox>
	</div>
</Story>
