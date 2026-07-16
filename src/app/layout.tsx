import "~/styles/globals.css";

import { type Metadata } from "next";

export const metadata: Metadata = {
  description: "Simple rocket launch countdowns",
  icons: [{ rel: "icon", url: "/favicon.ico" }],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-start bg-neutral-900 font-sans text-white">
        {children}
      </body>
    </html>
  );
}
