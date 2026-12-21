import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // The one-click demo reads the bundled weekly snapshot in data/seed/.
  // Include it in the serverless bundle so the demo works even without an API key.
  outputFileTracingIncludes: {
    '/**': ['./data/seed/**/*'],
  },
};

export default nextConfig;
