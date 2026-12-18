<script lang="ts">
	import RingGauge from "@hmziqrs/brand-svelte/components/ring-gauge.svelte";
</script>

<div class="flex flex-wrap items-center gap-8 text-sm">
	<div class="flex items-center gap-3">
		<RingGauge value={0.72} />
		<div class="flex flex-col">
			<span>Storage</span>
			<span class="text-muted-foreground">72% used</span>
		</div>
	</div>
	<div class="flex items-center gap-3">
		<RingGauge value={0.92} tone="warning" />
		<div class="flex flex-col">
			<span>Quota</span>
			<span class="text-muted-foreground">92% used</span>
		</div>
	</div>
	<div class="flex items-center gap-3">
		<RingGauge value={3} tone="destructive" />
		<div class="flex flex-col">
			<span>Failed checks</span>
			<span class="text-muted-foreground">3 open</span>
		</div>
	</div>
</div>
