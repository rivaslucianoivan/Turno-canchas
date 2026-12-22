import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Genera una carpeta con lo justo para ejecutar, ideal para Docker.
  output: 'standalone',
  poweredByHeader: false,
  headers: () =>
    Promise.resolve([
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // Nadie puede mostrar esta web dentro de otra para engañar al usuario.
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ]),
};

export default nextConfig;
