<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf'
	import LegalDocument from './legal-document.svelte'
	import { toLegalDocument } from '@hmziqrs/brand-core/legal-page'
	import { privacy } from './stories-data-pages.js'

	const doc = toLegalDocument(privacy)

	const { Story } = defineMeta({
		id: 'piece-legal-document',
		title: 'Sections/Content & Docs/LegalDocument',
		component: LegalDocument,
		parameters: { layout: 'fullscreen' },
	})
</script>

<Story name="Default" asChild>
	<div class="py-12">
		<LegalDocument {doc} />
	</div>
</Story>
