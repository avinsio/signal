import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/header";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Signal — Good ideas, without the noise", template: "%s | Signal" },
  description: "A curated collection of ideas from engineers, researchers, founders, and thinkers.",
  icons: { icon: "/signal.svg" },
};

const initializeTheme = 'try{document.documentElement.dataset.theme=localStorage.getItem("signal:theme")||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")}catch{}';

export default function Layout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="en" suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{__html: initializeTheme}} /></head>
    <body>
      <a className="skip-link" href="#main">Skip to content</a>
      <Header />
      <main className="wrap" id="main">{children}</main>
      <footer className="site-footer"><span>Signal</span><Link href="/about/">About & methodology</Link></footer>
    </body>
  </html>;
}
