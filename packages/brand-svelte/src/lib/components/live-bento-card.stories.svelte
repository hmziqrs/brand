<script module lang="ts">
  import { defineMeta } from "@storybook/addon-svelte-csf";
  import LiveBentoCard from "$brand/components/live-bento-card.svelte";
  const { Story } = defineMeta({ id: "custom-live-bento-card", title: "Components/Cards & Surfaces/Live bento card", component: LiveBentoCard, parameters: { layout: "centered" }, args: { class: "max-w-2xl", autoplay: true }, argTypes: { autoplay: { description: "Starts the live demo as soon as it mounts." } } });
</script>
<Story name="Showcase" args={{ preset: "showcase", label: "Product preview" }} />
<Story name="Words" tags={["!dev", "!autodocs"]} args={{ preset: "words", label: "Typography", class: "max-w-sm" }} />
<Story name="Materials" tags={["!dev", "!autodocs"]} args={{ preset: "materials", label: "Material study" }} />
<Story name="Gallery" tags={["!dev", "!autodocs"]} args={{ preset: "gallery", label: "Screen gallery" }} />
<Story name="Still" tags={["!dev", "!autodocs"]} args={{ autoplay: false, label: "Product preview" }} />
