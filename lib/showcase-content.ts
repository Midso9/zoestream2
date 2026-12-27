export const SHOWCASE_BUCKET = 'zoe-showcase'
export const SHOWCASE_CONFIG_PATH = 'showcase-content.json'
export const SHOWCASE_SLOTS = ['left', 'center', 'right'] as const

export type ShowcaseSlot = (typeof SHOWCASE_SLOTS)[number]
export type ShowcaseMediaType = 'image' | 'video'
export type ShowcaseMediaFit = 'cover' | 'contain'

export type ShowcaseItem = {
  slot: ShowcaseSlot
  title: string
  featuredTitle: string
  label: string
  description: string
  mediaUrl: string
  mediaType: ShowcaseMediaType
  mediaFit: ShowcaseMediaFit
  imageAlt: string
  featuredOrder: number
}

export const DEFAULT_SHOWCASE_ITEMS: ShowcaseItem[] = [
  {
    slot: 'left',
    title: 'Power',
    featuredTitle: 'Entrez dans l’univers de Power.',
    label: 'SÉRIE · DRAME CRIMINEL',
    description: 'Retrouvez des films et des séries comme Power, ainsi que d’autres histoires à découvrir. Choisissez un plan ci-dessous pour connaître les options d’accès.',
    mediaUrl: '/posters/power-backdrop.jpg',
    mediaType: 'image',
    mediaFit: 'cover',
    imageAlt: 'Visuel de la série Power avec James St. Patrick dans un décor nocturne.',
    featuredOrder: 2,
  },
  {
    slot: 'center',
    title: 'Finale de la LDC',
    featuredTitle: 'Vivez les grands moments.',
    label: 'SPORT · EN DIRECT',
    description: 'Vivez les grands rendez-vous du football, dont la finale de la Ligue des champions, selon les contenus disponibles avec votre offre.',
    mediaUrl: '/posters/champions-league-final.jpg',
    mediaType: 'image',
    mediaFit: 'cover',
    imageAlt: 'Andrés Iniesta lors de la finale de la Ligue des champions 2009.',
    featuredOrder: 1,
  },
  {
    slot: 'right',
    title: 'Koba LaD',
    featuredTitle: 'Découvrez son histoire.',
    label: 'DOCUMENTAIRE',
    description: 'Découvrez le documentaire consacré à Koba LaD et d’autres portraits musicaux proposés dans le catalogue de votre offre.',
    mediaUrl: '/posters/koba-demain-jarrete.jpg',
    mediaType: 'image',
    mediaFit: 'contain',
    imageAlt: 'Affiche du documentaire Koba LaD : Demain j’arrête.',
    featuredOrder: 3,
  },
]
