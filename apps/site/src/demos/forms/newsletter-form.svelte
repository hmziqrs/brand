<script lang="ts">
	import NewsletterForm from "@hmziqrs/brand-svelte/components/newsletter-form.svelte";
</script>

<div class="flex min-w-0 flex-col gap-3">
	<NewsletterForm variant="stacked" config={{ action: "/docs/components/forms/", mode: "preview" }} uid="forms-newsletter" />
</div>
