import { version } from "../../package.json";

export interface BuildInfo {
  builtAt: string;
  commit: string | null;
  commits: { hash: string; subject: string }[];
  uncommitted: boolean | null;
}
declare const __APP_BUILD__: BuildInfo;
export const build: BuildInfo = __APP_BUILD__;
export const release = {
  version,
  date: "2026-12-09",
  title: "Clearer imports, reporting and everyday help",
  improvements: [
    "Help with this page is available across the workspace, with guidance beside important fields.",
    "Choose monthly, calendar-year or financial-year reports, including the previous two financial years.",
    "About this application brings version information and release notes together.",
    "The browser icon has a solid background for clearer visibility.",
  ],
  fixes: [
    "Dependency security updates are included in this release.",
    "Registration imports accept Nil or None as zero attendees while preserving original responses.",
    "No, None and similar empty intention responses no longer appear as Mass intentions.",
    "Help follows the current Settings routes and describes saving expenses and proof together.",
  ],
} as const;
