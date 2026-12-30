/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@nearbite/shared'],
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'http', hostname: 'localhost' },
      { protocol: 'http', hostname: '127.0.0.1' },
    ],
  },
  async rewrites() {
    const proxyTarget = process.env.API_PROXY_TARGET;
    if (!proxyTarget) return [];
    const cleanTarget = proxyTarget.replace(/\/$/, '');
    return [
      {
        source: '/api/v1/:path*',
        destination: `${cleanTarget}/api/v1/:path*`,
      },
      {
        source: '/uploads/:path*',
        destination: `${cleanTarget}/uploads/:path*`,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'geolocation=(self), camera=(), microphone=()' },
        ],
      },
    ];
  },
};

export default nextConfig;
