import localFont from 'next/font/local'
import { Geist_Mono } from 'next/font/google'

export const romagothicbold = localFont({
  src: '../app/fonts/Ramagothicbold.ttf',
  variable: '--font-romagothicbold',
  display: 'swap',
})

export const geistMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono',
  display: 'swap',
})

/**
 * Satoshi is the UI and text face everywhere, console included. It is loaded
 * from the Fontshare API (see app/layout.tsx), not committed here: its licence
 * (ITF FFL) allows serving it on our own site but forbids distributing the
 * font files through a public repository, and this repo is public.
 */
export const SATOSHI_STYLESHEET = 'https://api.fontshare.com/v2/css?f[]=satoshi@1&display=swap'
