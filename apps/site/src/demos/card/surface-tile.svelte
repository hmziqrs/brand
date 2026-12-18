<script lang="ts">
	import AppMock from "@hmziqrs/brand-svelte/components/app-mock.svelte";
	import SurfaceTile from "@hmziqrs/brand-svelte/components/surface-tile.svelte";
</script>

<div class="grid gap-3 sm:grid-cols-2">
	<SurfaceTile preset="copper-sweep" title="Desktop apps" body="Mac, Windows and Linux builds." tag="Desktop" href="/docs/components/card/#surface-tile" class="min-h-[19rem]">
		{#snippet art()}<AppMock kind="desktop" title="Ledger" class="mx-auto max-w-[440px] bg-background" />{/snippet}
	</SurfaceTile>
	<SurfaceTile preset="oxide-bloom" title="Command-line tools" body="Installed with one command." tag="Terminal" href="/docs/components/card/#surface-tile" class="min-h-[19rem]">
		{#snippet art()}<AppMock kind="terminal" class="mx-auto max-w-[300px]" />{/snippet}
	</SurfaceTile>
</div>
