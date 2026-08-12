import type { InventoryCategory } from "./types";

/**
 * The Santeplis stock-room catalog: refined and reorganized from the initial list into groups that
 * match how a home-visit nurse actually packs and uses a bag, with a few clinically-important gaps
 * filled in (a pulse oximeter — the checklist already records SpO2, but nothing to measure it with;
 * a sharps container and biohazard bags — needle/waste disposal is a safety and, in many
 * jurisdictions, a legal requirement that's easy to overlook; disinfectant wipes — for cleaning
 * reusable equipment like the BP cuff and stethoscope between patients).
 *
 * `durable: true` marks reusable equipment that lives in the caregiver's bag and is tracked for
 * accountability, but is never "used up" or billed per visit (a stethoscope, a BP monitor). `durable:
 * false` marks consumables that get decremented and billed to the patient's family when used because
 * the patient didn't have their own supply (gloves, gauze, a syringe).
 *
 * `unitCost` is a placeholder, demo-reasonable USD estimate — the advisor should adjust these to
 * match actual supplier pricing in Jacmel/Port-au-Prince before relying on them for real billing.
 */

export interface CatalogItem {
  id: string;
  name: string;
  category: InventoryCategory;
  unit: string;
  unitCost: number;
  durable: boolean;
  reorderThreshold: number;
  initialCentralQty: number;
}

export const CATEGORY_LABELS: Record<InventoryCategory, string> = {
  DIAGNOSTIC: "Équipement diagnostique",
  PPE: "Équipement de protection individuelle",
  HYGIENE_ANTISEPSIS: "Hygiène des mains et antisepsie",
  WOUND_CARE: "Soins de plaies et pansements",
  SOLUTIONS: "Solutions et irrigation",
  INJECTION: "Injection et prélèvement",
  MEDICATION_MGMT: "Gestion des médicaments",
  SAFETY_WASTE: "Sécurité et élimination des déchets",
};

export const CATEGORY_ORDER: InventoryCategory[] = [
  "DIAGNOSTIC",
  "PPE",
  "HYGIENE_ANTISEPSIS",
  "WOUND_CARE",
  "SOLUTIONS",
  "INJECTION",
  "MEDICATION_MGMT",
  "SAFETY_WASTE",
];

export const INVENTORY_CATALOG: CatalogItem[] = [
  // ---------- Diagnostic & monitoring equipment (reusable, carried by the caregiver) ----------
  { id: "stethoscope", name: "Stéthoscope", category: "DIAGNOSTIC", unit: "unité", unitCost: 0, durable: true, reorderThreshold: 1, initialCentralQty: 4 },
  { id: "bp-monitor", name: "Tensiomètre (brassard à tension artérielle)", category: "DIAGNOSTIC", unit: "unité", unitCost: 0, durable: true, reorderThreshold: 1, initialCentralQty: 4 },
  { id: "thermometer", name: "Thermomètre digital", category: "DIAGNOSTIC", unit: "unité", unitCost: 0, durable: true, reorderThreshold: 1, initialCentralQty: 4 },
  { id: "thermometer-covers", name: "Housses de thermomètre (protège-embout)", category: "DIAGNOSTIC", unit: "unité", unitCost: 0.05, durable: false, reorderThreshold: 50, initialCentralQty: 400 },
  { id: "pulse-oximeter", name: "Oxymètre de pouls (SpO2)", category: "DIAGNOSTIC", unit: "unité", unitCost: 0, durable: true, reorderThreshold: 1, initialCentralQty: 4 },
  { id: "glucometer", name: "Glucomètre", category: "DIAGNOSTIC", unit: "unité", unitCost: 0, durable: true, reorderThreshold: 1, initialCentralQty: 4 },
  { id: "glucometer-lancets", name: "Lancettes pour glucomètre (piqûre digitale)", category: "DIAGNOSTIC", unit: "unité", unitCost: 0.10, durable: false, reorderThreshold: 50, initialCentralQty: 300 },
  { id: "glucose-strips", name: "Bandelettes réactives de glycémie", category: "DIAGNOSTIC", unit: "unité", unitCost: 0.35, durable: false, reorderThreshold: 50, initialCentralQty: 300 },
  { id: "flashlight", name: "Lampe de poche / stylo-lampe d'examen", category: "DIAGNOSTIC", unit: "unité", unitCost: 0, durable: true, reorderThreshold: 1, initialCentralQty: 4 },
  { id: "tongue-depressors", name: "Abaisse-langues", category: "DIAGNOSTIC", unit: "unité", unitCost: 0.03, durable: false, reorderThreshold: 50, initialCentralQty: 300 },
  { id: "tape-measure", name: "Mètre-ruban", category: "DIAGNOSTIC", unit: "unité", unitCost: 0, durable: true, reorderThreshold: 1, initialCentralQty: 4 },

  // ---------- Personal protective equipment ----------
  { id: "gloves", name: "Gants d'examen", category: "PPE", unit: "paire", unitCost: 0.10, durable: false, reorderThreshold: 100, initialCentralQty: 1000 },
  { id: "masks", name: "Masques chirurgicaux", category: "PPE", unit: "unité", unitCost: 0.15, durable: false, reorderThreshold: 50, initialCentralQty: 500 },
  { id: "aprons", name: "Tabliers jetables", category: "PPE", unit: "unité", unitCost: 0.50, durable: false, reorderThreshold: 20, initialCentralQty: 150 },
  { id: "gowns", name: "Blouses de protection", category: "PPE", unit: "unité", unitCost: 1.50, durable: false, reorderThreshold: 15, initialCentralQty: 80 },

  // ---------- Hand hygiene & antisepsis ----------
  { id: "hand-soap", name: "Savon à mains", category: "HYGIENE_ANTISEPSIS", unit: "flacon", unitCost: 2.50, durable: false, reorderThreshold: 5, initialCentralQty: 30 },
  { id: "alcohol-gel", name: "Gel hydroalcoolique", category: "HYGIENE_ANTISEPSIS", unit: "flacon", unitCost: 3.00, durable: false, reorderThreshold: 5, initialCentralQty: 30 },
  { id: "alcohol-pads", name: "Tampons alcoolisés", category: "HYGIENE_ANTISEPSIS", unit: "unité", unitCost: 0.03, durable: false, reorderThreshold: 100, initialCentralQty: 800 },
  { id: "alcohol-bottle", name: "Alcool isopropylique (flacon)", category: "HYGIENE_ANTISEPSIS", unit: "flacon", unitCost: 2.00, durable: false, reorderThreshold: 5, initialCentralQty: 25 },
  { id: "betadine-pads", name: "Compresses de Bétadine", category: "HYGIENE_ANTISEPSIS", unit: "unité", unitCost: 0.20, durable: false, reorderThreshold: 30, initialCentralQty: 150 },
  { id: "betadine-bottle", name: "Bétadine (flacon)", category: "HYGIENE_ANTISEPSIS", unit: "flacon", unitCost: 4.00, durable: false, reorderThreshold: 5, initialCentralQty: 20 },
  { id: "hydrogen-peroxide", name: "Peroxyde d'hydrogène (flacon)", category: "HYGIENE_ANTISEPSIS", unit: "flacon", unitCost: 2.50, durable: false, reorderThreshold: 5, initialCentralQty: 20 },
  { id: "disinfectant-wipes", name: "Lingettes désinfectantes (matériel réutilisable)", category: "HYGIENE_ANTISEPSIS", unit: "paquet", unitCost: 3.50, durable: false, reorderThreshold: 5, initialCentralQty: 25 },

  // ---------- Wound care & dressing ----------
  { id: "gauze", name: "Compresses de gaze stérile", category: "WOUND_CARE", unit: "paquet", unitCost: 0.75, durable: false, reorderThreshold: 20, initialCentralQty: 120 },
  { id: "bandage-rolls", name: "Rouleaux de bandage (Kling / Kerlix)", category: "WOUND_CARE", unit: "unité", unitCost: 1.20, durable: false, reorderThreshold: 15, initialCentralQty: 80 },
  { id: "elastic-bandages", name: "Bandages élastiques (type Ace)", category: "WOUND_CARE", unit: "unité", unitCost: 1.50, durable: false, reorderThreshold: 10, initialCentralQty: 60 },
  { id: "dressing-pads", name: "Compresses absorbantes (ABD)", category: "WOUND_CARE", unit: "unité", unitCost: 0.60, durable: false, reorderThreshold: 20, initialCentralQty: 100 },
  { id: "sterile-drapes", name: "Champs stériles", category: "WOUND_CARE", unit: "unité", unitCost: 1.00, durable: false, reorderThreshold: 15, initialCentralQty: 60 },
  { id: "suture-kits", name: "Kits de suture", category: "WOUND_CARE", unit: "unité", unitCost: 8.00, durable: false, reorderThreshold: 5, initialCentralQty: 20 },
  { id: "straight-scissors", name: "Ciseaux droits", category: "WOUND_CARE", unit: "unité", unitCost: 0, durable: true, reorderThreshold: 1, initialCentralQty: 4 },
  { id: "bandage-scissors", name: "Ciseaux à bandage", category: "WOUND_CARE", unit: "unité", unitCost: 0, durable: true, reorderThreshold: 1, initialCentralQty: 4 },
  { id: "tweezers", name: "Pinces (précelles)", category: "WOUND_CARE", unit: "unité", unitCost: 0, durable: true, reorderThreshold: 1, initialCentralQty: 4 },
  { id: "irrigation-trays", name: "Plateaux d'irrigation", category: "WOUND_CARE", unit: "unité", unitCost: 2.50, durable: false, reorderThreshold: 5, initialCentralQty: 25 },
  { id: "tourniquets", name: "Garrots", category: "WOUND_CARE", unit: "unité", unitCost: 0, durable: true, reorderThreshold: 1, initialCentralQty: 4 },

  // ---------- Solutions & irrigation ----------
  { id: "sterile-saline", name: "Sérum physiologique stérile (solution saline)", category: "SOLUTIONS", unit: "flacon", unitCost: 1.80, durable: false, reorderThreshold: 10, initialCentralQty: 50 },
  { id: "sterile-water", name: "Eau stérile", category: "SOLUTIONS", unit: "flacon", unitCost: 1.50, durable: false, reorderThreshold: 10, initialCentralQty: 50 },
  { id: "dakins-solution", name: "Solution de Dakin", category: "SOLUTIONS", unit: "flacon", unitCost: 3.50, durable: false, reorderThreshold: 5, initialCentralQty: 20 },
  { id: "acetic-acid", name: "Solution d'acide acétique", category: "SOLUTIONS", unit: "flacon", unitCost: 3.00, durable: false, reorderThreshold: 5, initialCentralQty: 20 },

  // ---------- Injection & specimen supplies ----------
  { id: "syringes", name: "Seringues", category: "INJECTION", unit: "unité", unitCost: 0.25, durable: false, reorderThreshold: 50, initialCentralQty: 300 },
  { id: "needles", name: "Aiguilles", category: "INJECTION", unit: "unité", unitCost: 0.15, durable: false, reorderThreshold: 50, initialCentralQty: 300 },
  { id: "sterile-qtips", name: "Cotons-tiges stériles", category: "INJECTION", unit: "unité", unitCost: 0.05, durable: false, reorderThreshold: 50, initialCentralQty: 300 },

  // ---------- Medication management ----------
  { id: "medboxes", name: "Piluliers / boîtes à médicaments", category: "MEDICATION_MGMT", unit: "unité", unitCost: 2.00, durable: false, reorderThreshold: 5, initialCentralQty: 30 },

  // ---------- Safety & waste disposal ----------
  { id: "sharps-container", name: "Conteneur à objets tranchants (boîte à aiguilles)", category: "SAFETY_WASTE", unit: "unité", unitCost: 4.00, durable: false, reorderThreshold: 3, initialCentralQty: 15 },
  { id: "biohazard-bags", name: "Sacs à déchets biomédicaux", category: "SAFETY_WASTE", unit: "unité", unitCost: 0.20, durable: false, reorderThreshold: 30, initialCentralQty: 150 },
];
