// Social target settings (assets.md phases 4–6): canvas sizes, render fonts and template content.
// Every value here is part of what check:assets proves current.

export const sizes = {
  /** The og:image every site serves. Meta asks for at least this. */
  og: { width: 1200, height: 630 },
  /** X's summary_large_image card, 16:9 like the in-timeline crop. */
  xCard: { width: 1200, height: 675 },
  /** The blog cover, and the per-post og:image. */
  cover: { width: 1200, height: 675 },
  blogOg: { width: 1200, height: 630 },
  avatar: 400,
  xHeader: { width: 1500, height: 500 },
  /** LinkedIn profile background. The photo overlaps its left edge on desktop, so banners keep that side empty. */
  linkedinBackground: { width: 1584, height: 396 },
  /** The GitHub repository social preview (PNG under 1 MB). */
  githubPreview: { width: 1280, height: 640 },
  /** YouTube thumbnail template: 16:9 at 3840×2160. */
  thumbnail: { width: 3840, height: 2160 },
} as const

export const settings = {
  sizes,
// Social images carry no code, so JetBrains Mono never loads here.
  fonts: ["onest-latin-400-normal.ttf", "onest-latin-500-normal.ttf", "onest-latin-600-normal.ttf"],
// Approved site headlines (BRAND.md section 12): cards use these words, never a new slogan.
  headlines: {
    hmziq: "I build apps for phones, computers, the web and the terminal.",
    blog: "Notes from building software.",
    labs: "Experiments, in the open.",
    freeoxide: "Free Rust tools, finished before they ship.",
    "gpui-starter": "Start your desktop app with the boring parts done.",
    "gpui-query": "Load data in GPUI apps without writing the plumbing.",
    "claude-multi": "Use Claude Code with any AI provider.",
    oxlabs: "Web, mobile and desktop apps, built and shipped by a small team.",
  } as Record<string, string>,
// Sample post for the blog cover template only; real covers render per post.
  samplePost: { title: "A cover for every post", date: "1 October 2026" },
// Sample video for the YouTube thumbnail template only; real thumbnails render per video.
  sampleVideo: { title: "A thumbnail for every video" },
// GitHub previews render only for confirmed repos: `repo` null means no preview yet.
  github: [
    { id: "claude-multi", repo: "hmziqrs/claude-multi" },
    { id: "freeoxide", repo: null },
    { id: "gpui-starter", repo: null },
    { id: "gpui-query", repo: null },
  ] as { id: string; repo: string | null }[],
  accounts: {
    github: "hmziqrs",
    x: "hmziqrs",
    linkedin: "in/hmziqrs",
  },
}
