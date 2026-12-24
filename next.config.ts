import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // The one-click demo reads the bundled weekly snapshot in data/seed/.
  // Include it in the serverless bundle so the demo works even without an API key.
  // v7: /api/og reads the wide Noto Serif KR subset (KS X 1001) at runtime.
  outputFileTracingIncludes: {
    '/**': ['./data/seed/**/*', './assets/fonts/**/*'],
  },
};

export default nextConfig;
