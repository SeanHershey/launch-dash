"use client";

import { useEffect } from "react";

import { formatCountdownTabTitle } from "~/lib/launch-time";

type CountdownDocumentTitleProps = {
  launchAtUtc: string | null;
  mission: string | null;
};

export function CountdownDocumentTitle({
  launchAtUtc,
  mission,
}: CountdownDocumentTitleProps) {
  useEffect(() => {
    const updateTitle = () => {
      document.title = formatCountdownTabTitle(
        launchAtUtc,
        Date.now(),
        mission,
      );
    };

    updateTitle();
    const id = window.setInterval(updateTitle, 1000);
    return () => window.clearInterval(id);
  }, [launchAtUtc, mission]);

  return null;
}
