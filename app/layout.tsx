import "@/styles/globals.css";
import { Metadata, Viewport } from "next";
import { Link } from "@heroui/link";
import clsx from "clsx";

import { Providers } from "./providers";
import { Navbar } from "@/components/navbar";

import { siteConfig } from "@/config/site";
import { fontSans } from "@/config/fonts";

export const metadata: Metadata = {
  title: {
    default: siteConfig.name,
    template: `%s - ${siteConfig.name}`,
  },
  description: siteConfig.description,
  icons: {
    icon: "/favicon.ico",
  },
};

export const viewport: Viewport = {
  themeColor: "black",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html suppressHydrationWarning lang="en">
      <head />
      <body
        className={clsx(
          "min-h-screen text-foreground bg-background font-sans antialiased",
          fontSans.variable,
        )}
      >
        <Providers themeProps={{ attribute: "class", defaultTheme: "dark", forcedTheme: "dark", enableSystem: false }}>
          <div className="relative flex flex-col h-screen">
            <Navbar />
            <main className="container mx-auto max-w-7xl pt-16 px-6 flex-grow">
              {children}
            </main>
            <footer className="w-full flex items-center justify-center py-6 border-t border-divider">
              <div className="flex flex-col sm:flex-row items-center gap-4 text-center">
                <span className="text-default-600">© 2024 StaticHost. All rights reserved.</span>
                <div className="flex items-center gap-4">
                  <Link
                    className="text-default-600 hover:text-primary transition-colors"
                    href="/privacy"
                  >
                    Privacy
                  </Link>
                  <Link
                    className="text-default-600 hover:text-primary transition-colors"
                    href="/terms"
                  >
                    Terms
                  </Link>
                  <Link
                    className="text-default-600 hover:text-primary transition-colors"
                    href="/support"
                  >
                    Support
                  </Link>
                </div>
              </div>
            </footer>
          </div>
        </Providers>
      </body>
    </html>
  );
}
