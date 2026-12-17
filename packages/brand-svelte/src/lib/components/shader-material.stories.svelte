<script module lang="ts">
	import { defineMeta } from "@storybook/addon-svelte-csf";
	import ShaderMaterial from "./shader-material.svelte";
	import { shaderPng } from "@hmziqrs/brand-core/shaders/posters";
	import { shaderLooks } from "@hmziqrs/brand-core/shaders/catalog";

	const { Story } = defineMeta({
		id: "custom-shaders",
		title: "Primitives/Materials & Backdrops/Shaders",
		component: ShaderMaterial,
		parameters: { layout: "centered" },
		args: { preset: "oxide-bloom", animated: false, class: "aspect-[8/5] w-3xl max-w-[90vw]" },
		argTypes: {
			preset: { description: "Brand material the shader draws.", control: "select", options: shaderLooks.map(look => look.id) },
			animated: { description: "Runs the shader live instead of a still image." },
		},
	});
</script>

<Story name="Static oxide" />
<Story name="Image only" tags={["!dev", "!autodocs"]} args={{ rendering: "image" }} />
<Story name="PNG only" tags={["!dev", "!autodocs"]} args={{ rendering: "image", poster: shaderPng }} />
<Story name="Transparent image" tags={["!dev", "!autodocs"]} args={{ rendering: "image", transparent: true, opacity: .12 }} />
<Story name="Animated ink" tags={["!dev", "!autodocs"]} args={{ preset: "liquid-ink", animated: true }} />
<Story name="Animated light sweep" tags={["!dev", "!autodocs"]} args={{ preset: "black-sweep", animated: true }} />
<Story name="Static paper" tags={["!dev", "!autodocs"]} args={{ preset: "fibrous-paper" }} />
<Story name="Height map" tags={["!dev", "!autodocs"]} args={{ preset: "hammered-copper", output: 1 }} />
<Story name="Normal map" tags={["!dev", "!autodocs"]} args={{ preset: "hammered-copper", output: 2 }} />
<Story name="Materials" tags={["!dev", "!autodocs"]} asChild>
	<div class="grid w-full max-w-5xl gap-6 sm:grid-cols-2 lg:grid-cols-3">
		{#each ["oxide-bloom", "liquid-ink", "woven-linen", "carbon-twill", "caustic-glass", "fibrous-paper"] as preset (preset)}
			<figure class="space-y-2">
				<ShaderMaterial {preset} rendering="image" class="aspect-[8/5] w-full rounded-control" />
				<figcaption class="text-sm text-muted-foreground">{shaderLooks.find(look => look.id === preset)?.name}</figcaption>
			</figure>
		{/each}
	</div>
</Story>
