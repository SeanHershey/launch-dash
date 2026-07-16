import { CountdownDocumentTitle } from "~/components/countdown-document-title";
import { LaunchCard } from "~/components/launch-card";
import {
  formatCountdownTabTitle,
  isActiveCountdownLaunch,
} from "~/lib/launch-time";
import {
  getUpcomingLaunches,
  SPACEFLIGHT_NOW_LAUNCH_SCHEDULE_URL,
} from "~/lib/spaceflightnow";

export const revalidate = 3600;

const LAUNCH_COUNT = 25;

export async function generateMetadata() {
  let launchAtUtc: string | null = null;
  let mission: string | null = null;

  try {
    const launches = await getUpcomingLaunches(LAUNCH_COUNT);
    const nowMs = Date.now();
    const next = launches.find((launch) =>
      isActiveCountdownLaunch(launch.launchAtUtc, nowMs),
    );
    launchAtUtc = next?.launchAtUtc ?? null;
    mission = next?.mission ?? null;
  } catch {
    launchAtUtc = null;
    mission = null;
  }

  return {
    title: formatCountdownTabTitle(launchAtUtc, Date.now(), mission),
  };
}

export default async function HomePage() {
  let launches: Awaited<ReturnType<typeof getUpcomingLaunches>> = [];
  let error: string | null = null;

  try {
    launches = await getUpcomingLaunches(LAUNCH_COUNT);
  } catch {
    error = "Could not load launches from Spaceflight Now. Try again later.";
  }

  const nowMs = Date.now();
  const activeLaunches = launches.filter((launch) =>
    isActiveCountdownLaunch(launch.launchAtUtc, nowMs),
  );
  const otherLaunches = launches.filter(
    (launch) => !isActiveCountdownLaunch(launch.launchAtUtc, nowMs),
  );

  const [nextLaunch, ...remainingActive] = activeLaunches;
  const hasMoreLaunches =
    remainingActive.length > 0 || otherLaunches.length > 0;

  const renderLaunchList = (items: typeof launches, listClassName?: string) => (
    <ol className={listClassName ?? "list-none space-y-6"}>
      {items.map((launch, index) => (
        <LaunchCard
          key={`${launch.mission}-${launch.date}-${index}`}
          {...launch}
        />
      ))}
    </ol>
  );

  const siteFooter = (
    <footer className="mt-auto shrink-0 px-6 py-6 text-center text-xs text-white/45">
      <p>
        <span className="text-white/55">Launch Dash</span>
        {" · "}
        Next {LAUNCH_COUNT} launches from{" "}
        <a
          href={SPACEFLIGHT_NOW_LAUNCH_SCHEDULE_URL}
          className="text-white/60 underline underline-offset-2 hover:text-white/80"
          target="_blank"
          rel="noreferrer"
        >
          Spaceflight Now
        </a>
      </p>
    </footer>
  );

  return (
    <main className="flex min-h-dvh w-full max-w-3xl flex-col">
      <CountdownDocumentTitle
        launchAtUtc={nextLaunch?.launchAtUtc ?? null}
        mission={nextLaunch?.mission ?? null}
      />
      {error ? (
        <p className="flex flex-1 items-center justify-center px-6 text-red-400">
          {error}
        </p>
      ) : launches.length === 0 ? (
        <p className="flex flex-1 items-center justify-center px-6 text-white/60">
          No upcoming launches found.
        </p>
      ) : (
        <>
          {nextLaunch ? (
            <section
              className={[
                "flex w-full flex-col px-6",
                hasMoreLaunches
                  ? "min-h-dvh justify-center pb-16"
                  : "flex-1 justify-center",
              ].join(" ")}
            >
              <ol className="flex w-full list-none flex-col justify-center">
                <LaunchCard
                  key={`${nextLaunch.mission}-${nextLaunch.date}-hero`}
                  {...nextLaunch}
                />
              </ol>
            </section>
          ) : null}

          {!nextLaunch && otherLaunches.length > 0 ? (
            <div className="flex-1 px-6 pt-10">
              <section className="space-y-6">
                <h2 className="text-sm font-medium tracking-wide text-white/50 uppercase">
                  Launched &amp; TBD
                </h2>
                {renderLaunchList(otherLaunches)}
              </section>
            </div>
          ) : null}

          {hasMoreLaunches && nextLaunch ? (
            <div className="space-y-10 px-6 pb-4">
              {remainingActive.length > 0
                ? renderLaunchList(remainingActive, "list-none space-y-6")
                : null}
              {otherLaunches.length > 0 ? (
                <section className="space-y-6">
                  <h2 className="text-sm font-medium tracking-wide text-white/50 uppercase">
                    Launched &amp; TBD
                  </h2>
                  {renderLaunchList(otherLaunches)}
                </section>
              ) : null}
            </div>
          ) : null}
        </>
      )}

      {siteFooter}
    </main>
  );
}
