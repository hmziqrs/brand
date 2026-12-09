<script lang="ts">
  import LiveWidget from "$brand/components/live-widget.svelte";
  import type { Snippet } from "svelte";
  import type { LiveNotificationProps } from "@hmziqrs/brand-core/props";
  let { snapshot, kind = "sync", autoplay = true, controls, group, class: className }: LiveNotificationProps & { controls?: Snippet; class?: string } = $props();
</script>

<LiveWidget {snapshot} {kind} {autoplay} {controls} {group} class={className} presentation="notification" />
