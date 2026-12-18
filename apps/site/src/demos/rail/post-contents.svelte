<script lang="ts">
	import PostContents from "@hmziqrs/brand-svelte/blocks/content/post-contents.svelte";

	const items = [
		{ id: "post-svelte-one", label: "One" },
		{ id: "post-svelte-two", label: "Two" },
		{ id: "post-svelte-three", label: "Three" },
	];
</script>

<div class="grid gap-8 lg:grid-cols-[12rem_minmax(0,1fr)]">
	<PostContents variant="rail" {items} label="On this page" />
	<div class="flex min-w-0 flex-col gap-24">
		<section class="flex flex-col gap-3">
			<h3 id="post-svelte-one" class="text-lg font-medium">One</h3>
			<p class="text-muted-foreground">Text for the one section.</p>
		</section>
		<section class="flex flex-col gap-3">
			<h3 id="post-svelte-two" class="text-lg font-medium">Two</h3>
			<p class="text-muted-foreground">Text for the two section.</p>
		</section>
		<section class="flex flex-col gap-3">
			<h3 id="post-svelte-three" class="text-lg font-medium">Three</h3>
			<p class="text-muted-foreground">Text for the three section.</p>
		</section>
	</div>
</div>
