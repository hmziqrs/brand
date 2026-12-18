<script lang="ts">
	import { StatusPanel } from "@hmziqrs/brand-svelte";
	import { Button } from "@hmziqrs/brand-svelte/ui/button";
	import MailCheck from "@lucide/svelte/icons/mail-check";
</script>

<StatusPanel
	title="You are unsubscribed"
	lede="No more letters will reach this address."
	tone="success"
>
	{#snippet icon()}<MailCheck class="lucide" />{/snippet}
	{#snippet actions()}<Button href="/docs/">Back home</Button>{/snippet}
</StatusPanel>
