// Generates a placeholder avatar and a placeholder diploma/certificate as inline SVG when the
// advisor doesn't upload a real photo or a scanned diploma while onboarding a new caregiver. This
// keeps the "add a caregiver" flow usable in the demo without forcing a file upload, while still
// accepting a real photo/diploma file when one is provided (see actions.ts).

const PALETTE = ["#0f9d68", "#0a6644", "#0c7f54", "#146c50"];

function initialsOf(name: string): string {
  const parts = name
    .replace(/,.*$/, "") // drop trailing ", RN" style suffixes
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const first = parts[0]?.[0] || "?";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

function colorFor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return PALETTE[hash % PALETTE.length];
}

export function generateAvatarSvg(name: string): string {
  const initials = initialsOf(name);
  const color = colorFor(name);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <circle cx="100" cy="100" r="100" fill="${color}"/>
  <text x="100" y="122" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="72" fill="#ffffff" font-weight="600">${initials}</text>
</svg>
`;
}

export function generateDiplomaSvg(params: {
  name: string;
  school: string;
  graduationYear: number;
  licenseNumber: string;
  yearsExperience: number;
  credentialTitle: string;
}): string {
  const { name, school, graduationYear, licenseNumber, yearsExperience, credentialTitle } = params;
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 850 620">
  <rect width="850" height="620" fill="#fdfbf5"/>
  <rect x="18" y="18" width="814" height="584" fill="none" stroke="#0f9d68" stroke-width="4"/>
  <rect x="30" y="30" width="790" height="560" fill="none" stroke="#0a6644" stroke-width="1"/>

  <text x="425" y="90" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="16" letter-spacing="3" fill="#0a6644">RÉPUBLIQUE D'HAÏTI — MINISTÈRE DE LA SANTÉ PUBLIQUE ET DE LA POPULATION</text>

  <text x="425" y="150" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="30" fill="#111827" font-weight="700">${esc(credentialTitle.toUpperCase())}</text>
  <line x1="290" y1="170" x2="560" y2="170" stroke="#0f9d68" stroke-width="2"/>

  <text x="425" y="230" text-anchor="middle" font-family="Georgia, serif" font-size="16" fill="#374151">Ce diplôme est décerné à</text>
  <text x="425" y="278" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="34" fill="#0a6644" font-weight="700">${esc(name)}</text>

  <text x="425" y="322" text-anchor="middle" font-family="Georgia, serif" font-size="16" fill="#374151">ayant satisfait à toutes les exigences académiques et cliniques du programme</text>
  <text x="425" y="352" text-anchor="middle" font-family="Georgia, serif" font-size="18" fill="#111827" font-weight="600">${esc(school)}</text>
  <text x="425" y="382" text-anchor="middle" font-family="Georgia, serif" font-size="16" fill="#374151">promotion ${graduationYear}</text>

  <text x="120" y="460" font-family="Georgia, serif" font-size="14" fill="#374151">N° de licence professionnelle :</text>
  <text x="120" y="484" font-family="Georgia, serif" font-size="16" fill="#111827" font-weight="600">${esc(licenseNumber)}</text>

  <text x="580" y="460" font-family="Georgia, serif" font-size="14" fill="#374151">Années d'expérience :</text>
  <text x="580" y="484" font-family="Georgia, serif" font-size="16" fill="#111827" font-weight="600">${yearsExperience} ans</text>

  <line x1="120" y1="540" x2="320" y2="540" stroke="#9ca3af" stroke-width="1"/>
  <text x="120" y="560" font-family="Georgia, serif" font-size="12" fill="#6b7280">Doyen(ne) de la Faculté</text>

  <circle cx="700" cy="510" r="42" fill="none" stroke="#0f9d68" stroke-width="2"/>
  <circle cx="700" cy="510" r="34" fill="none" stroke="#0f9d68" stroke-width="1"/>
  <text x="700" y="506" text-anchor="middle" font-family="Georgia, serif" font-size="10" fill="#0a6644">SCEAU</text>
  <text x="700" y="520" text-anchor="middle" font-family="Georgia, serif" font-size="10" fill="#0a6644">OFFICIEL</text>

  <text x="425" y="600" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#9ca3af">Document généré automatiquement — Santeplis · à remplacer par une copie scannée réelle lors de l'intégration</text>
</svg>
`;
}
