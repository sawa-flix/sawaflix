import path from 'path';
import { fileURLToPath } from 'url';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n.ts');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  compiler: {
    styledComponents: true,
  },
  serverExternalPackages: [],
  experimental: {
    serverActions: {
      bodySizeLimit: '12mb',
    },
    // Rewrites these barrel-export libraries to per-module imports at build
    // time, so a single icon/animation import doesn't pull the whole
    // package into every client bundle that touches it.
    optimizePackageImports: ['lucide-react', 'framer-motion'],
  },
  webpack: (config, { webpack, isServer }) => {
    // Prisma 7.x generates ESM imports with .js extensions but files are .ts
    config.resolve.extensionAlias = {
      ...config.resolve.extensionAlias,
      '.js': ['.js', '.ts'],
    };

    // Fix: sanity v5 imports `useEffectEvent` from 'react' as an ESM named
    // export. React 19 stable ships the export in its CJS build but the
    // package.json `exports` map doesn't enumerate named exports, so webpack's
    // static analyser reports it as "not exported".
    //
    // NormalModuleReplacementPlugin intercepts the import BEFORE webpack loads
    // and analyses the target module, redirecting sanity's react imports to our
    // CJS shim which explicitly re-exports all named APIs including useEffectEvent.
    // Only sanity/next-sanity/@ sanity imports are redirected — all other app
    // code keeps importing the real React.
    config.plugins.push(
      new webpack.NormalModuleReplacementPlugin(
        /^react$/,
        (resource) => {
          const ctx = resource.context || '';
          // Must use path.sep, not a hard-coded '/' — on Windows resource.context
          // is backslash-separated, so the forward-slash check here silently
          // never matched, the shim redirect never fired, and Sanity's real
          // (unpatched) React import went through, breaking the entire
          // production build with "'useEffectEvent' is not exported from 'react'".
          const isSanity =
            ctx.includes(`${path.sep}node_modules${path.sep}sanity`) ||
            ctx.includes(`${path.sep}node_modules${path.sep}next-sanity`) ||
            ctx.includes(`${path.sep}node_modules${path.sep}@sanity`);
          if (isSanity) {
            resource.request = path.resolve(__dirname, './lib/react-with-shim.cjs');
          }
        }
      )
    );

    return config;
  },

  transpilePackages: ["styled-components", "sanity", "next-sanity", "@sanity/ui", "@sanity/icons", "@sanity/image-url", "@portabletext/react"],
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.supabase.co',
      },
      {
        protocol: 'https',
        hostname: '**.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: '**.ibb.co',
      },
      {
        protocol: 'https',
        hostname: '**.sanity.io',
      },
      {
        protocol: 'https',
        hostname: '**.ytimg.com',
      },
      {
        protocol: 'https',
        hostname: 'img.youtube.com',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
      {
        // sawaflix-admin-backend's stream-proxy endpoint, which serves posters/video
        // (e.g. /api/admin/upload/stream/<id>/poster.jpg). Production domain; localhost
        // is added separately below, only in development.
        protocol: 'https',
        hostname: 'adminapi.sawaflix.com',
      },
      ...(process.env.NODE_ENV !== 'production'
        ? [{ protocol: 'http', hostname: 'localhost', port: '3001' }]
        : []),
      {
        protocol: 'https',
        hostname: 'api.dicebear.com',
      },
    ],
    dangerouslyAllowSVG: true,
    qualities: [75, 80, 85, 90, 100],
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 2678400,
  },
  poweredByHeader: false,
  async redirects() {
    return [
      {
        source: '/watch',
        destination: '/',
        permanent: false,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY', // Prevent clickjacking
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains; preload',
          },
          {
            // CRITICAL FIX: Allows Google Identity Services popup to communicate with this window
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin-allow-popups', 
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(self), browsing-topics=()',
          }
        ],
      },
      {
        source: '/_next/static/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, must-revalidate',
          },
        ],
      },
    ];
  },
};

import withSerwistInit from "@serwist/next";

const withSerwist = withSerwistInit({
  swSrc: "app/sw.ts",
  swDest: "public/sw.js",
  disable: true, // Disabled to debug segfault
});

export default withNextIntl(withSerwist(nextConfig));
