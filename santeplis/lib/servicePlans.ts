import type { ServicePlanTier } from "./types";

// Single source of truth for plan pricing and content, so the public service page, the patient
// pages, and the create-patient form can never drift out of sync with each other.
export const PLAN_PRICING: Record<ServicePlanTier, number> = {
  GOLD: 50,
  PLATINUM: 100,
};

export const PLAN_LABELS: Record<ServicePlanTier, string> = {
  GOLD: "Forfait Or",
  PLATINUM: "Forfait Platine",
};

// Deliberately generic — no specific institution is named (per Santeplis policy, the partner
// hospital isn't publicized by name in marketing material). Reads naturally both as a heading
// ("Demande d'admission accélérée — notre hôpital partenaire de renom") and inline ("un partenariat
// avec notre hôpital partenaire de renom").
export const HOSPITAL_PARTNER_NAME = "notre hôpital partenaire de renom";

export interface PlanFeature {
  title: string;
  detail: string;
}

// Shared between both tiers; each tier prepends its own visit-frequency feature (see GOLD_FEATURES /
// PLATINUM_FEATURES below) so the two plans never accidentally show the same visit-frequency wording.
const SHARED_FEATURES: PlanFeature[] = [
  {
    title: "Soignant diplômé et vérifié",
    detail: "Photo, diplôme, licence professionnelle et années d'expérience visibles sur le portail famille.",
  },
  {
    title: "Suivi clinique complet à chaque visite",
    detail: "Signes vitaux, observance des médicaments, soins préventifs — horodatés et consultables à tout moment.",
  },
  {
    title: "Rapport bihebdomadaire",
    detail: "Envoyé par courriel et/ou WhatsApp à la famille, où qu'elle se trouve.",
  },
  {
    title: "Messagerie sécurisée avec le soignant",
    detail: "Supervisée par une conseillère Santeplis pour la qualité et la tranquillité d'esprit.",
  },
];

export const GOLD_FEATURES: PlanFeature[] = [
  {
    title: "Visites à domicile deux fois par semaine",
    detail: "Un soignant vérifié se déplace chez le patient selon un calendrier régulier, dans la limite de deux visites par semaine.",
  },
  ...SHARED_FEATURES,
  {
    title: "Fournitures Santeplis à l'usage",
    detail: "Si le patient n'a pas ses propres fournitures, l'entrepôt Santeplis les fournit et les facture séparément.",
  },
];

export const PLATINUM_EXTRA_FEATURES: PlanFeature[] = [
  {
    title: `Partenariat avec ${HOSPITAL_PARTNER_NAME}`,
    detail: "Le soignant peut demander une admission accélérée directement depuis la visite en cas d'urgence.",
  },
  {
    title: "Ligne d'urgence 24 heures sur 24, 7 jours sur 7",
    detail: "Une conseillère ou un soignant de garde répond à tout moment — pas seulement pendant les visites programmées.",
  },
  {
    title: "Fournitures Santeplis gratuites, y compris en cas d'urgence",
    detail:
      "Aucune facturation pour les fournitures utilisées pendant les visites régulières, ni pour celles utilisées afin de stabiliser le patient avant son admission à l'hôpital partenaire. Les frais facturés par l'hôpital une fois le patient admis demeurent entièrement à la charge de la famille.",
  },
  {
    title: "Délai de réponse prioritaire",
    detail: "Traitement en priorité de toute plainte ou situation non planifiée entre deux visites.",
  },
];

export const PLATINUM_FEATURES: PlanFeature[] = [
  {
    title: "Visites à domicile à fréquence adaptée",
    detail: "La fréquence des visites est ajustée aux besoins du patient — sans la limite de deux par semaine du Forfait Or.",
  },
  ...SHARED_FEATURES,
  ...PLATINUM_EXTRA_FEATURES,
];

// The "assess & propose" piece of the request — enhancement ideas grounded in real-world analogues
// (hospital-at-home command centers, PERS/medical-alert wearables, concierge-medicine partnerships)
// rather than generic filler. Shown on the service page as a transparent product roadmap.
export interface EnhancementIdea {
  title: string;
  detail: string;
  tier: "GOLD" | "PLATINUM" | "BOTH";
}

export const ENHANCEMENT_IDEAS: EnhancementIdea[] = [
  {
    title: "Bouton d'alerte portable avec détection de chute et géolocalisation",
    detail:
      "Un pendentif ou une montre connectée relié directement à la ligne d'urgence Platine — sur le modèle des systèmes d'alerte médicale personnels (PERS) nord-américains.",
    tier: "PLATINUM",
  },
  {
    title: "Centre d'appel Santeplis mutualisé, plutôt qu'un soignant de garde isolé",
    detail:
      "Un poste de coordination partagé entre plusieurs soignants, à l'image des \"command centers\" utilisés par les programmes d'hospitalisation à domicile — plus soutenable à mesure que Santeplis grandit.",
    tier: "PLATINUM",
  },
  {
    title: "Appareils de télésurveillance entre les visites",
    detail:
      "Tensiomètre et glucomètre connectés qui transmettent les données entre deux visites, pour repérer une dégradation avant qu'elle devienne une urgence.",
    tier: "PLATINUM",
  },
  {
    title: "Accord de lit prioritaire formalisé avec l'hôpital partenaire",
    detail: "Un délai d'admission maximal garanti par contrat, plutôt qu'un simple accord informel.",
    tier: "PLATINUM",
  },
  {
    title: "Premier mois d'essai ou garantie de satisfaction",
    detail: "Réduit la friction à l'adoption du forfait Or pour une famille qui hésite encore à s'engager.",
    tier: "GOLD",
  },
  {
    title: "Abonnement annuel prépayé à tarif réduit",
    detail: "Améliore la trésorerie de Santeplis et la fidélisation, en échange d'une petite remise pour la famille.",
    tier: "BOTH",
  },
  {
    title: "Programme de parrainage entre familles de la diaspora",
    detail: "S'appuie sur la confiance déjà établie entre familles pour faire croître la base de patients à moindre coût.",
    tier: "BOTH",
  },
  {
    title: "Tableau de bord public des délais de réponse et des résultats",
    detail: "Un prolongement transparent du journal d'audit déjà en place, pour appuyer la confiance des familles à l'étranger.",
    tier: "BOTH",
  },
  {
    title: "Notification en temps réel du début et de la fin de chaque visite",
    detail: "Réutilise l'infrastructure courriel/WhatsApp existante pour rassurer la famille au moment même de la visite.",
    tier: "BOTH",
  },
];
