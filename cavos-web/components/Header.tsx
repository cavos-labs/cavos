'use client'

import Link from 'next/link'
import { useState, useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { motion, useReducedMotion } from 'framer-motion'
import { NavMenu, type NavMenuProps } from '@/components/nav/NavMenu'
import { CavosMark } from '@/components/brand/CavosMark'
import { Sheet } from '@/components/ui/Sheet'
import { FADE, SPRING_DEFAULT } from '@/lib/motion'

const DOCS = 'https://docs.cavos.xyz'

const DEVELOPERS_MENU: NavMenuProps = {
    label: 'Developers',
    links: [
        { title: 'Documentation', description: 'Guides and the @cavos/kit API.', href: DOCS, icon: 'docs' },
        { title: 'API reference', description: 'Endpoints and chain configuration.', href: `${DOCS}/docs/api-reference`, icon: 'code' },
        { title: 'Blog', description: 'Guides and product updates.', href: '/blog', icon: 'updates' },
    ],
    cards: [
        { title: 'Playground', description: 'Sign a transaction on your own device.', href: 'https://demo.cavos.xyz', art: 'playground' },
        { title: 'Dashboard', description: 'Apps, API keys and usage.', href: '/dashboard', art: 'dashboard' },
    ],
}

const RESOURCES_MENU: NavMenuProps = {
    label: 'Resources',
    links: [
        { title: 'Embedded wallets', description: 'Custody models and how to choose.', href: '/embedded-wallet', icon: 'wallet' },
        { title: 'Compare providers', description: 'Cavos next to Privy, Turnkey and others.', href: '/compare', icon: 'compare' },
        { title: 'Custody', description: 'What it costs when your app can move user funds.', href: '/custody', icon: 'shield' },
    ],
    cards: [
        { title: 'About Cavos', description: 'The team, and why we build device-native accounts.', href: '/about', art: 'about' },
    ],
}

const MOBILE_LINKS = [
    { label: 'Pricing', href: '/pricing' },
    { label: 'Docs', href: DOCS },
    { label: 'Playground', href: 'https://demo.cavos.xyz' },
    { label: 'Embedded wallets', href: '/embedded-wallet' },
    { label: 'Compare providers', href: '/compare' },
    { label: 'Custody', href: '/custody' },
    { label: 'About', href: '/about' },
]

const MOBILE_ACCOUNT_LINKS = [
    { label: 'Dashboard', href: '/dashboard' },
    { label: 'Organizations', href: '/dashboard/organizations' },
    { label: 'Applications', href: '/dashboard/apps' },
]

const isExternal = (href: string) => /^https?:/.test(href)

export function Header() {
    const router = useRouter()
    const pathname = usePathname()
    const [isMenuOpen, setIsMenuOpen] = useState(false)
    const [isAuthenticated, setIsAuthenticated] = useState(false)
    const [scrolled, setScrolled] = useState(false)
    const [hidden, setHidden] = useState(false)
    const reduced = useReducedMotion()
    // Full-bleed sheet: measured on mount so the drag maths has a real width.
    const [menuWidth, setMenuWidth] = useState(400)
    // Focused pages (e.g. contact sales) keep only the mark and one account
    // action, so nothing competes with the task in front of the visitor.
    const minimal = pathname === '/contact-sales'
    // On the landing page the hero orb sits under the right side of the bar
    // until the visitor scrolls. Indigo would vanish on it, so the actions
    // turn solid white and ink there: no borders, no translucency.
    const onOrb = pathname === '/' && !scrolled

    useEffect(() => {
        const measure = () => setMenuWidth(window.innerWidth)
        measure()
        window.addEventListener('resize', measure)
        return () => window.removeEventListener('resize', measure)
    }, [])

    useEffect(() => {
        const checkAuth = async () => {
            const supabase = createClient()
            const { data: { user } } = await supabase.auth.getUser()
            setIsAuthenticated(!!user)
        }
        checkAuth()
    }, [])

    useEffect(() => {
        let lastY = window.scrollY
        const handleScroll = () => {
            const y = window.scrollY
            setScrolled(y > 8)
            // Hide on scroll down, reveal on scroll up; always shown near the
            // top or while the mobile menu is open.
            if (isMenuOpen || y < 120) setHidden(false)
            else if (y > lastY + 4) setHidden(true)
            else if (y < lastY - 4) setHidden(false)
            lastY = y
        }
        handleScroll()
        window.addEventListener('scroll', handleScroll, { passive: true })
        return () => window.removeEventListener('scroll', handleScroll)
    }, [isMenuOpen])

    const handleLogout = async () => {
        const supabase = createClient()
        await supabase.auth.signOut()
        setIsMenuOpen(false)
        setIsAuthenticated(false)
        router.push('/')
        router.refresh()
    }

    const closeMenu = () => setIsMenuOpen(false)

    return (
        <>
            {/* Hide/reveal is a spring, so reversing the scroll mid-hide
                catches the bar where it is instead of finishing the animation. */}
            <motion.header
                animate={{ y: hidden && !isMenuOpen ? '-100%' : '0%' }}
                transition={reduced ? FADE : SPRING_DEFAULT}
                // Focus inside the bar must never sit off-screen.
                onFocusCapture={() => setHidden(false)}
                className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color] duration-200 ${
                    scrolled ? 'border-b border-line bg-white/90 backdrop-blur-md' : 'border-b border-transparent bg-transparent'
                }`}
            >
                <div className="mx-auto flex h-16 max-w-[1280px] items-center gap-8 px-5 md:px-8">
                    <Link href="/" aria-label="Cavos home" className="-m-2 flex shrink-0 items-center p-2 text-ink transition-opacity hover:opacity-70">
                        <CavosMark className="h-7 w-auto" />
                    </Link>

                    {!minimal && (
                        <nav aria-label="Main" className="relative hidden items-center gap-0.5 md:flex">
                            <NavMenu {...DEVELOPERS_MENU} />
                            <NavMenu {...RESOURCES_MENU} />
                            <Link
                                href="/pricing"
                                className="rounded-md px-2.5 py-2 text-sm font-medium text-ink/65 transition-colors duration-150 hover:bg-ink/[0.04] hover:text-ink"
                            >
                                Pricing
                            </Link>
                        </nav>
                    )}

                    <div className="ml-auto flex items-center gap-1.5">
                        {isAuthenticated ? (
                            <Link
                                href="/dashboard"
                                className={`${minimal ? 'inline-flex' : 'hidden md:inline-flex'} items-center rounded-md px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 ${
                                    onOrb ? 'bg-ink hover:bg-ink/85' : 'bg-brand hover:bg-brand-hover'
                                }`}
                            >
                                Dashboard
                            </Link>
                        ) : (
                            <>
                                <Link
                                    href="/login"
                                    className={`${minimal ? 'inline-flex' : 'hidden md:inline-flex'} items-center rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150 ${onOrb ? 'bg-white text-ink hover:bg-white/90' : 'text-ink/65 hover:text-ink'}`}
                                >
                                    Sign in
                                </Link>
                                {!minimal && (
                                    <Link
                                        href="/contact-sales"
                                        className={`hidden items-center rounded-md px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 md:inline-flex ${
                                            onOrb ? 'bg-ink hover:bg-ink/85' : 'bg-brand hover:bg-brand-hover'
                                        }`}
                                    >
                                        Contact sales
                                    </Link>
                                )}
                            </>
                        )}

                        {!minimal && (
                            <button
                                onClick={() => setIsMenuOpen(!isMenuOpen)}
                                aria-expanded={isMenuOpen}
                                aria-label="Open menu"
                                className={`-mr-2 flex h-11 w-11 items-center justify-center transition-colors md:hidden ${onOrb ? 'text-white' : 'text-ink/75 hover:text-ink'}`}
                            >
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                                    <line x1="3" y1="8" x2="21" y2="8" /><line x1="3" y1="16" x2="21" y2="16" />
                                </svg>
                            </button>
                        )}
                    </div>
                </div>
            </motion.header>

            {/* Mobile menu: enters from the right, leaves to the right, and can
                be dragged or flicked away in that same direction. */}
            <Sheet
                open={isMenuOpen}
                onClose={closeMenu}
                side="right"
                size={menuWidth}
                label="Menu"
                scrimClassName="md:hidden"
                className="fixed inset-0 z-50 h-full w-full touch-pan-y bg-white md:hidden"
            >
                <div className="flex h-full flex-col">
                    <div className="flex h-16 items-center justify-between border-b border-line px-5">
                        <CavosMark className="h-7 w-auto text-ink" />
                        <button onClick={closeMenu} className="-mr-2 flex h-11 w-11 items-center justify-center text-ink/60 transition-colors hover:text-ink" aria-label="Close menu">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                            </svg>
                        </button>
                    </div>

                    <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-3 py-3">
                        {isAuthenticated && MOBILE_ACCOUNT_LINKS.map((item) => (
                            <Link key={item.href} href={item.href} onClick={closeMenu} className="block rounded-lg px-3 py-3 text-lg font-medium text-ink transition-colors hover:bg-surface">
                                {item.label}
                            </Link>
                        ))}
                        {MOBILE_LINKS.map((item) => isExternal(item.href) ? (
                            <a key={item.href} href={item.href} target="_blank" rel="noopener noreferrer" onClick={closeMenu} className="block rounded-lg px-3 py-3 text-lg font-medium text-ink/70 transition-colors hover:bg-surface hover:text-ink">
                                {item.label}
                            </a>
                        ) : (
                            <Link key={item.href} href={item.href} onClick={closeMenu} className="block rounded-lg px-3 py-3 text-lg font-medium text-ink/70 transition-colors hover:bg-surface hover:text-ink">
                                {item.label}
                            </Link>
                        ))}
                        {isAuthenticated && (
                            <button onClick={handleLogout} className="mt-1 w-full rounded-lg px-3 py-3 text-left text-lg font-medium text-danger transition-colors hover:bg-danger-soft">
                                Sign out
                            </button>
                        )}
                    </nav>

                    {!isAuthenticated && (
                        <div className="grid grid-cols-2 gap-2 border-t border-line p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                            <Link href="/login" onClick={closeMenu} className="flex h-12 items-center justify-center rounded-md border border-line-strong text-sm font-semibold text-ink">
                                Sign in
                            </Link>
                            <Link href="/contact-sales" onClick={closeMenu} className="flex h-12 items-center justify-center rounded-md bg-brand text-sm font-semibold text-white">
                                Contact sales
                            </Link>
                        </div>
                    )}
                </div>
            </Sheet>
        </>
    )
}
