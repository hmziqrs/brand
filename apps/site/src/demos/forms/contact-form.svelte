<script lang="ts">
	import ContactForm from "@hmziqrs/brand-svelte/components/contact-form.svelte";
</script>

<div class="flex min-w-0 flex-col gap-3">
	<ContactForm
		config={{ action: "/docs/components/forms/", mode: "preview", turnstile: { sitekey: "1x00000000000000000000AA" } }}
		fields={{ subject: true }}
		uid="forms-contact"
	/>
</div>
