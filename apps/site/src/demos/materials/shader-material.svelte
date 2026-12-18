<script lang="ts">
	import Glass from "@hmziqrs/brand-svelte/components/glass.svelte";
	import ShaderMaterial from "@hmziqrs/brand-svelte/components/shader-material.svelte";
</script>

<div class="relative isolate h-64 overflow-hidden rounded-card border">
	<ShaderMaterial preset="copper-sweep" rendering="live" animated={true} class="absolute inset-0 -z-10" />
	<div class="pointer-events-none relative flex h-full items-end p-6">
		<Glass variant="smoke" class="rounded-control p-4 text-sm font-medium">Drawn live in WebGL. Use the button to pause the animation.</Glass>
	</div>
</div>
