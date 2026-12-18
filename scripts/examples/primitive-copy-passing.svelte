<script lang="ts">
  let { href, children } = $props();
</script>

<a class="ps-4 border-s" {href}>{@render children()}</a>
<span class="border-transparent">spacer</span>
