import Link from 'next/link'
import { CavosMark } from '@/components/brand/CavosMark'
import { AssemblingMark } from '@/components/brand/AssemblingMark'

/**
 * Frame for the sign-in style pages: a bare top bar with only the mark, the
 * site's hairline frame, and the Cavos mark drawn huge in indigo behind a
 * single white card (the role Stripe gives its colour ribbon). The card sits
 * over the mark's gap, so the cross frames it.
 *
 * `footer` renders as a tinted band closing the card (e.g. "Create account").
 */
export function AuthShell({ children, footer }: { children: React.ReactNode; footer?: React.ReactNode }) {
    return (
        <main className="relative isolate min-h-screen overflow-hidden bg-white text-ink">
            <header className="relative z-10 border-b border-line bg-white">
                <div className="mx-auto flex h-16 max-w-[1280px] items-center px-5 md:px-8">
                    <Link href="/" aria-label="Cavos home" className="-m-2 p-2 text-ink transition-opacity hover:opacity-70">
                        <CavosMark className="h-7 w-auto" />
                    </Link>
                </div>
            </header>

            {/* The mark behind the card. Its gap centre sits on the card's centre line. */}
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-16 bottom-0 -z-10">
                <div className="mx-auto h-full max-w-[1280px] border-x border-line" />
                <AssemblingMark className="absolute left-1/2 top-1/2 h-[min(118vh,1100px)] w-auto -translate-x-1/2 -translate-y-1/2 text-brand" />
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
