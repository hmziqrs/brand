<script lang="ts">
	import type { CalmFooterProps } from "@hmziqrs/brand-core/props";
	import SiteFooter from "$brand/components/site-footer.svelte";

	let { ...rest }: CalmFooterProps & { class?: string } = $props();
</script>

<SiteFooter {...rest} data-slot="calm-footer" variant="calm" />
