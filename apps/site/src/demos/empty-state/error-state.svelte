<script lang="ts">
	import { ErrorState } from "@hmziqrs/brand-svelte";

	const retry = () => new Promise<void>((resolve) => setTimeout(resolve, 800));
</script>

<ErrorState kind="offline" onRetry={retry} />
