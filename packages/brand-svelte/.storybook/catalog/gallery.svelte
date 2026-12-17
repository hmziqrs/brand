<script lang="ts">
	import { onMount } from "svelte";
	import SearchBox from "../../src/lib/blocks/site/search-box.svelte";
	import Tag from "../../src/lib/components/tag.svelte";
	import PieceCard from "./piece-card.svelte";
	import { areas, groupByJob, matches, piecesIn, type Area } from "./roster";

	let { area, theme, locale }: { area: Area; theme?: string; locale?: string } = $props();

	const wide: Area[] = ["sections", "app", "content"];
	const frame = $derived(
		wide.includes(area)
			? { width: 1280, height: 800 }
			: area === "navigation"
				? { width: 1024, height: 576 }
				: { width: 720, height: 450 },
	);

	function previewSize(job: string) {
		if (job === "code/copy-bar") return { width: 408, height: 160 };
		if (job === "navigation/tab-strip" || job === "navigation/section-rail") return { width: 480, height: 300 };
		return frame;
	}

	let query = $state("");

	const all = $derived(piecesIn(area));
	const jobs = $derived(groupByJob(all));
	const groups = $derived(jobs.filter((group) => group.pieces.some((piece) => matches(piece, query))));
	const count = $derived(groups.reduce((sum, group) => sum + group.pieces.length, 0));
	const shared = $derived(groups.filter((group) => group.pieces.length > 1));
	const single = $derived(groups.filter((group) => group.pieces.length === 1).flatMap((group) => group.pieces));
	const globals = $derived({ theme, locale });

	onMount(() => {
		const isolate = (event: MessageEvent) => {
			if (event.source && event.source !== window.parent && event.source !== window) event.stopImmediatePropagation();
		};
		window.addEventListener("message", isolate, true);
		return () => window.removeEventListener("message", isolate, true);
	});
</script>

<main class="gallery" class:wide={wide.includes(area)}>
	<header class="head">
		<div>
			<h1>{areas[area]}</h1>
			<p class="count" aria-live="polite">{count} {count === 1 ? "piece" : "pieces"} across {groups.length} {groups.length === 1 ? "job" : "jobs"}</p>
		</div>
		<SearchBox label="Find a component or job" value={query} onChange={(next) => (query = next)} />
	</header>

	{#if shared.length}
		<section aria-labelledby="shared-{area}">
			<h2 id="shared-{area}">Shared jobs</h2>
			{#each shared as group (group.job)}
				<section class="job" aria-labelledby="job-{group.job}">
					<h3 id="job-{group.job}">{group.task} <Tag>{group.pieces.length}</Tag></h3>
					<div class="grid">
						{#each group.pieces as piece (piece.name)}
							<PieceCard {piece} frame={previewSize(group.job)} {globals} level={4} />
						{/each}
					</div>
				</section>
			{/each}
		</section>
	{/if}

	{#if single.length}
		<section aria-labelledby="single-{area}">
			<h2 id="single-{area}">Individual jobs</h2>
			<div class="grid">
				{#each single as piece (piece.name)}
					<PieceCard {piece} {frame} {globals} level={3} showJob />
				{/each}
			</div>
		</section>
	{/if}

	{#if !count}
		<p class="empty">{all.length ? "No pieces match this filter." : "No pieces have this job area yet."}</p>
	{/if}
</main>

<style>
	.gallery {
		--card-min: 17rem;
		display: flex;
		flex-direction: column;
		gap: 2.5rem;
		min-height: 100vh;
		padding: 2rem clamp(1rem, 3vw, 2.5rem) 4rem;
		background: var(--background);
		color: var(--foreground);
	}

	.gallery.wide {
		--card-min: 24rem;
	}

	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 1rem;
	}

	.head > :global([data-slot="search-box"]) {
		max-width: 22rem;
	}

	h1 {
		margin: 0;
		font-size: 1.75rem;
		font-weight: 600;
		letter-spacing: -0.01em;
	}

	h2 {
		margin: 0 0 1rem;
		font-size: 1.125rem;
		font-weight: 600;
	}

	h3 {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin: 0 0 0.75rem;
		font-size: 0.9375rem;
		font-weight: 600;
		color: var(--muted-foreground);
	}

	.count,
	.empty {
		margin: 0.25rem 0 0;
		font-size: 0.875rem;
		color: var(--muted-foreground);
	}

	.job + .job {
		margin-top: 2rem;
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, var(--card-min)), 1fr));
		gap: 1rem;
	}
</style>
