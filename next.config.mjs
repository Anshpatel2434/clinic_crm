/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // A production build writes to .next-build, never to .next, so running
  // `npm run build` can never corrupt a dev server that is already running.
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
