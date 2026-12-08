import { env } from "~/env";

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

const SFN_UPCOMING_API_BASE =
  "https://spaceflightnow.com/wp-json/sfn/v1/upcoming";

/** Site visitor cookie set on spaceflightnow.com pages; required for server fetches past Cloudflare. */
const DEFAULT_SFN_SITE_VISITOR = "5e37c3b0f5681ee083aa1dbe";

const FETCH_USER_AGENT =
  "Mozilla/5.0 (compatible; LaunchDash/1.0; +https://spaceflightnow.com/launch-schedule/)";

type ManifestLaunchSite = {
  pad?: string | null;
  spaceport?: string | null;
  location?: string | null;
};

type ManifestLaunch = {
  mission_name?: string | null;
  vehicle?: string | null;
  launch_date_label?: string | null;
  launch_time?: string | null;
  launch_window?: string | null;
  launch_date_iso?: string | null;
  net_date_only?: boolean;
  net_month_only?: boolean;
  date_tbd?: boolean;
  launch_site?: ManifestLaunchSite | null;
  description?: string | null;
};

type UpcomingManifest = {
  launches?: ManifestLaunch[];
};

function sfnSiteVisitorCookie(): string {
  return env.SFN_SV ?? DEFAULT_SFN_SITE_VISITOR;
}

function formatMission(launch: ManifestLaunch): string {
  const vehicle = launch.vehicle?.trim() ?? "";
  const missionName = launch.mission_name?.trim() ?? "";
  if (vehicle && missionName) {
    return `${vehicle} • ${missionName}`;
  }
  return missionName || vehicle || "Unknown mission";
}

function formatDate(launch: ManifestLaunch): string {
  const label = launch.launch_date_label?.trim() ?? "TBD";
  if (launch.net_date_only || launch.net_month_only) {
    if (!/^net\b/i.test(label)) {
      return `NET ${label}`;
    }
  }
  return label;
}

function formatLaunchSite(site: ManifestLaunchSite | null | undefined): string {
  if (!site) {
    return "";
  }

  const locationParts =
    site.location
      ?.split(",")
      .map((part) => part.trim())
      .filter(Boolean) ?? [];
  const region = locationParts.length >= 2 ? (locationParts.at(-2) ?? "") : "";

  return [site.pad, site.spaceport, region].filter(Boolean).join(", ");
}

function formatLaunchTime(launch: ManifestLaunch): string {
  if (launch.date_tbd) {
    return "TBD";
  }

  const launchTime = launch.launch_time?.trim() ?? "";
  if (!launchTime) {
    return "TBD";
  }

  const utcSegment = /UTC:\s*([^/]+)/i.exec(launchTime);
  if (utcSegment?.[1]) {
    return utcSegment[1].trim();
  }

  return launchTime.replace(/\s+/g, " ").trim();
}

function manifestLaunchInstant(launch: ManifestLaunch): string | null {
  if (launch.date_tbd || !launch.launch_date_iso) {
    return null;
  }

  const launchTime = launch.launch_time?.trim() ?? "";
  if (!launchTime) {
    return null;
  }

  if (/^tbd$/i.test(launch.launch_window?.trim() ?? "")) {
    return null;
  }

  const targetMs = Date.parse(launch.launch_date_iso);
  if (Number.isNaN(targetMs)) {
    return null;
  }

  return new Date(targetMs).toISOString();
}

function mapManifestLaunch(launch: ManifestLaunch): SpaceflightNowLaunch {
  return {
    mission: formatMission(launch),
    date: formatDate(launch),
    launchtime: formatLaunchTime(launch),
    launchsite: formatLaunchSite(launch.launch_site),
    description: launch.description?.trim() ?? "",
    launchAtUtc: manifestLaunchInstant(launch),
  };
}

export async function getUpcomingLaunches(
  count = 25,
): Promise<SpaceflightNowLaunch[]> {
  const url = `${SFN_UPCOMING_API_BASE}?limit=${count}`;
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": FETCH_USER_AGENT,
      Cookie: `sfn_sv=${sfnSiteVisitorCookie()}`,
    },
    next: { revalidate: 3600 },
  });

  if (!response.ok) {
    throw new Error(
      `Spaceflight Now manifest responded with ${response.status} ${response.statusText}`,
    );
  }

  const payload = (await response.json()) as UpcomingManifest;
  const launches = Array.isArray(payload.launches) ? payload.launches : [];

  return launches.slice(0, count).map(mapManifestLaunch);
}
