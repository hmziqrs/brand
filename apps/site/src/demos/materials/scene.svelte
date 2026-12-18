<script lang="ts">
	import Scene from "@hmziqrs/brand-svelte/components/scene.svelte";
</script>

<div class="relative isolate h-64 overflow-hidden rounded-card border">
	<Scene kind="lattice" class="absolute inset-0 -z-10">
		{#snippet fallback()}
			<p class="flex h-full items-center justify-center text-sm text-muted-foreground">The 3D scene needs WebGL.</p>
		{/snippet}
	</Scene>
	<p class="pointer-events-none relative flex h-full items-end p-6 text-sm font-medium">A 3D lattice. Use the corner button to pause it.</p>
</div>
