import type { Metadata } from 'next'
import { LoyaltyPreview } from './loyalty-preview'

export const metadata: Metadata = {
  title: 'Studio Rewards Preview',
  description: 'An interactive preview of the Hauslash Studio Rewards loyalty card.',
  robots: { index: false, follow: false },
}

export default function LoyaltyPreviewPage() {
  return <LoyaltyPreview />
}
