import { MARK_QUARTERS } from '@/components/brand/CavosMark'

/**
 * Illustrations for the header menu cards.
 *
 * Each card shows the product rather than a metaphor for it: a phone
 * approving a transfer on the device, a slice of the console, and the mark on
 * its indigo field (the same motif the footer is built on). Flat vector, one
 * light source, indigo only where the action is. Text inside inherits the
 * page font, so it follows the site's type.
 */

export type Art = 'playground' | 'dashboard' | 'about'

const INK = '#0A0A0F'
const BRAND = '#402AFF'
const SURFACE = '#F7F7FB'
const EDGE = '#E4E4EC'
const LINE = '#ECECF0'
const QUIET = '#8A8A96'

const svgProps = {
    viewBox: '0 0 320 200',
    preserveAspectRatio: 'xMidYMid slice',
    className: 'block h-full w-full',
    'aria-hidden': true,
} as const

function Playground() {
    return (
        <svg {...svgProps}>
            <rect width="320" height="200" fill={SURFACE} />

            {/* install line */}
            <rect x="22" y="30.5" width="132" height="30" rx="6" fill="#fff" stroke={EDGE} />
            <text x="34" y="49.5" fontSize="10.5" fill={INK} style={{ fontFamily: 'var(--font-mono)' }}>
                <tspan fill={BRAND}>$</tspan> npm i @cavos/kit
            </text>

            {/* result */}
            <rect x="22" y="138.5" width="122" height="32" rx="16" fill="#fff" stroke={EDGE} />
            <circle cx="40" cy="154.5" r="8" fill={BRAND} />
            <path d="m36.5 154.5 2.5 2.5 4.5-5" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <text x="54" y="158.5" fontSize="10.5" fontWeight="500" fill={INK}>Signed on device</text>

            {/* phone, cropped by the card */}
            <rect x="172" y="22" width="116" height="210" rx="20" fill={INK} />
            <rect x="177" y="27" width="106" height="205" rx="16" fill="#fff" />
            <rect x="214" y="34" width="32" height="9" rx="4.5" fill={INK} />
            <rect x="189" y="58" width="58" height="6" rx="3" fill={LINE} />
            <rect x="189" y="70" width="80" height="6" rx="3" fill={LINE} />
            <rect x="177" y="27" width="106" height="205" rx="16" fill={INK} opacity="0.06" />

            {/* approval sheet */}
            <rect x="181" y="92" width="98" height="140" rx="12" fill="#fff" />
            <rect x="221" y="97" width="18" height="3" rx="1.5" fill="#E0E0E6" />
            <g stroke={BRAND} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path d="M218 112v-4a3 3 0 0 1 3-3h4M235 105h4a3 3 0 0 1 3 3v4M242 124v4a3 3 0 0 1-3 3h-4M225 131h-4a3 3 0 0 1-3-3v-4" />
                <path d="M225 113v3M235 113v3M230 113v6h-2M226 124c2.5 2 5.5 2 8 0" />
            </g>
            <text x="230" y="152" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={INK}>Confirm transfer</text>
            <text x="230" y="164" textAnchor="middle" fontSize="8.5" fill={QUIET}>25 USDC to alice.stark</text>
            <rect x="191" y="174" width="78" height="22" rx="6" fill={BRAND} />
            <text x="230" y="188.5" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#fff">Approve</text>
        </svg>
    )
}

const BARS = [38, 52, 44, 60, 48, 70, 58, 76, 66, 84, 72, 92, 88, 108]

function Dashboard() {
    return (
        <svg {...svgProps}>
            <rect width="320" height="200" fill={SURFACE} />
            <rect x="26.5" y="26.5" width="330" height="210" rx="8" fill="#fff" stroke={EDGE} />
            <line x1="86.5" y1="27" x2="86.5" y2="236" stroke={LINE} />

            {/* rail */}
            <svg x="38" y="38" width="11" height="14" viewBox="0 0 1012 1248" fill={INK}>
                {MARK_QUARTERS.map((d) => <path key={d} d={d} />)}
            </svg>
            <rect x="38" y="68" width="34" height="5" rx="2.5" fill={LINE} />
            <rect x="33" y="81" width="47" height="15" rx="4" fill="#F1F0FF" />
            <rect x="38" y="86" width="30" height="5" rx="2.5" fill={BRAND} />
            <rect x="38" y="104" width="28" height="5" rx="2.5" fill={LINE} />
            <rect x="38" y="118" width="36" height="5" rx="2.5" fill={LINE} />

            {/* usage */}
            <text x="104" y="50" fontSize="9" fill={QUIET}>Signatures this week</text>
            <text x="104" y="74" fontSize="21" fontWeight="700" letterSpacing="-0.5" fill={INK}>12,480</text>
            <line x1="100" y1="180.5" x2="330" y2="180.5" stroke={LINE} />
            {BARS.map((h, i) => (
                <rect
                    key={i}
                    x={104 + i * 15}
                    y={180 - h}
                    width="10"
                    height={h}
                    rx="2"
                    fill={i === BARS.length - 1 ? BRAND : '#E3E1F4'}
                />
            ))}
        </svg>
    )
}

function About() {
    return (
        <svg {...svgProps}>
            <rect width="320" height="200" fill={BRAND} />
            <line x1="0" y1="100" x2="320" y2="100" stroke="#fff" strokeOpacity="0.3" />
            <line x1="160" y1="0" x2="160" y2="200" stroke="#fff" strokeOpacity="0.3" />
            <svg x="113" y="42" width="94" height="116" viewBox="0 0 1012 1248" fill="#fff">
                {MARK_QUARTERS.map((d) => <path key={d} d={d} />)}
            </svg>
        </svg>
    )
}

export function NavArt({ art }: { art: Art }) {
    if (art === 'playground') return <Playground />
    if (art === 'dashboard') return <Dashboard />
    return <About />
}
