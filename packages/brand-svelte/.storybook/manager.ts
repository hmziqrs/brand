import { addons } from "storybook/manager-api";
import { STORY_MISSING } from "storybook/internal/core-events";
import { brandDark } from "./brand-theme";

addons.setConfig({
  theme: brandDark,
  sidebar: { showRoots: true },
});

addons.register("brand/pinned-story-links", (api) => {
  api.on(STORY_MISSING, (id: unknown) => {
    const index = api.getIndex();
    if (typeof id !== "string" || !index || index.entries[id]) return;
    const match = Object.values(index.entries).find(
      (entry) => entry.type === "story" && api.storyId(entry.title, entry.id.split("--")[1]) === id,
    );
    if (match) api.selectStory(match.id);
  });
});
