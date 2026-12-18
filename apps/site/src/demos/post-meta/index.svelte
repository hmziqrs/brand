<script lang="ts">
	import { Byline, PostMeta } from "@hmziqrs/brand-svelte";

	const post = { title: "Shipping the docs site", date: "2026-03-04", updated: "2026-04-12", minutes: 6, topic: "Design" };
	const author = { name: "Mira Chen", href: "#" };
</script>

<div class="flex min-w-0 flex-col gap-4">
	<PostMeta {post} />
	<Byline {author} />
</div>
