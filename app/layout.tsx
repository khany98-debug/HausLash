import type { Metadata } from 'next'
import { Inter, Playfair_Display } from 'next/font/google'
import { Toaster } from 'sonner'
import './globals.css'
import { PublicAnalytics } from '@/components/public-analytics'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const playfair = Playfair_Display({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--font-playfair',
})

const previewImage = {
  url: '/images/hauslash-social-preview.jpg',
  width: 1200,
  height: 630,
  alt: 'Hauslash Korean lash lift studio in Stoke-on-Trent',
}

export const metadata: Metadata = {
  title: {
    default: 'Korean Lash Lift in Stoke-on-Trent | Hauslash',
    template: '%s | Hauslash',
  },
  description:
    'Elevate your natural beauty with expert Korean lash lifts and lash tinting. Book your appointment online today.',
  metadataBase: new URL('https://hauslash.co.uk'),
  verification: { google: 'gfndrN0B5itT96xJ8zZFKNI5yiKUXgzkbGZ478L1Vt4' },
  keywords: [
    'lash lift',
    'Korean lash lift',
    // removed brow lamination
    'lash tint',
    'beauty studio',
    'eyelash treatment',
  ],
  openGraph: {
    title: 'Hauslash | Premium Korean Lash Lift Studio',
    description:
      'Expert Korean lash lifts and lash tinting in Stoke-on-Trent. Book your appointment online.',
    siteName: 'Hauslash',
    images: [previewImage],
    locale: 'en_GB',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Hauslash | Premium Korean Lash Lift Studio',
    description:
      'Expert Korean lash lifts and lash tinting in Stoke-on-Trent. Book your appointment online.',
    images: [previewImage],
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon-48x48.png', sizes: '48x48', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    shortcut: '/favicon.ico',
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en-GB">
      <body className={`${inter.variable} ${playfair.variable} font-sans antialiased`}>
        {children}
        <PublicAnalytics />
        <Toaster position="top-center" richColors />
      </body>
    </html>
  )
}
