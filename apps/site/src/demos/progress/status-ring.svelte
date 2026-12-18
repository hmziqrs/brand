<script lang="ts">
	import StatusRing from "@hmziqrs/brand-svelte/components/status-ring.svelte";
</script>

<div class="flex min-w-0 flex-col gap-3 text-sm">
	<div class="flex items-center gap-3">
		<StatusRing state="on" />
		<span>Web app</span>
		<span class="text-muted-foreground">Online</span>
	</div>
	<div class="flex items-center gap-3">
		<StatusRing state="off" />
		<span>Worker</span>
		<span class="text-muted-foreground">Stopped</span>
	</div>
	<div class="flex items-center gap-3">
		<StatusRing state="stale" />
		<span>Search index</span>
		<span class="text-muted-foreground">Not updated</span>
	</div>
</div>
