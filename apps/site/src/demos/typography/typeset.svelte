<script lang="ts">
	import CodeBlock from "@hmziqrs/brand-svelte/components/code-block.svelte";
	import Prose from "@hmziqrs/brand-svelte/blocks/site/prose.svelte";
</script>

<Prose size="page">
	<h2>Set the reading width</h2>
	<p>Keep body text between 60 and 75 characters per line. A narrow column is easier to read than a full-width one.</p>
	<h3>Use the heading levels in order</h3>
	<p>Each section starts with one h2. Smaller headings sit under the section they belong to.</p>
	<ul>
		<li>Keep paragraphs to a few sentences.</li>
		<li>Put commands and code in code blocks.</li>
		<li>Link to the next step where the reader needs it.</li>
	</ul>
	<CodeBlock lang="bash" code="bun run build" copy={false} />
</Prose>
