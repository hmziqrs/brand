<script lang="ts">
	import ProjectCard from "@hmziqrs/brand-svelte/components/project-card.svelte";

	const project = {
		id: "query-cache",
		name: "query-cache",
		symbol: "Qc",
		preset: "mineral-fault",
		category: "Data loading",
		title: "Cache query results in app state",
		body: "Each query has a key. Results are shared between screens and refetched in the background.",
		facts: ["Rust", "MIT"],
		href: "/docs/components/card/#project-card",
		stars: 1240,
		forks: 86,
		lastCommit: "2026-08-14",
		topics: ["Rust", "Cache", "Async"],
		status: "Shipped",
	};
</script>

<div class="max-w-md">
	<ProjectCard {project} />
</div>
