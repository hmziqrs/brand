<script lang="ts">
	import AuthLayout from '$brand/blocks/app/auth-layout/auth-layout.svelte';
	import Wordmark from '$brand/components/wordmark.svelte';
	import Rings from '$brand/components/rings.svelte';

	let {
		variant = 'centered',
		title,
		description,
		children,
	}: {
		variant?: 'centered' | 'split';
		title: string;
		description?: string;
		children: import('svelte').Snippet;
	} = $props();
</script>

<AuthLayout {variant} {title} {description}>
	{#snippet brand()}
		<a
			href="/"
			aria-label="Sightline home"
			class="rounded-control outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
		>
			<Wordmark name="Sightline" class="text-lg" />
		</a>
	{/snippet}
	{#snippet aside()}
		<div class="w-full max-w-md">
			<Rings seed="sightline" />
		</div>
	{/snippet}
	{#snippet footer()}
		<nav aria-label="Legal" class="flex items-center gap-4 text-sm">
			<a href="/terms" class="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">Terms</a>
			<a href="/privacy" class="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">Privacy</a>
		</nav>
	{/snippet}
	{@render children()}
</AuthLayout>
