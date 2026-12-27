import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { SiteDisplayGate } from '@/components/site-display-gate'
import { SiteAnnouncement, SiteMaintenance } from '@/components/site-status-display'
import { createClient } from '@/lib/supabase/server'
import './globals.css'

export const metadata: Metadata = {
  title: 'Zoe Stream — Vos programmes. Votre moment.',
  description: 'La télévision en direct, les films et les séries réunis dans une expérience simple sur vos appareils préférés.',
  generator: 'v0.app',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#090d15',
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const supabase = await createClient()
  const { data: siteControl } = await supabase
    .from('zoe_site_control')
    .select('announcement_enabled,announcement_title,announcement_body,announcement_tone,maintenance_enabled,maintenance_message')
    .eq('id', true)
    .maybeSingle()
  const siteState = siteControl ?? {
    announcement_enabled: false,
    announcement_title: '',
    announcement_body: '',
    announcement_tone: 'info',
    maintenance_enabled: false,
    maintenance_message: 'Nous effectuons une courte maintenance. Merci de revenir dans quelques instants.',
  }
  const requestHeaders = await headers()
  const pathname = requestHeaders.get('x-zoe-pathname') ?? '/'
  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/')
  const isMaintenanceRoute = pathname === '/maintenance'
  const isAuthRoute = pathname === '/auth' || pathname.startsWith('/auth/')
  if (siteState.maintenance_enabled && pathname !== '/' && !isAdminRoute && !isMaintenanceRoute && !isAuthRoute) {
    redirect('/maintenance')
  }
  return (
    <html lang="fr" data-scroll-behavior="smooth">
      <body className="antialiased">
        <SiteDisplayGate
          maintenanceEnabled={siteState.maintenance_enabled}
          announcementEnabled={siteState.announcement_enabled}
          maintenanceContent={<SiteMaintenance message={siteState.maintenance_message} />}
          announcementContent={<SiteAnnouncement title={siteState.announcement_title} body={siteState.announcement_body} tone={siteState.announcement_tone} />}
        >
          {children}
        </SiteDisplayGate>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
