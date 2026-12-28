'use client'

import { useState, useSyncExternalStore } from 'react'
import { QRCodeCanvas } from 'qrcode.react'
import { BrandMark } from '@/components/brand-mark'
import styles from './loyalty-preview.module.css'

const TARGET = 5
const STORAGE_KEY = 'hauslash-loyalty-preview-v1'
const EMPTY_CARD = { joined: false, stamps: 0, redeemed: false }
const EMPTY_SNAPSHOT = JSON.stringify(EMPTY_CARD)
const VIEWS = [
  { id: 'client', label: 'Client card' },
  { id: 'studio', label: 'Studio controls' },
  { id: 'counter', label: 'Counter QR' },
] as const

type DemoCard = typeof EMPTY_CARD
type View = (typeof VIEWS)[number]['id']
type Wallet = 'Apple' | 'Google'

let memorySnapshot = EMPTY_SNAPSHOT

function subscribe(listener: () => void) {
  window.addEventListener(STORAGE_KEY, listener)
  window.addEventListener('storage', listener)
  return () => {
    window.removeEventListener(STORAGE_KEY, listener)
    window.removeEventListener('storage', listener)
  }
}

function getSnapshot() {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? EMPTY_SNAPSHOT
  } catch {
    return memorySnapshot
  }
}

function saveCard(card: DemoCard) {
  memorySnapshot = JSON.stringify(card)
  try {
    localStorage.setItem(STORAGE_KEY, memorySnapshot)
  } catch {
    // The preview still works in the current tab when storage is blocked.
  }
  window.dispatchEvent(new Event(STORAGE_KEY))
}

function readCard(snapshot: string): DemoCard {
  try {
    const { joined, stamps, redeemed } = JSON.parse(snapshot)
    if (joined !== true || !Number.isInteger(stamps) || stamps < 0 || stamps > TARGET) return EMPTY_CARD
    return { joined, stamps, redeemed: stamps === TARGET && redeemed === true }
  } catch {
    return EMPTY_CARD
  }
}

function subscribeToLoadedPage() {
  return () => {}
}

function getJoinUrl() {
  const url = new URL(window.location.href)
  const shareToken = url.searchParams.get('_vercel_share')
    ?? new URLSearchParams(url.hash.slice(1)).get('preview-share')

  url.search = ''
  // Vercel removes the share query after setting its browser cookie.
  // Keep the same invitation in the QR so a second phone can open the preview.
  if (shareToken && url.hostname.endsWith('.vercel.app')) {
    url.searchParams.set('_vercel_share', shareToken)
  }
  url.hash = 'join'
  return url.toString()
}

export function LoyaltyPreview() {
  const [view, setView] = useState<View>('client')
  const [wallet, setWallet] = useState<Wallet>('Apple')
  const [notice, setNotice] = useState('')
  const card = readCard(useSyncExternalStore(subscribe, getSnapshot, () => EMPTY_SNAPSHOT))
  const joinUrl = useSyncExternalStore(subscribeToLoadedPage, getJoinUrl, () => '')
  const rewardReady = card.stamps === TARGET && !card.redeemed
  const left = TARGET - card.stamps
  const message = card.redeemed
    ? 'Complimentary lift redeemed'
    : rewardReady
      ? 'Your complimentary lift is ready'
      : `${left} more ${left === 1 ? 'visit' : 'visits'} until your reward`

  function selectView(nextView: View) {
    setView(nextView)
    setNotice('')
  }

  function startCard() {
    saveCard({ ...EMPTY_CARD, joined: true })
    setNotice('Test card created.')
  }

  function stampVisit() {
    const current = readCard(getSnapshot())
    if (!current.joined || current.stamps >= TARGET) return
    const stamps = current.stamps + 1
    saveCard({ ...current, stamps })
    setNotice(stamps === TARGET ? 'Fifth stamp added. Complimentary lift unlocked.' : `Visit ${stamps} stamped.`)
  }

  function redeemReward() {
    const current = readCard(getSnapshot())
    if (!current.joined || current.stamps !== TARGET || current.redeemed) return
    saveCard({ ...current, redeemed: true })
    setNotice('Sixth visit redeemed.')
  }

  function reset() {
    saveCard(EMPTY_CARD)
    selectView('client')
    setNotice('Demo reset.')
  }

  async function copyJoinLink() {
    try {
      await navigator.clipboard.writeText(joinUrl)
      setNotice('Join link copied.')
    } catch {
      setNotice('Use the QR code or open the join page to share its link.')
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <BrandMark className="text-[1.85rem] text-[#30221f]" />
          <span className={styles.previewTag}>Loyalty preview</span>
        </header>

        <div className={styles.intro}>
          <h1>Studio Rewards</h1>
          <p>Five paid lash lifts. Your sixth is on us.</p>
        </div>

        <div className={styles.layout}>
          <section className={styles.display} aria-label={`${wallet} Wallet design preview`}>
            <div className={styles.displayHeader}>
              <span>Wallet design preview</span>
              <div className={styles.platforms} role="group" aria-label="Wallet design">
                {(['Apple', 'Google'] as const).map((platform) => (
                  <button key={platform} type="button" aria-pressed={wallet === platform} onClick={() => setWallet(platform)}>
                    {platform} Wallet
                  </button>
                ))}
              </div>
            </div>

            <div className={`${styles.pass} ${wallet === 'Google' ? styles.google : ''}`} data-reward={rewardReady}>
              <div className={styles.passArtwork} />
              <div className={styles.passContent}>
                <BrandMark className="text-[1.65rem] text-[#fff6e9]" />
                <div className={styles.passTitle}>
                  <h2>Studio Rewards</h2>
                  <p>{message}</p>
                </div>
                <div className={styles.stamps} aria-hidden="true">
                  {Array.from({ length: TARGET }, (_, index) => (
                    <span className={styles.stamp} key={index} data-earned={index < card.stamps}>
                      <span />
                    </span>
                  ))}
                </div>
                <p className={styles.passFoot}><strong>{card.stamps} of {TARGET}</strong> visits stamped</p>
              </div>
            </div>
          </section>

          <section className={styles.workbench} aria-label="Test the loyalty experience">
            <div className={styles.views} role="group" aria-label="Preview screens">
              {VIEWS.map(({ id, label }) => (
                <button key={id} type="button" aria-pressed={view === id} onClick={() => selectView(id)}>
                  {label}
                </button>
              ))}
            </div>

            <div className={styles.panel} id="join">
              {view === 'client' && (
                <>
                  <h2>{card.joined ? 'Your rewards card' : 'Join Studio Rewards'}</h2>
                  <p>{card.joined ? message + '.' : 'Collect a stamp after each paid lash lift. Use all five to claim your next lift.'}</p>
                  <button className={styles.action} type="button" onClick={card.joined ? () => selectView('studio') : startCard}>
                    {card.joined ? 'Try the studio controls' : 'Create test card'}
                  </button>
                  <p className={styles.note}>Apple and Google Wallet are design previews here. Test progress is saved in this browser.</p>
                </>
              )}

              {view === 'studio' && (
                <>
                  <h2>Studio controls</h2>
                  <p>{card.joined ? 'Record completed lash lifts and redeem the reward on the sixth visit.' : 'Create a sample client card to test what the studio would do after a visit.'}</p>
                  <div className={styles.visitLog}>
                    <span>Paid visits recorded</span>
                    <strong>{card.stamps} / {TARGET}</strong>
                  </div>
                  {!card.joined ? (
                    <button className={styles.action} type="button" onClick={startCard}>Load test card</button>
                  ) : card.redeemed ? (
                    <button className={styles.action} type="button" onClick={startCard}>Start a new card</button>
                  ) : rewardReady ? (
                    <button className={styles.action} type="button" onClick={redeemReward}>Redeem sixth visit</button>
                  ) : (
                    <button className={styles.action} type="button" onClick={stampVisit}>Stamp completed visit</button>
                  )}
                  <p className={styles.note}>Studio actions update the sample card above.</p>
                </>
              )}

              {view === 'counter' && (
                <>
                  <h2>Join at the studio</h2>
                  <p>Scan with your phone camera to open the test join page.</p>
                  <div className={styles.counter}>
                    <BrandMark className="text-[1.35rem] text-[#30221f]" />
                    {joinUrl && (
                      <QRCodeCanvas value={joinUrl} size={140} marginSize={4} level="M" title="Open the Hauslash rewards preview" />
                    )}
                    <span>Scan to join Studio Rewards</span>
                  </div>
                  {joinUrl && (
                    <div className={styles.counterActions}>
                      <a href={joinUrl}>Open join page</a>
                      <button type="button" onClick={copyJoinLink}>Copy join link</button>
                    </div>
                  )}
                </>
              )}
              <p className={styles.status} role="status">{notice}</p>
            </div>
          </section>
        </div>

        <footer className={styles.footer}>
          <p>Preview for Hauslash Studio</p>
          <button type="button" onClick={reset}>Reset demo</button>
        </footer>
      </div>
    </main>
  )
}
