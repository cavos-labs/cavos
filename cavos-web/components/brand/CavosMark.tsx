import type { SVGProps } from 'react'

/**
 * The Cavos mark, drawn from the master artwork (public/CavosLogo.png) rather
 * than traced from the 51×63 PNG it replaces, so it stays sharp at any size.
 *
 * Four quarters around a plus-shaped gap. The gap's centre sits at
 * (506, 624) in this viewBox; the footer lines its rule up with that point,
 * so keep the geometry and the constants below in sync.
 */
export const MARK_VIEWBOX = { width: 1012, height: 1248 } as const
/** Vertical centre of the horizontal gap, as a fraction of the mark's height. */
export const MARK_GAP_Y = 624 / 1248

export const MARK_QUARTERS = [
    'M458 0V305C452 400 435 455 405 500C375 545 320 570 260 577H0Z',
    'M554 0V305C560 400 577 455 607 500C637 545 692 570 752 577H1012Z',
    'M458 1248V943C452 848 435 793 405 748C375 703 320 678 260 671H0Z',
    'M554 1248V943C560 848 577 793 607 748C637 703 692 678 752 671H1012Z',
] as const

type Props = SVGProps<SVGSVGElement> & { title?: string }

export function CavosMark({ title, ...props }: Props) {
    return (
        <svg
            viewBox={`0 0 ${MARK_VIEWBOX.width} ${MARK_VIEWBOX.height}`}
            fill="currentColor"
            role={title ? 'img' : undefined}
            aria-hidden={title ? undefined : true}
            {...props}
        >
            {title && <title>{title}</title>}
            {MARK_QUARTERS.map((d) => <path key={d} d={d} />)}
        </svg>
    )
}
