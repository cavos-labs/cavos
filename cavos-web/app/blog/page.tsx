import Link from 'next/link';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { getAllPosts, formatDate } from '@/lib/blog';
import { Metadata } from 'next';
import { breadcrumbListJsonLd, marketingPageMetadata } from '@/lib/marketing-seo';
import {
  EMBEDDED_WALLET_INTEGRATION_PATH,
  EMBEDDED_WALLET_INTEGRATION_TITLE,
  EMBEDDED_WALLET_PROVIDERS_PATH,
  EMBEDDED_WALLET_PROVIDERS_TITLE,
  EMBEDDED_WALLET_VS_EXTENSION_PATH,
  EMBEDDED_WALLET_VS_EXTENSION_TITLE,
  EMBEDDED_WALLET_API_PATH,
  WHAT_IS_AN_EMBEDDED_WALLET_PATH,
  WHAT_IS_AN_EMBEDDED_WALLET_TITLE,
  EMBEDDED_WALLET_API_TITLE,
  NON_CUSTODIAL_EMBEDDED_WALLET_PATH,
  NON_CUSTODIAL_EMBEDDED_WALLET_TITLE,
  PRIVY_VS_TURNKEY_PATH,
  PRIVY_VS_TURNKEY_TITLE,
  PRIVY_VS_DYNAMIC_PATH,
  PRIVY_VS_DYNAMIC_TITLE,
  STELLAR_EMBEDDED_WALLET_TUTORIAL_PATH,
  STELLAR_EMBEDDED_WALLET_TUTORIAL_TITLE,
  GASLESS_STARKNET_TRANSACTIONS_PATH,
  GASLESS_STARKNET_TRANSACTIONS_TITLE,
  WALLET_AS_A_SERVICE_PATH,
  WALLET_AS_A_SERVICE_TITLE,
  EMBEDDED_WALLET_COST_PATH,
  EMBEDDED_WALLET_COST_TITLE,
  EMBEDDED_WALLET_REACT_SDK_PATH,
  EMBEDDED_WALLET_REACT_SDK_TITLE,
  ALCHEMY_VS_PRIVY_PATH,
  ALCHEMY_VS_PRIVY_TITLE,
  EMBEDDED_WALLET_PAYMENTS_PATH,
  EMBEDDED_WALLET_PAYMENTS_TITLE,
  EMBEDDED_WALLET_VS_SMART_WALLET_PATH,
  EMBEDDED_WALLET_VS_SMART_WALLET_TITLE,
  EMBEDDED_WALLET_NEXTJS_PATH,
  EMBEDDED_WALLET_NEXTJS_TITLE,
  BEST_EMBEDDED_WALLET_PATH,
  BEST_EMBEDDED_WALLET_TITLE,
} from '@/lib/embedded-wallet-guide';

export const metadata: Metadata = marketingPageMetadata({
  title: 'Embedded Wallet Guides & Product Updates',
  description:
    'How to add an embedded wallet to a React app, plus Cavos product updates for the self-custodial SDK on Starknet, Solana, and Stellar.',
  path: '/blog',
});

const GUIDES = [
  {
    href: '/embedded-wallet',
    title: 'Embedded wallet',
    body: 'Custody models, key management, and how to choose an SDK.',
  },
  {
    href: WHAT_IS_AN_EMBEDDED_WALLET_PATH,
    title: WHAT_IS_AN_EMBEDDED_WALLET_TITLE,
    body: 'A plain definition: how an embedded wallet works, who holds the key, and when to use one.',
  },
  {
    href: WALLET_AS_A_SERVICE_PATH,
    title: WALLET_AS_A_SERVICE_TITLE,
    body: 'Wallet as a service in 2026: definition, Privy, Dynamic, Turnkey, Dfns, Para vs Cavos, pricing units, and build versus buy.',
  },
  {
    href: EMBEDDED_WALLET_API_PATH,
    title: EMBEDDED_WALLET_API_TITLE,
    body: 'Auth, wallet create, key handling, signing, gas, and recovery, and how Cavos exposes that surface.',
  },
  {
    href: NON_CUSTODIAL_EMBEDDED_WALLET_PATH,
    title: NON_CUSTODIAL_EMBEDDED_WALLET_TITLE,
    body: 'Custodial vs MPC vs hardware-isolated passkeys: who can sign, and how to verify a vendor’s claim.',
  },
  {
    href: EMBEDDED_WALLET_INTEGRATION_PATH,
    title: EMBEDDED_WALLET_INTEGRATION_TITLE,
    body: 'Install @cavos/kit, wrap CavosProvider, sign in, and send a sponsored transaction.',
  },
  {
    href: EMBEDDED_WALLET_NEXTJS_PATH,
    title: EMBEDDED_WALLET_NEXTJS_TITLE,
    body: 'App Router client boundary, env vars, callback URLs, vault origins, first sponsored execute.',
  },
  {
    href: EMBEDDED_WALLET_VS_SMART_WALLET_PATH,
    title: EMBEDDED_WALLET_VS_SMART_WALLET_TITLE,
    body: 'In-app UX versus a contract account. They can be the same wallet.',
  },
  {
    href: BEST_EMBEDDED_WALLET_PATH,
    title: BEST_EMBEDDED_WALLET_TITLE,
    body: 'Chain first, then custody, then connect versus provision. Not a single winner.',
  },
  {
    href: EMBEDDED_WALLET_REACT_SDK_PATH,
    title: EMBEDDED_WALLET_REACT_SDK_TITLE,
    body: 'Best practices for embedding a wallet SDK in a React or Next.js app with Cavos.',
  },
  {
    href: EMBEDDED_WALLET_VS_EXTENSION_PATH,
    title: EMBEDDED_WALLET_VS_EXTENSION_TITLE,
    body: 'When users should sign in an embedded wallet versus a MetaMask-style browser extension.',
  },
  {
    href: EMBEDDED_WALLET_PROVIDERS_PATH,
    title: EMBEDDED_WALLET_PROVIDERS_TITLE,
    body: 'Pricing, chains, and key models for Cavos, Privy, Dynamic, Turnkey, Magic, and Web3Auth.',
  },
  {
    href: EMBEDDED_WALLET_COST_PATH,
    title: EMBEDDED_WALLET_COST_TITLE,
    body: 'How much embedded wallets cost in 2026: per-MAU, per-wallet, and per-signature list prices at 10k to 1M users.',
  },
  {
    href: PRIVY_VS_TURNKEY_PATH,
    title: PRIVY_VS_TURNKEY_TITLE,
    body: 'Finished auth SDK versus enclave signing infrastructure, with Dfns.',
  },
  {
    href: PRIVY_VS_DYNAMIC_PATH,
    title: PRIVY_VS_DYNAMIC_TITLE,
    body: 'Provision versus connect: TEE user wallets versus TSS-MPC, plus a short Turnkey note.',
  },
  {
    href: ALCHEMY_VS_PRIVY_PATH,
    title: ALCHEMY_VS_PRIVY_TITLE,
    body: 'Wallet APIs versus a signer. Account Kit is deprecated; Alchemy recommends Privy.',
  },
  {
    href: STELLAR_EMBEDDED_WALLET_TUTORIAL_PATH,
    title: STELLAR_EMBEDDED_WALLET_TUTORIAL_TITLE,
    body: 'Install @cavos/kit, sign in with Google, Apple, or email, and send a sponsored Stellar payment.',
  },
  {
    href: GASLESS_STARKNET_TRANSACTIONS_PATH,
    title: GASLESS_STARKNET_TRANSACTIONS_TITLE,
    body: 'Install @cavos/kit, sign in with Google, Apple, or email, and send a paymaster-sponsored Starknet transaction.',
  },
  {
    href: EMBEDDED_WALLET_PAYMENTS_PATH,
    title: EMBEDDED_WALLET_PAYMENTS_TITLE,
    body: 'Accept USDC with an embedded wallet on Stellar, Solana, or Starknet, with Gas Sponsorship in Any Token.',
  },
  {
    href: '/compare',
    title: 'Compare embedded wallet providers',
    body: 'Cavos vs hosted wallets and extensions across custody, chains, and recovery.',
  },
  {
    href: '/custody',
    title: 'When an embedded wallet makes you a custodian',
    body: 'The control test under MiCA, FinCEN, California, and related regimes.',
  },
  {
    href: '/privy-alternatives',
    title: 'Privy wallet alternatives',
    body: 'When teams look past Privy the embedded crypto wallet, and which architecture actually fits.',
  },
  {
    href: '/turnkey-alternatives',
    title: 'Turnkey wallet alternatives',
    body: 'Finished embedded-wallet SDKs versus Turnkey’s enclave signing infrastructure.',
  },
  {
    href: '/dynamic-alternatives',
    title: 'Dynamic wallet alternatives',
    body: 'Provision-only wallets versus Dynamic’s multi-wallet connection layer.',
  },
  {
    href: '/magic-alternatives',
    title: 'Magic wallet alternatives',
    body: 'Device-native keys versus Magic’s email-first delegated HSM wallets.',
  },
  {
    href: '/para-alternatives',
    title: 'Para wallet alternatives',
    body: 'Device-native keys versus Para’s 2-of-2 MPC wallet at getpara.com.',
  },
  {
    href: '/web3auth-alternatives',
    title: 'Web3Auth wallet alternatives',
    body: 'Device-native keys versus Web3Auth / MetaMask Embedded Wallets MPC shares.',
  },
  {
    href: '/dfns-alternatives',
    title: 'Dfns wallet alternatives',
    body: 'Finished embedded-wallet SDKs versus Dfns MPC/TSS wallet infrastructure.',
  },
  {
    href: '/embedded-starknet-wallet',
    title: 'Embedded Starknet wallet',
    body: 'Audited OpenZeppelin AccountUpgradeable v3.0.0 with a native stark key.',
  },
  {
    href: '/embedded-solana-wallet',
    title: 'Embedded Solana wallet',
    body: 'Native Ed25519 system account with a relayer as fee payer.',
  },
  {
    href: '/embedded-stellar-wallet',
    title: 'Embedded Stellar wallet',
    body: 'Classic G… account, one Ed25519 key from the MasterDEK, sponsored reserves and fees.',
  },
] as const;

export default function BlogIndexPage() {
  const posts = getAllPosts();
  const changelogPosts = posts.filter((post) => post.category !== 'Guide');
  const breadcrumbs = {
    '@context': 'https://schema.org',
    ...breadcrumbListJsonLd([
      { name: 'Home', path: '/' },
      { name: 'Blog', path: '/blog' },
    ]),
  };

  return (
    <div className="min-h-screen font-sans bg-white">
      <script
        id="blog-breadcrumbs-json-ld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />
      <Header />

      <section className="relative bg-brand pt-[4.5rem] overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 80% 60% at 50% 100%, rgba(234,229,220,0.07) 0%, transparent 70%)',
          }}
        />
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.04]"
          style={{
            backgroundImage:
              'radial-gradient(circle, #EAE5DC 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />

        <div className="relative max-w-[1400px] mx-auto px-6 md:px-12 py-20 md:py-28">
          <div className="flex flex-col gap-6 max-w-3xl">
            <h1
              className="text-[clamp(3rem,8vw,5.5rem)] font-sans font-bold text-white leading-[0.9] tracking-tighter"
            >
              Changelog
            </h1>
            <p className="text-white/55 text-sm sm:text-base leading-relaxed max-w-xl">
              Product updates for the Cavos embedded wallet SDK, plus guides for
              adding a self-custodial wallet to your app on Starknet, Solana, and
              Stellar.
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-[1400px] mx-auto px-6 md:px-12 pt-16 md:pt-20">
        <h2 className="text-2xl font-semibold text-[#0A0908] tracking-tight">
          Guides
        </h2>
        <p className="mt-3 max-w-2xl text-sm text-black/45 leading-relaxed">
          Start with what an embedded wallet is, then the React integration, then
          a provider comparison if you already have a shortlist.
        </p>
        <ul className="mt-8 divide-y divide-black/[0.06] border-y border-black/[0.06]">
          {GUIDES.map((guide) => (
            <li key={guide.href}>
              <Link
                href={guide.href}
                className="group flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-8 py-7 hover:bg-[#F7F5F2] -mx-4 px-4 rounded-xl transition-colors duration-150"
              >
                <div className="flex-1 min-w-0">
                  <h3 className="text-base md:text-lg font-semibold text-[#0A0908] leading-snug mb-1.5 group-hover:underline underline-offset-2">
                    {guide.title}
                  </h3>
                  <p className="text-sm text-black/45 leading-relaxed">
                    {guide.body}
                  </p>
                </div>
                <span className="shrink-0 hidden sm:flex items-center text-black/20 group-hover:text-black/60 transition-colors mt-1 text-lg">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="max-w-[1400px] mx-auto px-6 md:px-12 py-16 md:py-20">
        <h2 className="text-2xl font-semibold text-[#0A0908] tracking-tight">
          Product updates
        </h2>
        <p className="mt-3 max-w-2xl text-sm text-black/45 leading-relaxed">
          Release notes and security write-ups for @cavos/kit, including{' '}
          <Link href="/blog/cavos-kit-0-5-0">our open-source enclave and Kit 0.5.0</Link>
          {', '}<Link href="/blog/cavos-kit-0-5-2">Sign in with Telegram (Kit 0.5.2)</Link>
          {', '}<Link href="/blog/cavos-kit-0-6-1">Cavos cannot decrypt recovery backups (Kit 0.6.1)</Link>
          {' '}and <Link href="/blog/claude-mythos-security-review">what Claude Mythos 5.2 found in Cavos (Kit 0.7.0)</Link>.
        </p>
        {changelogPosts.length === 0 ? (
          <p className="mt-8 text-black/40 text-sm">No posts yet.</p>
        ) : (
          <ul className="mt-8 divide-y divide-black/[0.06]">
            {changelogPosts.map((post) => (
              <li key={post.slug}>
                <Link
                  href={`/blog/${post.slug}`}
                  className="group flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-8 py-7 hover:bg-[#F7F5F2] -mx-4 px-4 rounded-xl transition-colors duration-150"
                >
                  <span className="shrink-0 text-[11px] uppercase tracking-[0.2em] text-black/35 sm:w-28 sm:pt-[3px]">
                    {formatDate(post.date)}
                  </span>

                  <div className="flex-1 min-w-0">
                    <h3 className="text-base md:text-lg font-semibold text-[#0A0908] leading-snug mb-1.5 group-hover:underline underline-offset-2">
                      {post.title}
                    </h3>
                    <p className="text-sm text-black/45 leading-relaxed line-clamp-2">
                      {post.excerpt}
                    </p>
                  </div>

                  <span className="shrink-0 hidden sm:flex items-center text-black/20 group-hover:text-black/60 transition-colors mt-1 text-lg">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Footer />
    </div>
  );
}
