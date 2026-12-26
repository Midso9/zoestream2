import type { Metadata } from 'next'
import { LegalDocument } from '@/components/legal-document'

export const metadata: Metadata = {
  title: 'Politique de confidentialité — Zoe Stream',
  description: 'Comment Zoe Stream utilise et protège les informations personnelles liées au compte et aux commandes.',
}

export default function PrivacyPage() {
  return (
    <LegalDocument title="Politique de confidentialité">
      <section>
        <h2>Responsable du traitement</h2>
        <p>Le service Zoe Stream traite les données nécessaires à la gestion des comptes, commandes et demandes d’assistance. Contact pour toute question relative aux données : <a href="mailto:contact@zoestream.fr">contact@zoestream.fr</a>. L’identité juridique complète de l’entité responsable doit être ajoutée par l’éditeur.</p>
      </section>
      <section>
        <h2>Données utilisées</h2>
        <ul>
          <li>Compte : adresse e-mail, nom affiché et données techniques de session.</li>
          <li>Commandes : offre choisie, montant, état de paiement et références nécessaires au suivi et au support.</li>
          <li>Assistance : informations que vous choisissez de transmettre dans vos échanges avec l’équipe.</li>
        </ul>
        <p>Les coordonnées complètes de carte sont saisies auprès de Stripe et ne sont pas stockées par Zoe Stream. Le site reçoit les références et états nécessaires au traitement de la commande.</p>
      </section>
      <section>
        <h2>Pourquoi et sur quelle base</h2>
        <p>Les données sont utilisées pour créer et sécuriser votre compte, traiter le paiement et la commande, préparer l’accès, répondre aux demandes d’assistance et prévenir les abus. Les traitements nécessaires à la commande reposent sur son exécution; les obligations comptables et de sécurité reposent sur les obligations légales applicables et l’intérêt légitime du service.</p>
      </section>
      <section>
        <h2>Prestataires et conservation</h2>
        <p>Le service s’appuie sur Supabase pour l’authentification et les données, Stripe pour les paiements, et Vercel pour l’hébergement et la distribution du site. Ces prestataires traitent les données nécessaires à leurs fonctions. Les données sont conservées pendant la durée nécessaire à la gestion du compte, des commandes, de l’assistance et des obligations légales applicables, puis supprimées ou archivées conformément à ces obligations.</p>
      </section>
      <section>
        <h2>Vos droits</h2>
        <p>Selon la réglementation applicable, vous pouvez demander l’accès, la rectification ou l’effacement de vos données, la limitation ou l’opposition à certains traitements, ainsi que la portabilité lorsque ce droit s’applique. Écrivez à <a href="mailto:contact@zoestream.fr">contact@zoestream.fr</a> depuis l’adresse associée à votre compte. Vous pouvez également saisir l’autorité de protection des données compétente.</p>
      </section>
      <section>
        <h2>Cookies et sécurité</h2>
        <p>Les cookies nécessaires à l’authentification et au maintien de la session sont utilisés pour fournir les fonctions du compte. Des mesures techniques et organisationnelles sont mises en œuvre pour protéger les données. Ne partagez pas votre mot de passe et contactez-nous si vous constatez une activité inhabituelle.</p>
      </section>
      <section>
        <h2>Mise à jour</h2>
        <p>Cette politique peut évoluer pour refléter les changements du service ou des obligations applicables. La date de mise à jour apparaît en haut de la page.</p>
      </section>
    </LegalDocument>
  )
}
