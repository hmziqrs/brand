<script lang="ts">
  import LiveWidget from "$brand/components/live-widget.svelte";
  import type { LiveTileSnapshot } from "@hmziq/brand-core/live";
  import type { LiveActivityProps } from "@hmziq/brand-core/props";
  import type { Snippet } from "svelte";
  let { snapshot, kind = "build", autoplay, controls, onupdate, group, class: className }: LiveActivityProps & { controls?: Snippet; onupdate?: (snapshot: LiveTileSnapshot) => void; class?: string } = $props();
</script>

<LiveWidget {snapshot} {kind} {autoplay} {controls} {onupdate} {group} class={className} presentation="activity" />
