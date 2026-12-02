import Link from 'next/link'
import { CavosMark } from '@/components/brand/CavosMark'
import { HeroOrb } from '@/components/HeroOrb'

/**
 * Frame for the sign-in style pages: a bare top bar with only the mark, the
 * site's hairline frame, and the landing page's indigo orb as atmosphere
 * behind a single white card. The orb enters from the right and fades to
 * white toward the card, the role Stripe gives its colour ribbon, so the
 * sign-in reads as the same world as the home page.
 *
 * `footer` renders as a tinted band closing the card (e.g. "Create account").
 */
/** Shared field and button styles, so every auth page reads as one form. */
export const AUTH_INPUT = 'h-12 w-full rounded-md border border-line-strong bg-surface px-3.5 text-[15px] text-ink placeholder:text-ink/35 transition-[border-color,box-shadow,background-color] duration-150 hover:border-ink/25 focus:border-brand focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand/12 disabled:opacity-50'
export const AUTH_LABEL = 'mb-2 block text-sm font-medium text-ink/80'
export const AUTH_PRIMARY = 'inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-brand text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-brand-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60'
export const AUTH_SECONDARY = 'inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-md border border-line-strong bg-white text-[15px] font-semibold text-ink transition-colors duration-150 hover:border-ink/30 hover:bg-surface disabled:cursor-not-allowed disabled:opacity-60'
export const AUTH_ERROR = 'rounded-md border border-danger/20 bg-danger-soft px-3.5 py-3 text-sm text-danger'

export function AuthShell({ children, footer }: { children: React.ReactNode; footer?: React.ReactNode }) {
    return (
        <main className="relative isolate min-h-screen overflow-hidden bg-white text-ink">
            <header className="relative z-10 border-b border-line">
                <div className="mx-auto flex h-16 max-w-[1280px] items-center px-5 md:px-8">
                    <Link href="/" aria-label="Cavos home" className="-m-2 p-2 text-ink transition-opacity hover:opacity-70">
                        <CavosMark className="h-7 w-auto" />
                    </Link>
                </div>
            </header>

            <HeroOrb fixed />
            <div aria-hidden className="pointer-events-none fixed inset-x-0 top-16 bottom-0 -z-10">
                <div className="mx-auto h-full max-w-[1280px] border-x border-line" />
            </div>

            <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12 md:py-16">
                <div className="w-full max-w-[460px] overflow-hidden rounded-xl border border-line bg-white shadow-[0_24px_48px_-20px_rgba(10,10,15,0.28),0_2px_6px_-2px_rgba(10,10,15,0.08)]">
                    <div className="px-6 py-8 sm:px-10 sm:py-10">{children}</div>
                    {footer && (
                        <div className="border-t border-line bg-surface px-6 py-5 text-center text-sm text-ink/65 sm:px-10">
                            {footer}
                        </div>
                    )}
                </div>
            </div>
        </main>
    )
}
