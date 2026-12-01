/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // These packages must run as normal Node modules on the server (not bundled).
  serverExternalPackages: ["exceljs", "xlsx", "bcryptjs", "mongoose"],
};

export default nextConfig;
