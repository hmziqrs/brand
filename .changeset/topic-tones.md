---
"@hmziq/brand-core": minor
"@hmziq/brand-astro": minor
---

Breaking: topic colors come from one place and use only the category hues teal, purple and pink, so a topic never looks like a status (decision 3). `site.topicTone(topic)` hashes the topic onto those three unless `topics.tones` in the site config pins it, and `toneFor(name)` in `@hmziq/brand-core/tones` does the same outside a site. Function `tone` props on PostHeader, PostArticle, PostMeta, PostList, PostCard, TopicCards, MagazineIndex and BlogIndex still work for one release. Topic colors on existing sites change.

Migrate:
- Remove `tone={fn}` from the post pieces.
- To keep a topic's color, pin it in the site config: `topics: { tones: { Engineering: "teal", Design: "purple" } }`.
- A topic that was blue, green, orange, red or yellow picks one of teal, purple or pink.
