<script lang="ts">
	import AskAiBar from "@hmziqrs/brand-svelte/blocks/content/ask-ai-bar.svelte";
</script>

<div class="flex flex-col gap-6">
	<AskAiBar
		url="https://example.com/docs/components/post-meta/"
		title="Post meta"
		intent="docs"
		markdownUrl="/docs/components/post-meta.md"
		variant="bar"
	/>
	<AskAiBar
		url="https://example.com/posts/shipping-the-docs-site/"
		title="Shipping the docs site"
		intent="summarize"
		variant="compact"
	/>
	<AskAiBar
		url="https://example.com/"
		title="Example"
		intent="site"
		variant="sentence"
	/>
</div>
