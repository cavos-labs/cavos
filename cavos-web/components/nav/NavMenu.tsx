'use client'

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { NavArt, type Art } from '@/components/nav/NavArt'

/**
 * Header dropdown: a compact popover under the nav, not a full-width panel.
 *
 * A short list of links with line icons on the left, one or two illustrated
 * cards on the right. The panel is positioned against the nearest positioned
 * ancestor (the header's <nav>), so every menu opens from the same left edge
 * instead of drifting right with its trigger.
 *
 * Opens on hover with a short close delay (so the pointer can travel from the
 * trigger into the panel), on click, and from the keyboard. Escape closes it
 * and returns focus to the trigger; tabbing out of it closes it.
 */

export type NavIcon = 'docs' | 'code' | 'updates' | 'wallet' | 'compare' | 'shield'

export interface NavLink {
    title: string
    description: string
    href: string
    icon: NavIcon
}

export interface NavCard {
    title: string
    description: string
    href: string
    art: Art
}

export interface NavMenuProps {
    label: string
    links: NavLink[]
    cards: NavCard[]
}

/**
 * Menu glyphs, drawn for these entries rather than taken from a stock set.
 * One language across all six: a 1.5px ink line on a 24px grid, and a single
 * indigo detail that marks what the entry is about (the highlighted line in
 * the docs, the endpoint between the braces, the wallet inside the app).
 */
const A = 'var(--color-brand)'

const ICONS: Record<NavIcon, React.ReactNode> = {
    docs: <>
        <path d="M6 3.75h8.25L18.75 8.25V20.25H6z" />
        <path d="M14.25 3.75V8.25h4.5" />
        <path d="M9 12h6.75M9 15h4.5M9 18h5.25" />
        <path d="M9 12h6.75" stroke={A} />
    </>,
    code: <>
        <path d="M8.25 4.5c-1.66 0-2.25.75-2.25 2.25v2.5c0 1.25-.75 2-2.25 2.75 1.5.75 2.25 1.5 2.25 2.75v2.5c0 1.5.6 2.25 2.25 2.25" />
        <path d="M15.75 4.5c1.66 0 2.25.75 2.25 2.25v2.5c0 1.25.75 2 2.25 2.75-1.5.75-2.25 1.5-2.25 2.75v2.5c0 1.5-.6 2.25-2.25 2.25" />
        <circle cx="12" cy="12" r="1.6" fill={A} stroke="none" />
    </>,
    updates: <>
        <rect x="6.75" y="3.75" width="13.5" height="10.5" rx="1.5" />
        <path d="M3.75 8.25v10.5a1.5 1.5 0 0 0 1.5 1.5h10.5" />
        <path d="M9.75 7.5h7.5" stroke={A} />
        <path d="M9.75 10.5h4.5" />
    </>,
    wallet: <>
        <rect x="6.75" y="2.75" width="10.5" height="18.5" rx="2.25" />
        <path d="M10.5 5.5h3" />
        <rect x="9" y="11.25" width="6" height="4.5" rx="1" stroke={A} />
        <path d="M9 13.25h6" stroke={A} />
    </>,
    compare: <>
        <rect x="3.75" y="4.5" width="7" height="15" rx="1.5" />
        <rect x="13.25" y="4.5" width="7" height="15" rx="1.5" />
        <path d="m5.75 12 1.6 1.6 1.9-3.2" stroke={A} />
        <path d="M15.5 12h2.5" />
    </>,
    shield: <>
        <circle cx="8.25" cy="15.75" r="4.5" />
        <path d="m11.5 12.5 8.25-8.25M16.5 7.5l2.25 2.25M14.25 9.75l1.5 1.5" />
        <circle cx="8.25" cy="15.75" r="1.1" fill={A} stroke="none" />
    </>,
}

const EASE = [0.23, 1, 0.32, 1] as const
const isExternal = (href: string) => /^https?:/.test(href)

function Anchor({ href, className, onClick, children }: { href: string; className: string; onClick: () => void; children: React.ReactNode }) {
    if (isExternal(href)) {
        return <a href={href} target="_blank" rel="noopener noreferrer" className={className} onClick={onClick}>{children}</a>
    }
    return <Link href={href} className={className} onClick={onClick}>{children}</Link>
}

export function NavMenu({ label, links, cards }: NavMenuProps) {
    const [open, setOpen] = useState(false)
    const reduce = useReducedMotion()
    const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
    const triggerRef = useRef<HTMLButtonElement>(null)
    const rootRef = useRef<HTMLDivElement>(null)
    const panelId = useId()

    const cancelClose = useCallback(() => {
        if (closeTimer.current) clearTimeout(closeTimer.current)
        closeTimer.current = null
    }, [])
    const show = useCallback(() => { cancelClose(); setOpen(true) }, [cancelClose])
    const scheduleClose = useCallback(() => {
        cancelClose()
        closeTimer.current = setTimeout(() => setOpen(false), 140)
    }, [cancelClose])
    const close = useCallback(() => { cancelClose(); setOpen(false) }, [cancelClose])

    useEffect(() => cancelClose, [cancelClose])

    // A click anywhere else closes it (touch and click users never "leave").
    useEffect(() => {
        if (!open) return
        const onDown = (e: PointerEvent) => {
            if (!rootRef.current?.contains(e.target as Node)) close()
        }
        // Scrolling hides the header, so the panel would be left floating.
        const onScroll = () => close()
        document.addEventListener('pointerdown', onDown)
        window.addEventListener('scroll', onScroll, { passive: true })
        return () => {
            document.removeEventListener('pointerdown', onDown)
            window.removeEventListener('scroll', onScroll)
        }
    }, [open, close])

    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Escape' && open) {
            e.stopPropagation()
            close()
            triggerRef.current?.focus()
        }
    }

    const onBlur = (e: React.FocusEvent) => {
        if (!rootRef.current?.contains(e.relatedTarget as Node | null)) close()
    }

    return (
        <div
            ref={rootRef}
            onPointerEnter={(e) => { if (e.pointerType === 'mouse') show() }}
            onPointerLeave={(e) => { if (e.pointerType === 'mouse') scheduleClose() }}
            onKeyDown={onKeyDown}
            onBlur={onBlur}
        >
            <button
                ref={triggerRef}
                type="button"
                onClick={() => (open ? close() : show())}
                aria-expanded={open}
                aria-controls={panelId}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-2 text-sm font-medium transition-colors duration-150 ${
                    open ? 'bg-ink/[0.05] text-ink' : 'text-ink/65 hover:bg-ink/[0.04] hover:text-ink'
                }`}
            >
                {label}
                <svg
                    width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                    strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden
                    className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
                >
                    <polyline points="6 9 12 15 18 9" />
                </svg>
            </button>

            <AnimatePresence>
                {open && (
                    // pt-2 is the hover bridge between the bar and the panel.
                    <div className="absolute left-0 top-full z-40 pt-2" id={panelId}>
                        <motion.div
                            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.985 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.985 }}
                            transition={{ duration: reduce ? 0.12 : 0.18, ease: EASE }}
                            style={{ transformOrigin: '12% 0' }}
                            className="grid w-[min(920px,calc(100vw-9rem))] grid-cols-[minmax(0,19rem)_minmax(0,1fr)] gap-4 rounded-2xl border border-line bg-white p-4 shadow-[0_16px_40px_-16px_rgba(10,10,15,0.22),0_1px_3px_rgba(10,10,15,0.06)]"
                        >
                            <ul className="flex flex-col">
                                {links.map((item) => (
                                    <li key={item.title}>
                                        <Anchor href={item.href} onClick={close} className="group flex gap-4 rounded-lg p-3.5 transition-colors duration-150 hover:bg-surface">
                                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="mt-0.5 shrink-0 text-ink/70 transition-colors duration-150 group-hover:text-ink">
                                                {ICONS[item.icon]}
                                            </svg>
                                            <span className="min-w-0">
                                                <span className="block text-base font-semibold text-ink">{item.title}</span>
                                                <span className="mt-1 block text-sm leading-snug text-ink/55">{item.description}</span>
                                            </span>
                                        </Anchor>
                                    </li>
                                ))}
                            </ul>

                            <div className={`grid gap-3 ${cards.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                                {cards.map((card) => (
                                    <Anchor key={card.title} href={card.href} onClick={close} className="group block rounded-xl p-2 pb-3 transition-colors duration-150 hover:bg-surface">
                                        <span className={`block overflow-hidden rounded-md ${cards.length > 1 ? 'aspect-[16/11]' : 'aspect-[16/7]'}`}>
                                            <span className="block h-full w-full transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100">
                                                <NavArt art={card.art} />
                                            </span>
                                        </span>
                                        <span className="mt-3 block px-1 text-base font-semibold text-ink">{card.title}</span>
                                        <span className="mt-1 block px-1 text-sm leading-snug text-ink/55">{card.description}</span>
                                    </Anchor>
                                ))}
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    )
}
