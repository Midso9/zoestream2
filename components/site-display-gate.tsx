'use client'

import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'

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
  const router = useRouter()
  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/')
  const isMaintenanceRoute = pathname === '/maintenance'
  const isBypassRoute = isAdminRoute || isMaintenanceRoute || pathname === '/auth' || pathname.startsWith('/auth/')
  const redirectToMaintenance = maintenanceEnabled && !isBypassRoute && pathname !== '/'

  useEffect(() => {
    if (redirectToMaintenance) router.replace('/maintenance')
  }, [redirectToMaintenance, router])

  if (maintenanceEnabled && !isBypassRoute) return maintenanceContent

  return (
    <>
      {announcementEnabled && !isAdminRoute && announcementContent}
      {children}
    </>
  )
}
