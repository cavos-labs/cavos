import Link from 'next/link'
import { CavosMark } from '@/components/brand/CavosMark'
import { AssemblingMark } from '@/components/brand/AssemblingMark'

/**
 * Site footer.
 *
 * Navigation on white, then an indigo band built from the mark itself: the
 * whole mark sits at the right, on the content edge, and its horizontal gap
 * is carried across the band as a rule: the statement stands on it, the
 * legal line hangs under it.
 *
 * The band geometry is plain CSS (--band is the band's height, --edge the
 * content edge). The mark is 0.78 of the band tall and starts 0.11 down, so
 * its gap centre lands at exactly half the band, where the rule runs. Its
 * width is 0.6325 of the band (0.78 × 1012/1248); text beside it is sized
 * from that. Change one of these and the rule stops meeting the gap.
 */

type FooterLink = { label: string; href: string }

const COLUMNS: { title: string; links: FooterLink[] }[] = [
    {
        title: 'Product',
        links: [
            { label: 'Embedded wallet SDK', href: '/embedded-wallet' },
            { label: 'Starknet wallet', href: '/embedded-starknet-wallet' },
            { label: 'Solana wallet', href: '/embedded-solana-wallet' },
            { label: 'Stellar wallet', href: '/embedded-stellar-wallet' },
            { label: 'Pricing', href: '/pricing' },
        ],
    },
    {
        title: 'Developers',
        links: [
            { label: 'Documentation', href: 'https://docs.cavos.xyz' },
            { label: 'API reference', href: 'https://docs.cavos.xyz/docs/api-reference' },
            { label: 'Playground', href: 'https://demo.cavos.xyz' },
            { label: 'Dashboard', href: '/dashboard' },
            { label: 'Stats', href: '/stats' },
        ],
    },
    {
        title: 'Guides',
        links: [
            { label: 'Blog', href: '/blog' },
            { label: 'How to add an embedded wallet', href: '/blog/how-to-add-an-embedded-wallet' },
            { label: 'Embedded wallet for Next.js', href: '/blog/embedded-wallet-nextjs' },
            { label: 'Embedded vs smart wallet', href: '/blog/embedded-wallet-vs-smart-wallet' },
            { label: 'Best embedded wallet', href: '/blog/best-embedded-wallet' },
            { label: 'Wallet as a service', href: '/blog/wallet-as-a-service' },
        ],
    },
    {
        title: 'Company',
        links: [
            { label: 'About', href: '/about' },
            { label: 'Custody', href: '/custody' },
            { label: 'Contact sales', href: '/contact-sales' },
            { label: 'hello@cavos.xyz', href: 'mailto:hello@cavos.xyz' },
            { label: 'X / Twitter', href: 'https://twitter.com/cavosxyz' },
        ],
    },
    {
        title: 'Legal',
        links: [
            { label: 'Terms of Service', href: '/terms' },
            { label: 'Privacy Policy', href: '/privacy' },
            { label: 'Data Processing Agreement', href: '/dpa' },
            { label: 'End-User Terms', href: '/user-terms' },
            { label: 'End-User Privacy Policy', href: '/user-privacy' },
        ],
    },
]

const ALTERNATIVES: FooterLink[] = [
    { label: 'Privy', href: '/privy-alternatives' },
    { label: 'Turnkey', href: '/turnkey-alternatives' },
    { label: 'Dynamic', href: '/dynamic-alternatives' },
    { label: 'Magic', href: '/magic-alternatives' },
    { label: 'Para', href: '/para-alternatives' },
    { label: 'Web3Auth', href: '/web3auth-alternatives' },
    { label: 'Dfns', href: '/dfns-alternatives' },
]

const linkCls = 'text-ink/60 transition-colors duration-150 hover:text-brand'

function FooterAnchor({ href, className, children }: { href: string; className: string; children: React.ReactNode }) {
    if (/^https?:/.test(href)) {
        return <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>
    }
    if (href.startsWith('mailto:')) {
        return <a href={href} className={className}>{children}</a>
    }
    return <Link href={href} className={className}>{children}</Link>
}

export function Footer() {
    return (
        <footer className="border-t border-line bg-white text-ink">
            <div className="mx-auto max-w-[1280px] px-5 pt-16 md:px-8 md:pt-20">
                <div className="grid gap-12 lg:grid-cols-[minmax(0,3fr)_minmax(0,9fr)] lg:gap-16">
                    <div>
                        <Link href="/" aria-label="Cavos home" className="inline-flex text-ink transition-opacity hover:opacity-70">
                            <CavosMark className="h-8 w-auto" />
                        </Link>
                        <p className="mt-5 max-w-[30ch] text-[15px] leading-relaxed text-ink/65">
                            Verifiable, MPC-free embedded wallets for the next generation of applications.
                        </p>
                        <div className="mt-6 flex flex-wrap gap-2">
                            <Link href="/contact-sales" className="inline-flex items-center rounded-md bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-hover">
                                Contact sales
                            </Link>
                            <a href="https://docs.cavos.xyz" target="_blank" rel="noopener noreferrer" className="inline-flex items-center rounded-md border border-line-strong px-4 py-2.5 text-sm font-semibold text-ink transition-colors duration-150 hover:border-ink/40">
                                Read the docs
                            </a>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 xl:grid-cols-5">
                        {COLUMNS.map((col) => (
                            <div key={col.title}>
                                <h2 className="text-sm font-semibold text-ink">{col.title}</h2>
                                <ul className="mt-4 space-y-2.5 text-sm">
                                    {col.links.map((link) => (
                                        <li key={link.href}>
                                            <FooterAnchor href={link.href} className={linkCls}>{link.label}</FooterAnchor>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="mt-14 flex flex-col gap-x-6 gap-y-3 border-t border-line py-6 text-sm sm:flex-row sm:items-baseline">
                    <Link href="/compare" className="shrink-0 font-semibold text-ink transition-colors hover:text-brand">
                        Compare Cavos with
                    </Link>
                    <ul className="flex flex-wrap gap-x-5 gap-y-2">
                        {ALTERNATIVES.map((alt) => (
                            <li key={alt.href}>
                                <Link href={alt.href} className={linkCls}>
                                    <span className="sr-only">Cavos vs </span>{alt.label}<span className="sr-only"> alternatives</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>

            {/* On a phone the line and the copy stack above the mark; from md up
                the line stands on the rule and the legal copy hangs below it. */}
            <div className="relative overflow-hidden bg-brand text-white [--band:220px] [--edge:1.25rem] md:h-[var(--band)] md:[--band:clamp(300px,30vw,420px)] md:[--edge:max(2rem,calc((100%-1280px)/2+2rem))]">
                <div className="px-5 pt-10 md:contents">
                    <p className="max-w-[22ch] text-[clamp(1.375rem,2.6vw,2.25rem)] font-medium leading-[1.12] tracking-[-0.025em] text-balance md:absolute md:top-1/2 md:z-10 md:-translate-y-full md:pb-7 md:[left:var(--edge)] md:[width:min(22ch,max(0px,calc(100%-var(--band)*0.6325-var(--edge)*2-2rem)))]">
                        Device-native smart accounts on Starknet, Solana and Stellar.
                    </p>

                    <div className="mt-6 flex flex-col gap-x-6 gap-y-1.5 text-sm text-white/85 md:absolute md:top-[calc(50%+1.5rem)] md:z-10 md:mt-0 md:[left:var(--edge)] md:[width:max(0px,calc(100%-var(--band)*0.6325-var(--edge)*2-2rem))] lg:flex-row lg:flex-wrap lg:items-baseline">
                        <p>© {new Date().getFullYear()} Cavos Labs. All rights reserved.</p>
                        <a href="https://twitter.com/cavosxyz" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 underline-offset-4 hover:text-white hover:underline">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                            </svg>
                            @cavosxyz
                        </a>
                        <p>
                            Also by Cavos Labs:{' '}
                            <a href="https://studioframezz.com/en" target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:text-white hover:underline">Framezz</a>
                            {' and '}
                            <a href="https://galleries.studioframezz.com/" target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:text-white hover:underline">Framezz Galleries</a>
                        </p>
                    </div>
                </div>

                <div aria-hidden className="relative h-[var(--band)] md:absolute md:inset-0 md:h-auto">
                    <div className="absolute inset-x-0 top-1/2 h-px bg-white/35" />
                    <AssemblingMark className="absolute top-[calc(var(--band)*0.11)] h-[calc(var(--band)*0.78)] w-auto text-white [right:var(--edge)]" />
                </div>
            </div>
        </footer>
    )
}
