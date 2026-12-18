<script lang="ts">
	import { Mark, Wordmark } from "@hmziqrs/brand-svelte";
</script>

<div class="flex flex-wrap items-center gap-6">
	<Wordmark name="Ledger" class="text-title" />
	<Wordmark name="ledger" class="text-title" look={{ lowercase: true, shape: "dot" }} />
	<Mark symbol="L" size={40} />
</div>
