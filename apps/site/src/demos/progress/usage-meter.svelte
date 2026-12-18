<script lang="ts">
	import { SegmentedMeter } from "@hmziqrs/brand-svelte";
</script>

<div class="flex min-w-0 flex-col gap-6">
	<SegmentedMeter data-slot="usage-meter" label="Seats" used={6} limit={10} unit="seats" resetsOn="Resets on 1 February" />
	<SegmentedMeter data-slot="usage-meter" label="Projects" used={10} limit={10} unit="projects" limitMessage="Upgrade to add a project" />
</div>
