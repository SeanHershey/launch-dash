"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";

import type { SpaceflightNowLaunch } from "~/lib/spaceflightnow";

type LaunchCardProps = SpaceflightNowLaunch & {
  launchAtUtc: string | null;
};

type CountdownParts = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  past: boolean;
};

const expandTransition = {
  duration: 0.28,
  ease: [0.32, 0.72, 0, 1] as const,
};

function getCountdown(targetMs: number, nowMs: number): CountdownParts {
  const diff = targetMs - nowMs;
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, past: true };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { days, hours, minutes, seconds, past: false };
}

function pad(n: number) {
  return n.toString().padStart(2, "0");
}

export function LaunchCard({
  mission,
  date,
  launchtime,
  launchsite,
  description,
  launchAtUtc,
}: LaunchCardProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const targetMs = launchAtUtc ? Date.parse(launchAtUtc) : null;

  useEffect(() => {
    if (targetMs === null || Number.isNaN(targetMs)) {
      return;
    }

    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    return () => window.clearInterval(id);
  }, [targetMs]);

  const countdown =
    targetMs !== null && !Number.isNaN(targetMs)
      ? getCountdown(targetMs, nowMs)
      : null;

  const closeMore = () => {
    setMoreOpen(false);
  };

  const toggleMore = () => {
    setMoreOpen((open) => !open);
  };

  const mainContent = (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-medium">{mission}</h2>
        <span className="-translate-y-2 text-sm text-white/70">{date}</span>
      </div>

      <div
        className="mt-6 text-center font-mono tracking-tight tabular-nums"
        aria-live="polite"
      >
        {countdown === null ? (
          <p className="text-3xl font-semibold text-white/40 sm:text-4xl">
            TBD
          </p>
        ) : countdown.past ? (
          <p className="text-3xl font-semibold text-white/40 sm:text-4xl">
            PAST
          </p>
        ) : (
          <div className="flex flex-wrap items-end justify-center gap-x-3 gap-y-2 text-white">
            <CountdownUnit value={countdown.days} label="d" />
            <CountdownSeparator />
            <CountdownUnit value={countdown.hours} label="h" />
            <CountdownSeparator />
            <CountdownUnit value={countdown.minutes} label="m" />
            <CountdownSeparator />
            <CountdownUnit value={countdown.seconds} label="s" />
          </div>
        )}
      </div>
    </>
  );

  const moreRowButton = (
    <button
      type="button"
      className="flex w-full cursor-pointer items-center justify-between gap-2 text-left text-sm text-white/70 transition-colors hover:text-white"
      aria-expanded={moreOpen}
      onClick={toggleMore}
    >
      <span>More</span>
      <motion.span
        className="text-white/40"
        aria-hidden
        animate={{ rotate: moreOpen ? 180 : 0 }}
        transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
      >
        ▾
      </motion.span>
    </button>
  );

  return (
    <li className="overflow-hidden rounded-lg border border-white/10 bg-white/5 p-4">
      <div
        className={[
          "-mx-4 -mt-4 px-4 pt-4",
          moreOpen
            ? "border-b border-transparent pb-2 hover:border-white/10 hover:bg-white/10"
            : "pb-4",
        ].join(" ")}
      >
        <div
          role={moreOpen ? "button" : undefined}
          tabIndex={moreOpen ? 0 : undefined}
          className={moreOpen ? "cursor-pointer" : undefined}
          aria-label={moreOpen ? "Close details" : undefined}
          onClick={moreOpen ? closeMore : undefined}
          onKeyDown={(event) => {
            if (!moreOpen) {
              return;
            }
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              closeMore();
            }
          }}
        >
          {mainContent}
        </div>
      </div>

      <motion.div
        className="-mx-4 grid"
        initial={false}
        animate={{ gridTemplateRows: moreOpen ? "1fr" : "0fr" }}
        transition={expandTransition}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="space-y-3 px-4 pt-3 pb-1 text-sm text-white/80">
            <dl className="space-y-1">
              <div>
                <dt className="inline font-medium text-white/60">
                  Launch time:{" "}
                </dt>
                <dd className="inline">{launchtime}</dd>
              </div>
              <div>
                <dt className="inline font-medium text-white/60">Site: </dt>
                <dd className="inline">{launchsite}</dd>
              </div>
            </dl>
            {description ? (
              <p className="leading-relaxed text-white/70">{description}</p>
            ) : null}
          </div>
        </div>
      </motion.div>

      <div className="-mx-4 -mb-4 cursor-pointer rounded-b-lg border-t border-white/10 px-4 py-2 transition-colors duration-200 hover:bg-white/10">
        {moreRowButton}
      </div>
    </li>
  );
}

function CountdownUnit({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <span className="text-3xl leading-none font-normal sm:text-4xl">
        {label === "d" ? value : pad(value)}
      </span>
      <span className="text-xs tracking-wider text-white/40 uppercase">
        {label}
      </span>
    </div>
  );
}

function CountdownSeparator() {
  return (
    <div className="flex flex-col items-center">
      <span className="text-3xl leading-none text-white/30 sm:text-4xl">:</span>
      <span className="invisible text-xs tracking-wider uppercase" aria-hidden>
        s
      </span>
    </div>
  );
}
