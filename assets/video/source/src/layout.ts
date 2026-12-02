// Shot placement in a 1920×1080 frame. Kept out of the components so they fast-refresh and place rings identically.

/** The rings coming in from the right edge, as the site hero shows them. */
export const ringsStyle = { position: "absolute", top: "50%", right: "-4%", width: "62%", transform: "translateY(-50%)" } as const
