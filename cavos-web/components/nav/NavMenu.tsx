'use client'

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { NavArt, type Art } from '@/components/nav/NavArt'
import { MARK_QUARTERS } from '@/components/brand/CavosMark'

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
 * Menu glyphs drawn from the mark itself, so the menu speaks Cavos rather than
 * a stock icon set: the top two quarters open like a book, the halves pull
 * apart into code brackets, the mark sits in a lock as its keyhole. Filled,
 * indigo, on a 24px grid.
 */
const q = (indices: number[], x: number, y: number, h: number, fill: string = 'currentColor', dx = 0) => {
    const s = h / 1248
    return indices.map((i) => (
        <path
            key={i}
            d={MARK_QUARTERS[i]}
            fill={fill}
            transform={`translate(${x + (i % 2 === 0 ? -dx : dx)} ${y}) scale(${s})`}
        />
    ))
}

const ICONS: Record<NavIcon, React.ReactNode> = {
    // An open book: the mark's lower quarters lie open, its gap the spine.
    docs: <>{q([2, 3], 2, 4 - 671 * (25 / 1248), 25)}<rect x="2" y="3" width="8.6" height="2" rx="1" opacity=".45" /><rect x="13.4" y="3" width="8.6" height="2" rx="1" opacity=".45" /></>,
    // The mark split down its gap and pulled apart: < >.
    code: <>{q([0, 1, 2, 3], 5.5, 4, 16, 'currentColor', 3)}</>,
    // A post: the mark as the author, lines of text after it.
    updates: <>{q([0, 1, 2, 3], 2, 2.5, 9)}<rect x="12" y="3.5" width="10" height="2.2" rx="1.1" /><rect x="12" y="7.5" width="6.5" height="2.2" rx="1.1" /><rect x="2" y="14.5" width="20" height="2.2" rx="1.1" opacity=".45" /><rect x="2" y="18.8" width="14" height="2.2" rx="1.1" opacity=".45" /></>,
    // A card holding the mark: the wallet inside the app.
    wallet: <><rect x="2.5" y="5" width="19" height="14.5" rx="3" fill="none" stroke="currentColor" strokeWidth="1.9" /><rect x="5.5" y="14.6" width="6" height="1.9" rx=".95" />{q([0, 1, 2, 3], 13.3, 7.8, 8.6)}</>,
    // Cavos next to a ghost of someone else.
    compare: <>{q([0, 1, 2, 3], 0.8, 5, 14)}<g opacity=".28">{q([0, 1, 2, 3], 12.4, 5, 14)}</g></>,
    // A lock whose keyhole is the mark.
    shield: <><path d="M7.5 10.5V8a4.5 4.5 0 0 1 9 0v2.5" fill="none" stroke="currentColor" strokeWidth="2" /><rect x="4" y="10" width="16" height="12" rx="3" />{q([0, 1, 2, 3], 9.15, 12.5, 7, '#fff')}</>,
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
                                            <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden className="mt-0.5 shrink-0 text-brand">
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
