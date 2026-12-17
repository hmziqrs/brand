<script module lang="ts">
  import { defineMeta } from "@storybook/addon-svelte-csf";
  import LiveDemo from "$brand/blocks/live/live-demo.svelte";
  const { Story } = defineMeta({ id: "custom-live-activity", title: "Components/Feedback/Live activity", component: LiveDemo, parameters: { layout: "centered" }, args: { placement: "activity", autoplay: true }, argTypes: { placement: { description: "Which live surface renders: activity, notification or widget." }, autoplay: { description: "Starts the live demo as soon as it mounts." } } });
</script>

<Story name="Downloads" tags={["!dev", "!autodocs"]} args={{ kind: "downloads" }} />
<Story name="Build" args={{ kind: "build" }} />
<Story name="Active previews" tags={["!dev", "!autodocs"]} args={{ kind: "links" }} />
<Story name="Sync" tags={["!dev", "!autodocs"]} args={{ kind: "sync" }} />
<Story name="Presence" tags={["!dev", "!autodocs"]} args={{ kind: "presence" }} />
<Story name="Still" tags={["!dev", "!autodocs"]} args={{ kind: "downloads", autoplay: false }} />
