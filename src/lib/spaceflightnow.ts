import { load } from "cheerio";

import { parseLaunchInstant } from "~/lib/launch-time";

export type SpaceflightNowLaunch = {
  mission: string;
  date: string;
  launchtime: string;
  launchsite: string;
  description: string;
  launchAtUtc: string | null;
};

export const SPACEFLIGHT_NOW_LAUNCH_SCHEDULE_URL =
  "https://spaceflightnow.com/launch-schedule/";

const MAX_LAUNCHES_ON_PAGE = 60;

function parseMissionData(text: string): {
  launchtime: string;
  launchsite: string;
} | null {
  const normalized = text.replace(/\s+/g, " ").trim();
  const match = /Launch time:\s*(.*?)\s*Launch site:\s*(.*)/i.exec(normalized);
  if (!match) {
    return null;
  }

  return {
    launchtime: match[1]?.trim() ?? "",
    launchsite: match[2]?.trim() ?? "",
  };
}

function parseLaunchSchedule(
  html: string,
  count: number,
): SpaceflightNowLaunch[] {
  const $ = load(html);
  const launches: SpaceflightNowLaunch[] = [];
  const limit = Math.min(count, MAX_LAUNCHES_ON_PAGE);
  const missionCount = $(".datename .mission").length;

  for (let i = 0; i < limit && i < missionCount; i++) {
    const mission = $(".datename .mission").eq(i).text().trim();
    const date = $(".datename .launchdate").eq(i).text().trim();
    const missionData = parseMissionData($(".missiondata").eq(i).text());

    if (!missionData) {
      break;
    }

    const description =
      $(".missdescrip").eq(i).find("p").first().text().trim() ||
      $(".missdescrip").eq(i).text().trim();

    const instant = parseLaunchInstant(date, missionData.launchtime);

    launches.push({
      mission,
      date,
      launchtime: missionData.launchtime,
      launchsite: missionData.launchsite,
      description,
      launchAtUtc: instant?.toISOString() ?? null,
    });
  }

  return launches;
}

export async function getUpcomingLaunches(
  count = 25,
): Promise<SpaceflightNowLaunch[]> {
  const response = await fetch(SPACEFLIGHT_NOW_LAUNCH_SCHEDULE_URL, {
    next: { revalidate: 3600 },
  });

  if (!response.ok) {
    throw new Error(
      `Spaceflight Now responded with ${response.status} ${response.statusText}`,
    );
  }

  const html = await response.text();
  return parseLaunchSchedule(html, count);
}
