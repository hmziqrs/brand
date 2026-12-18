<script lang="ts">
	import CodeBlock from "@hmziqrs/brand-svelte/components/code-block.svelte";
	import Prose from "@hmziqrs/brand-svelte/blocks/site/prose.svelte";
</script>

<Prose size="post" copy>
	<h2>Build the site</h2>
	<p>Run the build from the repository root. The output goes to the dist folder.</p>
	<CodeBlock lang="bash" code="bun run build" copy={false} />
	<p>See the <a href="/docs/">docs</a> for the full list of commands.</p>
</Prose>
