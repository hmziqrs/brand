<script lang="ts">
	import StatusPanel from "@hmziqrs/brand-svelte/blocks/site/status-panel.svelte";
	import { Button } from "@hmziqrs/brand-svelte/ui/button";
	import MailX from "@lucide/svelte/icons/mail-x";
</script>

<StatusPanel
	title="That link has expired"
	lede="Use the link in a newer email, or write to us."
	tone="destructive"
>
	{#snippet icon()}<MailX class="lucide" />{/snippet}
	{#snippet actions()}
		<Button href="/docs/">Back home</Button>
		<Button variant="outline" href="/docs/components/empty-state/">Read the docs</Button>
	{/snippet}
</StatusPanel>
