'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, CirclePlay, Pause, Play, X } from 'lucide-react'

type CategoryKey = 'sports' | 'series' | 'documentary'

type Category = {
  title: string
  eyebrow: string
  description: string
  image: string
  imageAlt: string
  sourceUrl?: string
}

const categories: Record<CategoryKey, Category> = {
  sports: {
    title: 'Sport en direct',
    eyebrow: 'VIVEZ LES GRANDS MOMENTS',
    description: 'Vivez les grands rendez-vous du football, dont la finale de la Ligue des champions, selon les contenus disponibles avec votre offre.',
    image: '/posters/champions-league-final.jpg',
    imageAlt: 'Andrés Iniesta lors de la finale de la Ligue des champions 2009.',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:035_men_at_work_UEFA_2009,_Rome.jpg',
  },
  series: {
    title: 'Films & séries',
    eyebrow: 'LE CATALOGUE À EXPLORER',
    description: 'Retrouvez des films et des séries comme Power, ainsi que d’autres histoires à découvrir. Choisissez un plan ci-dessous pour connaître les options d’accès.',
    image: '/posters/power-backdrop.jpg',
    imageAlt: 'Visuel officiel de la série Power, avec James St. Patrick dans un décor nocturne.',
  },
  documentary: {
    title: 'Documentaires',
    eyebrow: 'DES RÉCITS À DÉCOUVRIR',
    description: 'Découvrez le documentaire consacré à Koba LaD et d’autres portraits musicaux proposés dans le catalogue de votre offre.',
    image: '/posters/koba-demain-jarrete.jpg',
    imageAlt: 'Affiche de Koba LaD : Demain j’arrête, portrait du rappeur derrière une vitre fissurée',
  },
}

const posters: { title: string; category: string; image: string; categoryKey: CategoryKey }[] = [
  { title: 'Power', category: 'SÉRIE · DRAME CRIMINEL', image: '/posters/power-official.jpg', categoryKey: 'series' },
  { title: 'Finale de la LDC', category: 'SPORT · EN DIRECT', image: '/posters/champions-league-final.jpg', categoryKey: 'sports' },
  { title: 'Koba LaD', category: 'DOCUMENTAIRE', image: '/posters/koba-demain-jarrete.jpg', categoryKey: 'documentary' },
]

const featuredSlides: { categoryKey: CategoryKey; image: string; imageAlt: string; tag: string; title: string }[] = [
  { categoryKey: 'sports', image: '/posters/champions-league-final.jpg', imageAlt: 'Andrés Iniesta lors de la finale de la Ligue des champions 2009.', tag: 'SPORT · FINALE DE LA LIGUE DES CHAMPIONS', title: 'Vivez les grands moments.' },
  { categoryKey: 'series', image: '/posters/power-backdrop.jpg', imageAlt: 'Visuel officiel de la série Power, avec James St. Patrick dans un décor nocturne.', tag: 'SÉRIES & FILMS · POWER', title: 'Entrez dans l’univers de Power.' },
  { categoryKey: 'documentary', image: '/posters/koba-demain-jarrete.jpg', imageAlt: 'Affiche de Koba LaD : Demain j’arrête, portrait du rappeur derrière une vitre fissurée', tag: 'DOCUMENTAIRE · KOBA LAD', title: 'Découvrez son histoire.' },
]

export function StreamingShowcase() {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [activeCategory, setActiveCategory] = useState<CategoryKey | null>(null)
  const [activeSlideIndex, setActiveSlideIndex] = useState(0)
  const [rotationPaused, setRotationPaused] = useState(false)
  const featuredSlide = featuredSlides[activeSlideIndex]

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
      setActiveSlideIndex((current) => (current + 1) % featuredSlides.length)
    }, 2800)
    return () => window.clearInterval(interval)
  }, [rotationPaused, activeCategory])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (activeCategory && !dialog.open) dialog.showModal()
    if (!activeCategory && dialog.open) dialog.close()
  }, [activeCategory])

  const openCategory = (category: CategoryKey) => setActiveCategory(category)
  const selectedCategory = activeCategory ? categories[activeCategory] : null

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
      <button className={`showcase-feature${featuredSlide.categoryKey === 'documentary' ? ' showcase-feature-documentary' : ''}`} type="button" onClick={() => openCategory(featuredSlide.categoryKey)} aria-label={`En savoir plus : ${featuredSlide.title}`} aria-live="off">
        <Image key={featuredSlide.categoryKey} src={featuredSlide.image} alt="" fill priority sizes="(max-width: 640px) 90vw, 480px" className={`showcase-feature-image${featuredSlide.categoryKey === 'documentary' ? ' showcase-feature-image-documentary' : ''}`} />
        <span className="showcase-feature-shade" />
        <span className="showcase-feature-copy" key={featuredSlide.categoryKey}>
          <span className="showcase-tag">{featuredSlide.tag}</span>
          <span className="showcase-feature-title">{featuredSlide.title}</span>
          <span className="showcase-play"><CirclePlay size={18} /> Découvrir les offres</span>
        </span>
        <span className="showcase-quality">HD</span>
      </button>
      <div className="poster-shelf" aria-label="Séries, sport et documentaires à découvrir">
        {posters.map((poster) => (
          <button className="poster-card" key={poster.title} type="button" onClick={() => openCategory(poster.categoryKey)} aria-label={`En savoir plus sur ${poster.title}, ${poster.category}`}>
            <span className={`poster-image-wrap${poster.categoryKey === 'documentary' ? ' poster-image-wrap-documentary' : poster.categoryKey === 'series' ? ' poster-image-wrap-series' : ''}`}>
              <Image src={poster.image} alt="" fill sizes="(max-width: 640px) 28vw, 150px" />
              <span className="poster-open" aria-hidden="true"><ArrowUpRight size={13} /></span>
            </span>
            <span className="poster-category">{poster.category}</span>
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
              <span className="showcase-dialog-art"><Image src={selectedCategory.image} alt={selectedCategory.imageAlt} fill sizes="88px" /></span>
              <div>
                <span className="showcase-dialog-eyebrow">{selectedCategory.eyebrow}</span>
                <h2 id="showcase-dialog-title">{selectedCategory.title}</h2>
              </div>
            </div>
            <p id="showcase-dialog-description">{selectedCategory.description}</p>
            <div className="showcase-dialog-actions">
              <a className="button button-cyan" href="#offers" onClick={() => dialogRef.current?.close()}>Voir les plans disponibles <ArrowRight size={16} /></a>
              <span className="showcase-dialog-hint">
                {selectedCategory.sourceUrl ? (
                  <>
                    Photo : <a href={selectedCategory.sourceUrl} target="_blank" rel="noreferrer">funnydae / Wikimedia Commons</a> · <a href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noreferrer">CC BY 2.0</a> · image recadrée.
                  </>
                ) : 'Les options dépendent du plan choisi.'}
              </span>
            </div>
          </div>
        )}
      </dialog>
    </section>
  )
}
