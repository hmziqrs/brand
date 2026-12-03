<script lang="ts">
	import '../app.css';
	import { Toaster } from '$brand/ui/sonner/index.js';

	let { children } = $props();

	let dark = $state(true);
	$effect(() => {
		dark = document.documentElement.classList.contains('dark');
		const watch = new MutationObserver(() => {
			dark = document.documentElement.classList.contains('dark');
		});
		watch.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
		return () => watch.disconnect();
	});
</script>

{@render children()}

<Toaster theme={dark ? 'dark' : 'light'} />
