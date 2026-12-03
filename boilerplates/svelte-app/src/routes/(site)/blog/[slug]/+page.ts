import { post, posts } from '#lib/content.js';
import { error } from '@sveltejs/kit';

export async function load({ params }) {
	const entry = await post(params.slug);
	if (!entry) error(404, 'Post not found');
	const related = (await posts()).filter((p) => p.slug !== entry.slug).slice(0, 3);
	return { entry, related };
}
