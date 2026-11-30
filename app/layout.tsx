import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HomeFit — Your personal fitness coach",
  description: "Build healthy habits with guided workouts, smart timers and a motivating voice coach.",
  applicationName: "HomeFit",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#101a16",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
