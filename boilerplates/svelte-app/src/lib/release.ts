import { changelogSummary } from "@hmziqrs/brand-core/changelog";
import markdown from "#root/CHANGELOG.md?raw";

export const changelog = markdown;
export const { latest } = changelogSummary(markdown);
