export type SiteConfig = typeof siteConfig;

export const siteConfig = {
  name: "StaticHost",
  description: "Lightning-fast static hosting for modern web applications. Deploy HTML, PDFs, resumes, and more with zero configuration.",
  navItems: [
    {
      label: "Home",
      href: "/",
    },
    {
      label: "Features",
      href: "#features",
    },
    {
      label: "Pricing",
      href: "/pricing",
    },
    {
      label: "Docs",
      href: "/docs",
    },
    {
      label: "About",
      href: "/about",
    },
  ],
  navMenuItems: [
    {
      label: "Dashboard",
      href: "/dashboard",
    },
    {
      label: "Projects",
      href: "/projects",
    },
    {
      label: "Analytics",
      href: "/analytics",
    },
    {
      label: "Domains",
      href: "/domains",
    },
    {
      label: "Settings",
      href: "/settings",
    },
    {
      label: "Support",
      href: "/support",
    },
    {
      label: "Documentation",
      href: "/docs",
    },
    {
      label: "Logout",
      href: "/logout",
    },
  ],
  links: {
    github: "https://github.com/statichost/statichost",
    twitter: "https://twitter.com/statichost",
    docs: "/docs",
    discord: "https://discord.gg/statichost",
    sponsor: "https://github.com/sponsors/statichost",
  },
};
