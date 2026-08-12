import { createPatient } from "@/lib/actions";
import { PLAN_PRICING, PLAN_LABELS } from "@/lib/servicePlans";

export default function NewPatientPage() {
  return (
    <main className="p-4 sm:p-8 max-w-2xl">
      <h1 className="text-2xl font-semibold">Ajouter un patient</h1>
      <p className="text-sm text-gray-500 mt-1">
        Créez le dossier du patient et son plan de soins. La liste de vérification affichée pendant les visites
        s'adaptera à ce que vous activez ici.
      </p>

      <form action={createPatient} className="mt-6 space-y-5 bg-white border border-gray-200 rounded-xl p-6">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Nom complet" name="fullName" required />
          <Field label="Date de naissance" name="dob" type="date" required />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Adresse" name="address" required />
          <Field label="Ville" name="town" required defaultValue="Jacmel" />
        </div>
        <Field
          label="Numéro de Carte d'Identification Nationale (CIN)"
          name="cin"
          placeholder="ex. 07-12-01-1943-02-00456"
        />
        <Field label="Conditions (séparées par des virgules)" name="conditions" placeholder="Hypertension, diabète" />

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Forfait de soins</label>
          <select name="servicePlan" defaultValue="GOLD" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
            <option value="GOLD">{PLAN_LABELS.GOLD} — {PLAN_PRICING.GOLD} $/mois</option>
            <option value="PLATINUM">{PLAN_LABELS.PLATINUM} — {PLAN_PRICING.PLATINUM} $/mois</option>
          </select>
          <p className="text-xs text-gray-400 mt-1">
            Les frais mensuels sont fixés automatiquement selon le forfait choisi. Voir{" "}
            <a href="/services" target="_blank" rel="noopener noreferrer" className="text-brand-700 hover:underline">
              la page des forfaits
            </a>{" "}
            pour le détail des deux offres.
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Plan de soins — éléments à suivre dans la liste de vérification
          </label>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <Checkbox name="trackBP" label="Tension artérielle" defaultChecked />
            <Checkbox name="trackGlucose" label="Glycémie" />
            <Checkbox name="trackWound" label="Soins de plaie" />
            <Checkbox name="trackWeight" label="Poids" defaultChecked />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Alerte si tension systolique au-dessus de" name="bpSystolicMax" type="number" defaultValue="150" />
          <Field label="Alerte si tension diastolique au-dessus de" name="bpDiastolicMax" type="number" defaultValue="95" />
          <Field label="Alerte si glycémie au-dessus de" name="glucoseMax" type="number" defaultValue="180" />
          <Field label="Alerte si glycémie en dessous de" name="glucoseMin" type="number" defaultValue="70" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Contact d'urgence" name="emergencyContact" placeholder="Clinique ou hôpital local" />
          <Field label="Téléphone d'urgence" name="emergencyPhone" />
        </div>

        <button className="rounded-lg bg-brand-500 px-4 py-2.5 text-white font-medium hover:bg-brand-600 w-full">
          Créer le patient
        </button>
      </form>
    </main>
  );
}

function Field(props: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
  defaultValue?: string;
  step?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{props.label}</label>
      <input
        name={props.name}
        type={props.type || "text"}
        required={props.required}
        placeholder={props.placeholder}
        defaultValue={props.defaultValue}
        step={props.step}
        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
      />
    </div>
  );
}

function Checkbox({ name, label, defaultChecked }: { name: string; label: string; defaultChecked?: boolean }) {
  return (
    <label className="flex items-center gap-2">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="rounded border-gray-300" />
      {label}
    </label>
  );
}
