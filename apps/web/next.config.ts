import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Package shared ditulis dalam TypeScript murni, di-transpile oleh Next.
  transpilePackages: ['@sekolah/shared'],
  reactStrictMode: true,
};

export default nextConfig;
