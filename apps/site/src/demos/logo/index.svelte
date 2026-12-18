<script lang="ts">
	import Mark from "@hmziqrs/brand-svelte/components/mark.svelte";
	import Wordmark from "@hmziqrs/brand-svelte/components/wordmark.svelte";
</script>

<div class="flex flex-wrap items-center gap-6">
	<Wordmark name="Ledger" class="text-title" />
	<Wordmark name="ledger" class="text-title" look={{ lowercase: true, shape: "dot" }} />
	<Mark symbol="L" size={40} />
</div>
