<script lang="ts">
	import CodeLines from "@hmziqrs/brand-svelte/components/code-lines.svelte";

	const code = `export function greet(name: string) {
  return "Hello, " + name;
}`;
</script>

<CodeLines {code} lang="typescript" />
