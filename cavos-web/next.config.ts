import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Exclude circuit files from output file tracing (they're read at runtime via fs)
  outputFileTracingExcludes: {
    '*': ['./circuits/**'],
  },
  serverExternalPackages: [
    'snarkjs',
    'poseidon-lite',
    'koffi',
    '@reclaimprotocol/attestor-core',
    // jwks-sync imports these through `new Function('specifier', 'return import(specifier)')`,
    // which the bundler cannot trace. Without them the serverless bundle omits the packages
    // and every register_key fails with "Cannot find package '@reclaimprotocol/tls'".
    '@reclaimprotocol/tls',
    '@reclaimprotocol/zk-symmetric-crypto',
    're2',
  ],
  async rewrites() {
    return [
      // Standard JWKS discovery path → Cavos Firebase public key endpoint
      { source: '/.well-known/jwks.json', destination: '/api/jwks/cavos-firebase' },
      // SEP-10 client_domain sign endpoint (canonical: /api/stellar/sep10/sign)
      { source: '/sign', destination: '/api/stellar/sep10/sign' },
      { source: '/vault', destination: '/vault/index.html' },
      { source: '/vault/confirm', destination: '/vault/confirm.html' },
      { source: '/vault/login', destination: '/vault/login.html' },
      { source: '/vault/login/callback', destination: '/vault/login.html' },
      { source: '/onramp', destination: '/onramp/index.html' },
    ];
  },
  async headers() {
    return [
      {
        source: "/vault/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
      {
        // Embedded by any app; the page itself checks the embedding origin.
        source: "/vault/:page(index.html)?",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "default-src 'none'; script-src 'self'; connect-src 'self' https:; base-uri 'none'; form-action 'none'; frame-ancestors *",
          },
        ],
      },
      {
        // Stripe's onramp widget in a window @cavos/kit opens. Stripe refuses to
        // run in a frame, so nothing may frame this page either.
        source: "/onramp/:page(index.html)?",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Content-Security-Policy",
            value: "default-src 'none'; script-src 'self' https://crypto-js.stripe.com https://js.stripe.com https://*.js.stripe.com; style-src 'self' 'unsafe-inline' https://api.fontshare.com; font-src https://cdn.fontshare.com; frame-src https://*.stripe.com https://*.link.com; connect-src https://*.stripe.com; img-src 'self' data: https://*.stripe.com; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
          },
        ],
      },
      {
        // Top-level only: this is where the user decides, so nothing may draw over it.
        source: "/vault/:page(confirm|confirm.html)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "default-src 'none'; script-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
          },
        ],
      },
      // Where a sign-in finishes. Top-level only, like the page above; it also
      // talks to this origin's API.
      ...["/vault/login", "/vault/login.html", "/vault/login/callback"].map((source) => ({
        source,
        headers: [
          { key: "Cache-Control", value: "no-store" },
          {
            key: "Content-Security-Policy",
            value: "default-src 'none'; script-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
          },
        ],
      })),
      {
        source: "/.well-known/stellar.toml",
        headers: [
          { key: "Content-Type", value: "text/plain; charset=utf-8" },
          { key: "Access-Control-Allow-Origin", value: "*" },
        ],
      },
      {
        // IndexNow key file and llms.txt must be served as text/plain.
        source: "/:file.txt",
        headers: [
          { key: "Content-Type", value: "text/plain; charset=utf-8" },
        ],
      },
      {
        source: "/api/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Access-Control-Allow-Credentials", value: "true" },
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Access-Control-Allow-Methods", value: "GET,DELETE,PATCH,POST,PUT,OPTIONS" },
          { key: "Access-Control-Allow-Headers", value: "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization" },
        ],
      },
      {
        // The vault's origin serves this API to its own pages. No answer may run
        // as a page there, where the users' keys are.
        source: "/api/:path*",
        has: [{ type: "host", value: "vault\\..*" }],
        headers: [{ key: "Content-Security-Policy", value: "default-src 'none'; frame-ancestors 'none'; sandbox" }],
      },
      {
        source: "/dashboard/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }],
      },
      {
        source: "/apps/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }],
      },
      {
        source:
          "/:utility(login|register|forgot-password|update-password|verification-error|verification-success|setup-passkey)",
        headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }],
      },
      {
        source: "/auth/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ]
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'iptkkciwewzpmzfhkpqf.supabase.co',
        port: '',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
};

export default nextConfig;
