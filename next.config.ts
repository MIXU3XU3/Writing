import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // 1. Konfigurasi untuk Turbopack (saat 'npm run dev')
  turbopack: {
    resolveAlias: {
      canvas: './empty-module.js',
    },
  },
  // 2. Konfigurasi untuk Webpack (saat build produksi)
  webpack: (config: { resolve: { alias: Record<string, string | boolean> } }) => {
    config.resolve.alias.canvas = false;
    config.resolve.alias.encoding = false;
    return config;
  },
};

export default nextConfig;
