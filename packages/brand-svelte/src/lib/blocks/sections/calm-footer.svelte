<script lang="ts">
	import type { CalmFooterProps } from "@hmziq/brand-core/props";
	import type { Social } from "@hmziq/brand-core/vocabulary";
	import { platformOf } from "@hmziq/brand-core/social";
	import SiteFooter from "$brand/components/site-footer.svelte";

	let { newsletter = true, socials, ...rest }: CalmFooterProps & { class?: string } = $props();

	const list: Social[] | undefined = $derived(
		socials?.map((s): Social => ("platform" in s ? s : { platform: platformOf(s.label) ?? platformOf(s.href) ?? "link", href: s.href, label: s.label })),
	);
	const attrs = { "data-slot": "calm-footer" };
</script>

<SiteFooter {...rest} {...attrs} variant="calm" socials={list} {newsletter} />
