import type { Metadata } from 'next'
import { LegalDocument } from '@/components/legal-document'

export const metadata: Metadata = {
  title: 'Mentions légales et conditions — Zoe Stream',
  description: 'Mentions légales et conditions d’utilisation de Zoe Stream.',
}

export default function LegalPage() {
  return (
    <LegalDocument title="Mentions légales et conditions d’utilisation">
      <section>
        <h2>Éditeur du service</h2>
        <p>Zoe Stream — contact : <a href="mailto:contact@zoestream.fr">contact@zoestream.fr</a>.</p>
        <p>Les coordonnées légales complètes de l’entité qui exploite le service (dénomination sociale, forme juridique, adresse et numéro d’immatriculation) ne figurent pas dans les informations du projet et doivent être ajoutées par l’éditeur.</p>
      </section>
      <section>
        <h2>Le service</h2>
        <p>Zoe Stream présente des offres d’accès dont la durée, le prix et les caractéristiques sont indiqués avant la commande. L’accès est préparé par l’équipe après confirmation du paiement; il n’est pas délivré automatiquement au moment du paiement. La disponibilité des contenus et appareils dépend des offres et fournisseurs concernés.</p>
      </section>
      <section>
        <h2>Compte et commandes</h2>
        <p>La création d’un compte permet de suivre ses commandes et d’échanger avec l’assistance. Chaque client est responsable de la confidentialité de ses identifiants et de l’exactitude des informations communiquées.</p>
        <p>Les offres affichées sont des paiements ponctuels pour la durée indiquée; aucune reconduction automatique n’est annoncée sur le site. Le prix total est présenté avant la validation du paiement. Les paiements sont traités par Stripe. Une commande n’est confirmée qu’après réception et vérification de l’événement de paiement.</p>
      </section>
      <section>
        <h2>Annulation et assistance</h2>
        <p>Si le paiement est interrompu, la commande n’est pas débitée. Pour toute question sur une commande, un accès ou une demande de remboursement, contactez l’assistance à l’adresse ci-dessus. Les droits impératifs du consommateur prévus par la réglementation applicable restent inchangés.</p>
      </section>
      <section>
        <h2>Responsabilité et propriété intellectuelle</h2>
        <p>Les marques, textes et éléments graphiques du site ne peuvent être réutilisés sans autorisation. Les contenus accessibles et leur disponibilité relèvent des offres souscrites auprès des fournisseurs concernés. L’utilisateur s’engage à utiliser le service conformément aux lois applicables et aux droits des titulaires de contenus.</p>
      </section>
      <section>
        <h2>Contact</h2>
        <p>Pour une question sur ces conditions ou le fonctionnement du service : <a href="mailto:contact@zoestream.fr">contact@zoestream.fr</a>.</p>
      </section>
    </LegalDocument>
  )
}
