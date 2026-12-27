'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, CirclePlay, Pause, Play, X } from 'lucide-react'
import { DEFAULT_SHOWCASE_ITEMS, type ShowcaseItem, type ShowcaseSlot } from '@/lib/showcase-content'

export function StreamingShowcase({ items = DEFAULT_SHOWCASE_ITEMS }: { items?: ShowcaseItem[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [activeCategory, setActiveCategory] = useState<ShowcaseSlot | null>(null)
  const [activeSlideIndex, setActiveSlideIndex] = useState(0)
  const [rotationPaused, setRotationPaused] = useState(false)
  const featuredSlides = [...items].sort((a, b) => a.featuredOrder - b.featuredOrder)
  const featuredSlide = featuredSlides[activeSlideIndex % featuredSlides.length] ?? DEFAULT_SHOWCASE_ITEMS[0]

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const syncReducedMotion = () => setRotationPaused(mediaQuery.matches)
    syncReducedMotion()
    mediaQuery.addEventListener('change', syncReducedMotion)
    return () => mediaQuery.removeEventListener('change', syncReducedMotion)
  }, [])

  useEffect(() => {
    if (rotationPaused || activeCategory) return
    const interval = window.setInterval(() => {
      setActiveSlideIndex((current) => (current + 1) % Math.max(featuredSlides.length, 1))
    }, 2800)
    return () => window.clearInterval(interval)
  }, [rotationPaused, activeCategory, featuredSlides.length])

  useEffect(() => {
    setActiveSlideIndex((current) => current % Math.max(featuredSlides.length, 1))
  }, [featuredSlides.length])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (activeCategory && !dialog.open) dialog.showModal()
    if (!activeCategory && dialog.open) dialog.close()
  }, [activeCategory])

  const openCategory = (slot: ShowcaseSlot) => setActiveCategory(slot)
  const selectedCategory = activeCategory ? items.find((item) => item.slot === activeCategory) ?? null : null

  return (
    <section className="streaming-showcase" aria-label="Aperçu des programmes">
      <div className="showcase-heading">
        <span><CirclePlay size={15} fill="currentColor" /> La sélection Zoe</span>
        <span className="showcase-controls">
          <span className="showcase-live"><i /> À LA UNE</span>
          <button
            className="showcase-rotation-control"
            type="button"
            aria-label={rotationPaused ? 'Reprendre le défilement automatique' : 'Mettre en pause le défilement automatique'}
            aria-pressed={rotationPaused}
            onClick={() => setRotationPaused((paused) => !paused)}
          >
            {rotationPaused ? <Play size={11} fill="currentColor" /> : <Pause size={11} fill="currentColor" />}
          </button>
        </span>
      </div>
      <button className={`showcase-feature${featuredSlide.mediaFit === 'contain' ? ' showcase-feature-contain' : ''}`} type="button" onClick={() => openCategory(featuredSlide.slot)} aria-label={`En savoir plus : ${featuredSlide.featuredTitle}`} aria-live="off">
        {featuredSlide.mediaType === 'video' ? (
          <video key={featuredSlide.mediaUrl} src={featuredSlide.mediaUrl} className="showcase-feature-image showcase-feature-video" muted loop autoPlay playsInline preload="metadata" style={{ objectFit: featuredSlide.mediaFit }} aria-hidden="true" />
        ) : (
          <Image key={featuredSlide.mediaUrl} src={featuredSlide.mediaUrl} alt="" fill priority sizes="(max-width: 640px) 90vw, 480px" className="showcase-feature-image" style={{ objectFit: featuredSlide.mediaFit }} unoptimized />
        )}
        <span className="showcase-feature-shade" />
        <span className="showcase-feature-copy" key={featuredSlide.slot}>
          <span className="showcase-tag">{featuredSlide.label}</span>
          <span className="showcase-feature-title">{featuredSlide.featuredTitle}</span>
          <span className="showcase-play"><CirclePlay size={18} /> Découvrir les offres</span>
        </span>
        <span className="showcase-quality">HD</span>
      </button>
      <div className="poster-shelf" aria-label="Séries, sport et documentaires à découvrir">
        {items.map((poster) => (
          <button className="poster-card" key={poster.slot} type="button" onClick={() => openCategory(poster.slot)} aria-label={`En savoir plus sur ${poster.title}, ${poster.label}`}>
            <span className="poster-image-wrap">
              {poster.mediaType === 'video' ? (
                <video src={poster.mediaUrl} muted loop autoPlay playsInline preload="metadata" style={{ objectFit: poster.mediaFit }} aria-hidden="true" />
              ) : (
                <Image src={poster.mediaUrl} alt="" fill sizes="(max-width: 640px) 28vw, 150px" style={{ objectFit: poster.mediaFit }} unoptimized />
              )}
              <span className="poster-open" aria-hidden="true"><ArrowUpRight size={13} /></span>
            </span>
            <span className="poster-category">{poster.label}</span>
            <strong>{poster.title}</strong>
          </button>
        ))}
      </div>
      <dialog
        ref={dialogRef}
        className="showcase-dialog"
        aria-labelledby="showcase-dialog-title"
        aria-describedby="showcase-dialog-description"
        onClose={() => setActiveCategory(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close()
        }}
      >
        {selectedCategory && (
          <div className="showcase-dialog-content">
            <button className="showcase-dialog-close" type="button" aria-label="Fermer la fenêtre" onClick={() => dialogRef.current?.close()}><X size={19} /></button>
            <div className="showcase-dialog-top">
              <span className="showcase-dialog-art">
                {selectedCategory.mediaType === 'video' ? (
                  <video src={selectedCategory.mediaUrl} muted loop autoPlay playsInline preload="metadata" style={{ objectFit: selectedCategory.mediaFit }} aria-label={selectedCategory.imageAlt} />
                ) : (
                  <Image src={selectedCategory.mediaUrl} alt={selectedCategory.imageAlt} fill sizes="88px" style={{ objectFit: selectedCategory.mediaFit }} unoptimized />
                )}
              </span>
              <div>
                <span className="showcase-dialog-eyebrow">{selectedCategory.label}</span>
                <h2 id="showcase-dialog-title">{selectedCategory.title}</h2>
              </div>
            </div>
            <p id="showcase-dialog-description">{selectedCategory.description}</p>
            <div className="showcase-dialog-actions">
              <a className="button button-cyan" href="#offers" onClick={() => dialogRef.current?.close()}>Voir les plans disponibles <ArrowRight size={16} /></a>
              <span className="showcase-dialog-hint">Les options dépendent du plan choisi.</span>
            </div>
          </div>
        )}
      </dialog>
    </section>
  )
}
