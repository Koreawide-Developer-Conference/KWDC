/** @type {import("next").NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  trailingSlash: true,
  compiler: {
    removeConsole: process.env.NODE_ENV === "production",
  },
  images: {
    unoptimized: true,
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        hostname: "develop.kwdc.dev",
      },
      {
        hostname: "kwdc.dev",
      },
      {
        hostname: "localhost",
      },
    ],
  },
  webpack: (config) => {
    config.module.rules.push({
      test: /\.svg$/,
      use: ["@svgr/webpack"],
    });

    return config;
  },
  async headers() {
    // Unversioned artwork can change. Keep its lifetime short and revalidate code.
    if (process.env.NODE_ENV === "development") return [];
    return [
      {
        source: "/assets/2027/:file.:ext(webp|svg|woff2|png|jpg)",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400" }],
      },
      {
        source: "/assets/2027/:file.:ext(css|js)",
        headers: [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/2023",
        destination: "https://hello-kwdc.github.io/",
        permanent: true,
      },
      {
        source: "/2025/sponsor",
        destination: "https://forms.gle/gfbidUhcenWiLU1z6",
        permanent: true,
      },
      {
        source: "/2025/speaker",
        destination: "https://forms.gle/zt2T8dqxXw3q25Zf9",
        permanent: true,
      },
    ];
  },
  transpilePackages: ["three"],
};

module.exports = nextConfig;
