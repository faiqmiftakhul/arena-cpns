import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Semua halaman bergantung pada sesi pengguna, jadi Cache Components tidak dipakai.
  output: "standalone",
  poweredByHeader: false,
  // Folder content/ (bank soal dan gambar) dibaca saat runtime.
  outputFileTracingIncludes: {
    "/**": ["./content/**/*", "./drizzle/**/*"],
  },
  serverExternalPackages: ["pg"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
