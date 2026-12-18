<script lang="ts">
	import ChannelCard from "@hmziqrs/brand-svelte/components/channel-card.svelte";
</script>

<div class="grid gap-4 sm:grid-cols-2">
	<ChannelCard href="mailto:hello@example.com" label="Email" value="hello@example.com" summary="For questions about the kit." copy copyText="hello@example.com">
		{#snippet icon()}<span aria-hidden="true">@</span>{/snippet}
	</ChannelCard>
	<ChannelCard href="https://github.com" label="GitHub" summary="For bugs and feature requests." external>
		{#snippet icon()}<span aria-hidden="true">GH</span>{/snippet}
	</ChannelCard>
</div>
<div class="mt-4 grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-4 border-t">
	<ChannelCard variant="row" href="https://github.com" label="GitHub" summary="For bugs and feature requests." external>
		{#snippet icon()}<span aria-hidden="true">GH</span>{/snippet}
	</ChannelCard>
</div>
