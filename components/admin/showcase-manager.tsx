'use client'

import { type FormEvent, useEffect, useState } from 'react'
import { ArrowRight, Film, ImagePlus, Save } from 'lucide-react'
import { createShowcaseUpload, saveShowcaseItem } from '@/app/admin/actions'
import { createClient } from '@/lib/supabase/client'
import { SHOWCASE_BUCKET, type ShowcaseItem } from '@/lib/showcase-content'

const slotLabels: Record<ShowcaseItem['slot'], string> = {
  left: 'Vignette de gauche',
  center: 'Vignette du centre',
  right: 'Vignette de droite',
}

function ShowcaseEditor({ item }: { item: ShowcaseItem }) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewType, setPreviewType] = useState<ShowcaseItem['mediaType']>(item.mediaType)
  const [saving, setSaving] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  function chooseFile(file?: File) {
    if (!file) {
      setPreviewUrl(null)
      setPreviewType(item.mediaType)
      return
    }
    setPreviewUrl(URL.createObjectURL(file))
    setPreviewType(file.type.startsWith('video/') ? 'video' : 'image')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setUploadError(null)
    const form = event.currentTarget
    const formData = new FormData(form)
    const fileInput = form.elements.namedItem('media') as HTMLInputElement | null
    const file = fileInput?.files?.[0]
    formData.delete('media')

    try {
      if (file) {
        const signed = await createShowcaseUpload(item.slot, file.type, file.size)
        if (signed.error || !signed.path || !signed.token) {
          setUploadError(signed.error === 'invalid' ? 'Ce fichier dépasse 20 Mo ou son format n’est pas accepté.' : 'Impossible de préparer l’envoi. Réessaie dans un instant.')
          return
        }
        const { error } = await createClient().storage.from(SHOWCASE_BUCKET).uploadToSignedUrl(signed.path, signed.token, file, {
          cacheControl: '31536000',
          contentType: file.type,
        })
        if (error) {
          setUploadError('Le fichier n’a pas pu être envoyé. Vérifie ta connexion puis réessaie.')
          return
        }
        formData.set('mediaPath', signed.path)
      }
      await saveShowcaseItem(formData)
    } catch {
      setUploadError('Un problème est survenu pendant l’enregistrement. Réessaie dans un instant.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <article className="admin-panel showcase-editor" id={item.slot}>
      <div className="showcase-editor-heading">
        <div>
          <span className="showcase-editor-position">{slotLabels[item.slot]}</span>
          <h2>{item.title}</h2>
        </div>
        <span className="showcase-editor-order">Diapo {item.featuredOrder} / 3</span>
      </div>
      <form className="showcase-editor-form" onSubmit={handleSubmit}>
        <input type="hidden" name="slot" value={item.slot} />
        <div className="showcase-editor-preview">
          {previewType === 'video' ? (
            <video key={previewUrl ?? item.mediaUrl} src={previewUrl ?? item.mediaUrl} muted loop autoPlay playsInline preload="metadata" style={{ objectFit: item.mediaFit }} />
          ) : (
            // The source is either a built-in fallback or an administrator-uploaded Supabase asset.
            <img key={previewUrl ?? item.mediaUrl} src={previewUrl ?? item.mediaUrl} alt="" style={{ objectFit: item.mediaFit }} />
          )}
          <span className="showcase-editor-media-kind">{previewType === 'video' ? <Film size={13} /> : <ImagePlus size={13} />}{previewType === 'video' ? 'Vidéo' : 'Image'}</span>
        </div>

        <label className="form-field"><span>Nom du programme</span><input name="title" defaultValue={item.title} maxLength={80} required /></label>
        <label className="form-field"><span>Phrase à la une <small>60 caractères max</small></span><input name="featuredTitle" defaultValue={item.featuredTitle} maxLength={60} required /></label>
        <label className="form-field"><span>Catégorie affichée</span><input name="label" defaultValue={item.label} maxLength={80} placeholder="SÉRIE · NOUVEAUTÉ" required /></label>
        <label className="form-field"><span>Texte de présentation</span><textarea name="description" defaultValue={item.description} maxLength={320} rows={3} required /></label>
        <label className="form-field"><span>Description de l’image</span><input name="imageAlt" defaultValue={item.imageAlt} maxLength={200} required /></label>
        <label className="form-field"><span>Ordre dans le carrousel</span><select name="featuredOrder" defaultValue={item.featuredOrder}><option value="1">1 · En premier</option><option value="2">2 · En deuxième</option><option value="3">3 · En troisième</option></select></label>
        <label className="form-field"><span>Affichage du visuel</span><select name="mediaFit" defaultValue={item.mediaFit}><option value="cover">Remplir le cadre</option><option value="contain">Afficher l’image entière</option></select></label>
        <label className="form-field showcase-upload-field"><span>Remplacer par une image ou une vidéo</span><input name="media" type="file" accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm" onChange={(event) => chooseFile(event.currentTarget.files?.[0])} /><small>JPG, PNG, WebP, AVIF, MP4 ou WebM · 20 Mo maximum. Pour une vidéo, vise 5 à 15 secondes en 720p.</small></label>
        {uploadError && <p className="auth-error showcase-upload-error" role="alert">{uploadError}</p>}
        <button className="button button-cyan" type="submit" disabled={saving}>{saving ? <Film size={15} className="animate-spin" /> : <Save size={15} />} {saving ? 'Enregistrement…' : 'Enregistrer cette case'} <ArrowRight size={15} /></button>
      </form>
    </article>
  )
}

export function ShowcaseManager({ items }: { items: ShowcaseItem[] }) {
  return <div className="showcase-editor-grid">{items.map((item) => <ShowcaseEditor item={item} key={item.slot} />)}</div>
}
