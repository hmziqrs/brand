<script lang="ts">
	import CodeBlock from "@hmziqrs/brand-svelte/components/code-block.svelte";
	import Prose from "@hmziqrs/brand-svelte/blocks/site/prose.svelte";
</script>

<Prose copy>
	<h3>Writing a page</h3>
	<p>Prose styles plain HTML, so a page can be written as headings, paragraphs and lists.</p>
	<ul>
		<li>Keep each paragraph to a few sentences.</li>
		<li>Put commands and code in code blocks.</li>
		<li>Link to the next step where the reader needs it.</li>
	</ul>
	<CodeBlock lang="bash" code="bun run build" copy={false} />
</Prose>
