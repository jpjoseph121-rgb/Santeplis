import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { createCaregiver } from "@/lib/actions";

export default async function NewCaregiverPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "OWNER") redirect("/nurse/caregivers");

  return (
    <main className="p-4 sm:p-8 max-w-2xl">
      <h1 className="text-2xl font-semibold">Ajouter un soignant</h1>
      <p className="text-sm text-gray-500 mt-1">
        Vérifiez le diplôme et la licence avant de créer le compte — c'est cette vérification que la famille à
        l'étranger verra affichée sur le portail famille.
      </p>

      <form action={createCaregiver} encType="multipart/form-data" className="mt-6 space-y-5">
        <section className="rounded-xl border border-gray-200 bg-white p-5 space-y-3">
          <h2 className="font-semibold text-sm">Identité et accès</h2>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Nom complet" name="name" required placeholder="ex. Farah Louis, RN" />
            <Field label="Téléphone" name="phone" placeholder="+509-3xxx-xxxx" />
            <Field label="Courriel" name="email" type="email" required placeholder="farah@santeplis.ht" />
            <Field label="Mot de passe initial" name="password" placeholder="demo1234 par défaut" />
            <Field
              label="Numéro de Carte d'Identification Nationale (CIN)"
              name="cin"
              placeholder="ex. 03-01-01-1992-09-00789"
            />
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-5 space-y-3">
          <h2 className="font-semibold text-sm">Diplôme et licence</h2>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Titre du diplôme" name="credentialTitle" defaultValue="Infirmière Diplômée d'État (IDE)" />
            <Field label="École / faculté" name="school" required placeholder="ex. Faculté des Sciences Infirmières de Léogâne" />
            <Field label="Année de graduation" name="graduationYear" type="number" required placeholder="2018" />
            <Field label="N° de licence professionnelle" name="licenseNumber" required placeholder="MSPP-IDE-2018-xxxxx" />
            <Field label="Années d'expérience" name="yearsExperience" type="number" placeholder="5" />
            <Field label="Langues (séparées par des virgules)" name="languages" defaultValue="Créole haïtien, Français" />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-600">Courte biographie</label>
            <textarea
              name="bio"
              rows={3}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              placeholder="Parcours, spécialités, expérience pertinente…"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-600">Photo (optionnel)</label>
              <input type="file" name="photo" accept="image/*" className="mt-1 text-sm block" />
              <p className="text-[11px] text-gray-400 mt-1">
                Si aucune photo n'est fournie, un avatar générique avec les initiales sera généré.
              </p>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600">Copie du diplôme (optionnel)</label>
              <input type="file" name="diploma" accept="image/*,.pdf" className="mt-1 text-sm block" />
              <p className="text-[11px] text-gray-400 mt-1">
                Si aucun fichier n'est fourni, un certificat de démonstration sera généré à partir des champs
                ci-dessus.
              </p>
            </div>
          </div>
        </section>

        <button className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600">
          Créer le compte du soignant
        </button>
      </form>
    </main>
  );
}

function Field({
  label,
  name,
  type = "text",
  required,
  placeholder,
  defaultValue,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
  defaultValue?: string;
}) {
  return (
    <div>
      <label className="text-xs font-medium text-gray-600">{label}</label>
      <input
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
        defaultValue={defaultValue}
        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
      />
    </div>
  );
}
