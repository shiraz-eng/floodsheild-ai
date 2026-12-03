import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { SimulatedBanner } from "@/components/SimulatedBanner";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "FloodShield AI (simulated demo)", template: "%s · FloodShield AI (simulated)" },
  description: "Predict. Prevent. Protect. Rescue. Recover. Concept demo using simulated data; not a live emergency system.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="fs-app min-h-full flex flex-col">
        <SimulatedBanner />
        {children}
      </body>
    </html>
  );
}
