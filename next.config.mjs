/** @type {import('next').NextConfig} */
const nextConfig = {
  // Cache Components and partial prefetching stay off. Signed-in pages
  // read the session and Neon on each request, so prefetch="navigation"
  // would run that work for every link in view. The (dashboard) loading
  // boundary is what lets the default Link prefetch warm the shell.
  serverExternalPackages: ["postgres"],
  async headers() {
    const embedFrameAncestors =
      "https://andreasbusk.dk https://www.andreasbusk.dk http://localhost:3000";

    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'none'",
          },
        ],
      },
      {
        source: "/demo/embed/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: `frame-ancestors ${embedFrameAncestors}`,
          },
        ],
      },
      {
        source: "/dashboard/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: `frame-ancestors ${embedFrameAncestors}`,
          },
        ],
      },
      {
        source: "/sets/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: `frame-ancestors ${embedFrameAncestors}`,
          },
        ],
      },
      {
        source: "/study/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: `frame-ancestors ${embedFrameAncestors}`,
          },
        ],
      },
      {
        source: "/settings/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: `frame-ancestors ${embedFrameAncestors}`,
          },
        ],
      },
    ];
  },
};

export default nextConfig;
