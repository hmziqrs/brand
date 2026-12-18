<script lang="ts">
	import CommentThread from "@hmziqrs/brand-svelte/components/comment-thread.svelte";
	import type { ThreadComment } from "@hmziqrs/brand-core/data";

	const comments: ThreadComment[] = [
		{
			id: "maya",
			name: "Maya Chen",
			at: "2 hours ago",
			body: "The new layout works on a phone. The sidebar folds away on small screens.",
			author: true,
			replies: [
				{ id: "daniel", name: "Daniel Okafor", at: "1 hour ago", body: "Agreed. I also checked the tablet width." },
			],
		},
		{
			id: "priya",
			name: "Priya Nair",
			at: "Yesterday",
			body: "Does the post button stay disabled until there is text?",
		},
	];
</script>

<CommentThread {comments} label="Discussion" />
