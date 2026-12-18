<script lang="ts">
	import PricingPage from '$brand/blocks/site/pricing-page.svelte';
	import { brandLocale } from '$brand/i18n.js';
	import { localizeHref } from '$brand/i18n/href.js';
	import { pricing } from '#lib/example.js';

	const locale = brandLocale();
</script>

<PricingPage {...pricing} href={localizeHref(pricing.href, locale)} class="[--pricing-top:4rem]" />
