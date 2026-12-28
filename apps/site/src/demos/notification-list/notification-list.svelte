<script lang="ts">
	import NotificationList, { type Notice } from "@hmziqrs/brand-svelte/components/notification-list.svelte";
	import AtSign from "@lucide/svelte/icons/at-sign";
	import CircleCheck from "@lucide/svelte/icons/circle-check";
	import Package from "@lucide/svelte/icons/package";
	import UserPlus from "@lucide/svelte/icons/user-plus";

	let items = $state.raw<Notice[]>([
		{ id: "mention", title: "Maya Chen mentioned you", body: "Can you review the export format?", at: "09:12", day: "Today", unread: true, icon: AtSign },
		{ id: "build", title: "Build 412 passed", body: "All checks finished in 6 minutes.", at: "08:40", day: "Today", unread: true, icon: CircleCheck },
		{ id: "invite", title: "Sam Lee accepted your invite", at: "16:05", day: "Yesterday", icon: UserPlus },
		{ id: "release", title: "Version 2.3 was published", body: "The changelog is up to date.", at: "11:30", day: "Yesterday", icon: Package },
	]);

	function markRead(ids: string[]) {
		items = items.map((item) => (ids.includes(item.id) ? { ...item, unread: false } : item));
	}
</script>

<div data-demo="notification-list" class="flex w-full max-w-md min-w-0 flex-col">
	<NotificationList {items} readable onread={markRead} />
</div>
