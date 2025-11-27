import "./globals.css";
import type { Metadata } from "next";
import ServiceWorker from "@/components/ServiceWorker";

export const metadata: Metadata = {
  title: "Agentic Chat",
  description: "Local AI chat with Ollama/LM Studio",
  manifest: "/manifest.webmanifest",
  themeColor: "#0f172a"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ServiceWorker />
        {children}
      </body>
    </html>
  );
}
