import path from 'node:path';
import type { NextConfig } from 'next';

const apiOrigin = process.env.API_ORIGIN ?? 'http://127.0.0.1:4000';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  devIndicators: { position: 'bottom-right' },
  turbopack: { root: path.join(import.meta.dirname, '../..') },
  rewrites: () =>
    Promise.resolve([{ source: '/api/:path*', destination: `${apiOrigin}/api/:path*` }]),
};

export default nextConfig;
