<script lang="ts">
	import ProviderCard from "@hmziqrs/brand-svelte/components/provider-card.svelte";

	const provider = {
		id: "acme",
		name: "Acme Models",
		tagline: "Send requests to hosted models through one API.",
		letter: "A",
		baseUrl: "https://api.example.com/v1",
		models: ["acme-large", "acme-small"],
		pricing: "Pay per token",
		docsHref: "/docs/components/card/#provider-card",
	};
</script>

<div class="max-w-md">
	<ProviderCard {provider} />
</div>
