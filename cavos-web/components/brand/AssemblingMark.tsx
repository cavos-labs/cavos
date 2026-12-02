'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { MARK_QUARTERS, MARK_VIEWBOX } from '@/components/brand/CavosMark'

// The mark, assembling. Each quarter starts pushed out along its own diagonal and settles into
// place once, the first time the band scrolls into view.
const OFFSETS = [
    { x: -36, y: -36 },
    { x: 36, y: -36 },
    { x: -36, y: 36 },
    { x: 36, y: 36 },
]

export function AssemblingMark({ className }: { className?: string }) {
    const reduce = useReducedMotion()
    return (
        <svg
            viewBox={`0 0 ${MARK_VIEWBOX.width} ${MARK_VIEWBOX.height}`}
            fill="currentColor"
            aria-hidden
            className={className}
        >
            {MARK_QUARTERS.map((d, i) => (
                <motion.path
                    key={d}
                    d={d}
                    // Visible from the first paint: only the position animates.
                    initial={reduce ? false : OFFSETS[i]}
                    whileInView={{ x: 0, y: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ duration: 1.1, ease: [0.23, 1, 0.32, 1], delay: i * 0.04 }}
                />
            ))}
        </svg>
    )
}
