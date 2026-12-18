<script lang="ts">
	import { Input } from "@hmziqrs/brand-svelte/ui/input";
	import { Label } from "@hmziqrs/brand-svelte/ui/label";
	import { Textarea } from "@hmziqrs/brand-svelte/ui/textarea";
</script>

<div class="flex w-full max-w-sm min-w-0 flex-col gap-6">
	<div class="flex flex-col gap-2">
		<Label for="contact-svelte-name">Name</Label>
		<Input id="contact-svelte-name" placeholder="Ada Lovelace" />
	</div>
	<div class="flex flex-col gap-2">
		<Label for="contact-svelte-email">Email</Label>
		<Input id="contact-svelte-email" type="email" placeholder="you@example.com" />
	</div>
	<div class="flex flex-col gap-2">
		<Label for="contact-svelte-message">Message</Label>
		<Textarea id="contact-svelte-message" placeholder="How can we help?" />
	</div>
</div>
