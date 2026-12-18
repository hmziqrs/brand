<script lang="ts">
	import ReleaseTimeline from "@hmziqrs/brand-svelte/blocks/content/release-timeline.svelte";
	import type { ReleaseTimelineProps } from "@hmziqrs/brand-core/props";

	type Releases = ReleaseTimelineProps["releases"];

	const releases: Releases = [
		{
			v: "1.2.0",
			date: "2026-11-03",
			groups: [
				["Added", ["Sample change"]],
				["Fixed", ["Sample fix"]],
			],
		},
		{ v: "1.1.0", date: "2026-09-15", groups: [["Changed", ["Sample change"]]] },
		{ v: "1.0.0", date: "2026-07-01", groups: [["Added", ["Sample change"]]] },
	];
</script>

<ReleaseTimeline {releases} rail latest={releases[0].v} class="max-w-2xl" />
