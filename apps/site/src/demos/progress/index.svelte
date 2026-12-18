<script lang="ts">
	import { Progress } from "@hmziqrs/brand-svelte/ui/progress";
	import RingGauge from "@hmziqrs/brand-svelte/components/ring-gauge.svelte";
	import StatusRing from "@hmziqrs/brand-svelte/components/status-ring.svelte";
</script>

<div class="flex min-w-0 flex-col gap-6">
	<div class="flex flex-col gap-3">
		<div class="flex items-center justify-between gap-4 text-sm">
			<span>Upload</span>
			<span class="text-muted-foreground">64%</span>
		</div>
		<Progress value={64} aria-label="Upload progress" />
	</div>
	<div class="flex flex-wrap items-center gap-6 text-sm">
		<div class="flex items-center gap-3">
			<RingGauge value={0.64} />
			<span>Storage used</span>
		</div>
		<div class="flex items-center gap-3">
			<StatusRing state="on" />
			<span>Sync running</span>
		</div>
	</div>
</div>
