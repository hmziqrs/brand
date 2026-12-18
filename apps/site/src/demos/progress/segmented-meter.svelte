<script lang="ts">
	import SegmentedMeter from "@hmziqrs/brand-svelte/blocks/app/metrics/segmented-meter.svelte";
</script>

<SegmentedMeter
	label="Storage"
	used={62}
	limit={100}
	unit="GB"
	resetsOn="Resets on 1 February"
	segments={[{ value: 30 }, { value: 20, tone: "muted" }, { value: 12, tone: "warning" }]}
/>
