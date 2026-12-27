import 'server-only'

import { createAdminClient } from '@/lib/supabase/admin'
import {
  DEFAULT_SHOWCASE_ITEMS,
  SHOWCASE_BUCKET,
  SHOWCASE_CONFIG_PATH,
  SHOWCASE_SLOTS,
  type ShowcaseItem,
} from '@/lib/showcase-content'

const MAX_MEDIA_SIZE = 20 * 1024 * 1024
const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4', 'video/webm']

export async function getShowcaseItems(): Promise<ShowcaseItem[]> {
  try {
    const admin = createAdminClient()
    const { data, error } = await admin.storage.from(SHOWCASE_BUCKET).download(SHOWCASE_CONFIG_PATH)
    if (error || !data) return DEFAULT_SHOWCASE_ITEMS
    const parsed: unknown = JSON.parse(await data.text())
    if (!Array.isArray(parsed)) return DEFAULT_SHOWCASE_ITEMS

    return DEFAULT_SHOWCASE_ITEMS.map((fallback) => {
      const saved = parsed.find((item) => item && typeof item === 'object' && 'slot' in item && item.slot === fallback.slot) as Partial<ShowcaseItem> | undefined
      if (!saved || typeof saved.title !== 'string' || typeof saved.featuredTitle !== 'string' || typeof saved.label !== 'string' || typeof saved.description !== 'string' || typeof saved.mediaUrl !== 'string' || typeof saved.imageAlt !== 'string') return fallback
      if (!['image', 'video'].includes(String(saved.mediaType)) || !['cover', 'contain'].includes(String(saved.mediaFit))) return fallback
      if (!Number.isInteger(saved.featuredOrder) || Number(saved.featuredOrder) < 1 || Number(saved.featuredOrder) > SHOWCASE_SLOTS.length) return fallback
      return {
        ...fallback,
        title: saved.title,
        featuredTitle: saved.featuredTitle,
        label: saved.label,
        description: saved.description,
        mediaUrl: saved.mediaUrl,
        mediaType: saved.mediaType as ShowcaseItem['mediaType'],
        mediaFit: saved.mediaFit as ShowcaseItem['mediaFit'],
        imageAlt: saved.imageAlt,
        featuredOrder: Number(saved.featuredOrder),
      }
    })
  } catch {
    return DEFAULT_SHOWCASE_ITEMS
  }
}

export async function ensureShowcaseBucket() {
  const admin = createAdminClient()
  const { data: buckets, error: listError } = await admin.storage.listBuckets()
  if (listError) throw listError
  if (buckets?.some((bucket) => bucket.id === SHOWCASE_BUCKET)) return admin

  const { error: createError } = await admin.storage.createBucket(SHOWCASE_BUCKET, {
    public: true,
    fileSizeLimit: `${MAX_MEDIA_SIZE}`,
    allowedMimeTypes,
  })
  if (createError) throw createError
  return admin
}

export async function createSignedShowcaseUpload(slot: ShowcaseItem['slot'], mimeType: string, size: number) {
  const extensionByType: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/avif': 'avif',
    'video/mp4': 'mp4',
    'video/webm': 'webm',
  }
  const extension = extensionByType[mimeType]
  if (!extension || size < 1 || size > MAX_MEDIA_SIZE) throw new Error('invalid-media')

  const path = `media/${slot}/${crypto.randomUUID()}.${extension}`
  const admin = await ensureShowcaseBucket()
  const { data, error } = await admin.storage.from(SHOWCASE_BUCKET).createSignedUploadUrl(path, { upsert: false })
  if (error || !data?.token) throw error ?? new Error('signed-upload-unavailable')
  return { path, token: data.token }
}

export async function writeShowcaseItems(admin: ReturnType<typeof createAdminClient>, items: ShowcaseItem[]) {
  const contents = new Blob([JSON.stringify(items)], { type: 'application/json' })
  const { error } = await admin.storage.from(SHOWCASE_BUCKET).upload(SHOWCASE_CONFIG_PATH, contents, {
    cacheControl: '0',
    contentType: 'application/json',
    upsert: true,
  })
  if (error) throw error
}
