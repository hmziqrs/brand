<script lang="ts">
	import Mail from "@lucide/svelte/icons/mail";
	import { siWhatsapp } from "@hmziqrs/brand-core/brand-icons";
	import BrandIcon from "$brand/components/brand-icon.svelte";
	import TabStrip from "$brand/components/tab-strip.svelte";
	import { Bubble, BubbleContent } from "$brand/ui/bubble/index.js";
	import { brandkit_kit_parley_from } from "$paraglide/messages/brandkit_kit_parley_from.js";
	import { brandkit_kit_parley_subject } from "$paraglide/messages/brandkit_kit_parley_subject.js";
	import { brandkit_kit_parley_channel_label } from "$paraglide/messages/brandkit_kit_parley_channel_label.js";
	import { brandkit_kit_parley_channel_chat } from "$paraglide/messages/brandkit_kit_parley_channel_chat.js";
	import { brandkit_kit_parley_channel_email } from "$paraglide/messages/brandkit_kit_parley_channel_email.js";
	import { brandkit_kit_parley_caption_chat } from "$paraglide/messages/brandkit_kit_parley_caption_chat.js";
	import { brandkit_kit_parley_caption_email } from "$paraglide/messages/brandkit_kit_parley_caption_email.js";
	import { brandkit_kit_parley_caption_whatsapp } from "$paraglide/messages/brandkit_kit_parley_caption_whatsapp.js";

	type Channel = "chat" | "email" | "whatsapp";

	let channel = $state<Channel>("chat");
</script>

{#snippet chatView()}
	<div class="flex flex-col gap-3">
		<Bubble align="end" class="max-w-[80%]">
			<BubbleContent>Do you ship to Canada?</BubbleContent>
		</Bubble>
		<Bubble variant="outline" class="max-w-[80%]">
			<BubbleContent class="border-border">Yes. It's $12, or free over $150, and takes 4 to 7 working days. Duties are included at checkout.</BubbleContent>
		</Bubble>
	</div>
{/snippet}

{#snippet emailView()}
	<div class="flex flex-col gap-4 text-sm">
		<dl class="grid grid-cols-[4rem_minmax(0,1fr)] gap-y-2 border-b pb-4 text-sm">
			<dt class="text-muted-foreground">{brandkit_kit_parley_from()}</dt>
			<dd>Tidewater Supply &lt;help@tidewater.shop&gt;</dd>
			<dt class="text-muted-foreground">{brandkit_kit_parley_subject()}</dt>
			<dd>Re: Shipping to Toronto</dd>
		</dl>
		<div class="flex max-w-prose flex-col gap-3 text-body">
			<p>Hi Jordan,</p>
			<p>Yes, we ship to Canada. Shipping is $12, and free on orders over $150. Orders arrive in 4 to 7 working days, and duties are already included in the price you see at checkout, so there's nothing extra to pay at the door.</p>
			<p>If you'd like, reply with the items you have in mind and I'll check they're in stock at our Vancouver warehouse.</p>
			<p class="text-muted-foreground">The Tidewater team</p>
		</div>
	</div>
{/snippet}

{#snippet whatsAppView()}
	<div class="mx-auto flex w-full max-w-[22rem] flex-col gap-3 rounded-card border p-4">
		<span class="flex items-center gap-2 border-b pb-3 text-sm font-medium">
			<BrandIcon icon={siWhatsapp} />
			Tidewater Supply
		</span>
		<Bubble align="end" class="max-w-[85%]">
			<BubbleContent>ship to canada?</BubbleContent>
		</Bubble>
		<Bubble variant="outline" class="max-w-[85%]">
			<BubbleContent class="border-border">Yes! $12, free over $150. 4 to 7 days, duties included.</BubbleContent>
		</Bubble>
	</div>
{/snippet}

<div class="flex flex-col gap-4">
	<TabStrip variant="segmented" driver="pressed"
		label={brandkit_kit_parley_channel_label()}
		value={channel}
		onvaluechange={(v) => (channel = v as Channel)}
		items={[
			{ value: "chat", label: brandkit_kit_parley_channel_chat() },
			{ value: "email", label: brandkit_kit_parley_channel_email() },
			{ value: "whatsapp", label: "WhatsApp" },
		]}
	/>
	<div class="h-[22rem] overflow-auto rounded-card border p-6">
		<p class="mb-4 flex items-center gap-2 text-xs text-muted-foreground">
			{#if channel === "email"}<Mail class="lucide size-4" />{/if}
			{channel === "chat" ? brandkit_kit_parley_caption_chat() : channel === "email" ? brandkit_kit_parley_caption_email() : brandkit_kit_parley_caption_whatsapp()}
		</p>
		{#if channel === "chat"}
			{@render chatView()}
		{:else if channel === "email"}
			{@render emailView()}
		{:else}
			{@render whatsAppView()}
		{/if}
	</div>
</div>
