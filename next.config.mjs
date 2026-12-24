/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Next 15.2+ "streams" metadata into <body> for normal user agents on
  // dynamic routes. Force blocking metadata for EVERY agent so <title> and
  // <meta> always land in <head> (SEO tools, link previews, unlisted bots).
  // Metadata here resolves from the local SQLite DB (~1ms), so the TTFB cost
  // of blocking is negligible for this site.
  htmlLimitedBots: /.*/,
  images: {
    remotePatterns: [],
    formats: ['image/avif', 'image/webp'],
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  experimental: {
    optimizePackageImports: ['framer-motion', 'gsap'],
  },
};

export default nextConfig;
