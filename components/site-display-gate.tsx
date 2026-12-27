'use client'

import type { ReactNode } from 'react'
import { usePathname } from 'next/navigation'

export function SiteDisplayGate({
  maintenanceEnabled,
  announcementEnabled,
  maintenanceContent,
  announcementContent,
  children,
}: {
  maintenanceEnabled: boolean
  announcementEnabled: boolean
  maintenanceContent: ReactNode
  announcementContent: ReactNode
  children: ReactNode
}) {
  const pathname = usePathname() ?? '/'
  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/')
  const isMaintenanceRoute = pathname === '/maintenance'
  const isBypassRoute = isAdminRoute || isMaintenanceRoute || pathname === '/auth' || pathname.startsWith('/auth/')

  if (maintenanceEnabled && !isBypassRoute) return maintenanceContent

  return (
    <>
      {announcementEnabled && !isAdminRoute && announcementContent}
      {children}
    </>
  )
}
