import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import { v4 as uuid } from "uuid";
import type {
  DB,
  User,
  Patient,
  Visit,
  VisitNote,
  Invoice,
  Report,
  FamilyLink,
  Message,
  MedicationSchedule,
  Photo,
  CaregiverProfile,
  CaregiverTimeOff,
  InventoryItem,
  CaregiverStockItem,
  StockTransaction,
  SupplyUsage,
  BillingAccount,
  PaymentMethod,
  HospitalAdmissionRequest,
  FeedbackEntry,
} from "./types";
import { INVENTORY_CATALOG } from "./inventoryCatalog";
import { HOSPITAL_PARTNER_NAME } from "./servicePlans";

const DB_PATH = path.join(process.cwd(), "data", "db.json");

// Bump this whenever the shape of VisitNote/Patient/etc. changes so demo installs auto-reseed
// instead of crashing on missing fields from an older schema.
const CURRENT_SCHEMA_VERSION = 12;

function daysAgo(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}
function daysFromNow(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
}
function iso(d: Date): string {
  return d.toISOString();
}

function buildSeed(): DB {
  const passwordHash = bcrypt.hashSync("demo1234", 8);

  const nurse: User = {
    id: "nurse-marjorie",
    email: "marjorie@santeplis.ht",
    passwordHash,
    role: "NURSE",
    name: "Marjorie Pierre, RN",
    locale: "fr",
    phone: "+509-3456-7890",
    createdAt: iso(daysAgo(200)),
  };

  const nurse2: User = {
    id: "nurse-roseline",
    email: "roseline@santeplis.ht",
    passwordHash,
    role: "NURSE",
    name: "Rose-Line Alexandre, RN",
    locale: "fr",
    phone: "+509-3478-2211",
    createdAt: iso(daysAgo(120)),
  };

  // The advisor is the Santeplis staff member who onboards families, verifies each nurse's
  // credentials, and assigns the caregiver to each patient — the accountable human behind the match.
  const advisor: User = {
    id: "advisor-nadine",
    email: "nadine@santeplis.ht",
    passwordHash,
    role: "OWNER",
    name: "Nadine Bellevue",
    locale: "fr",
    phone: "+509-3822-1190",
    createdAt: iso(daysAgo(210)),
  };

  const caregiverProfiles: CaregiverProfile[] = [
    {
      id: "cg-marjorie",
      userId: nurse.id,
      photoUrl: "/credentials/avatar-marjorie.svg",
      credentialTitle: "Infirmière Diplômée d'État (IDE)",
      licenseNumber: "MSPP-IDE-2010-04471",
      cin: "07-12-01-1985-04-01123",
      school: "Faculté des Sciences Infirmières de Léogâne",
      graduationYear: 2010,
      yearsExperience: 15,
      languages: ["Créole haïtien", "Français"],
      bio: "Marjorie exerce les soins infirmiers à domicile à Jacmel depuis plus de 12 ans, avec une expertise particulière en suivi de l'hypertension, du diabète et des maladies cardiaques chroniques chez les personnes âgées.",
      diplomaUrl: "/credentials/diploma-marjorie.svg",
      verifiedByUserId: advisor.id,
      verifiedAt: iso(daysAgo(198)),
    },
    {
      id: "cg-roseline",
      userId: nurse2.id,
      photoUrl: "/credentials/avatar-roseline.svg",
      credentialTitle: "Infirmière Diplômée d'État (IDE)",
      licenseNumber: "MSPP-IDE-2017-08823",
      cin: "03-01-01-1992-09-00789",
      school: "Université Notre-Dame d'Haïti — École des Sciences Infirmières",
      graduationYear: 2017,
      yearsExperience: 8,
      languages: ["Créole haïtien", "Français", "Anglais (notions)"],
      bio: "Rose-Line s'est jointe à Santeplis pour accompagner la croissance de l'équipe. Elle est spécialisée en soins de plaies et en insuffisance cardiaque, et a rejoint l'équipe de Jacmel après six ans en milieu hospitalier.",
      diplomaUrl: "/credentials/diploma-roseline.svg",
      verifiedByUserId: advisor.id,
      verifiedAt: iso(daysAgo(115)),
    },
  ];

  const caregiverTimeOff: CaregiverTimeOff[] = [
    {
      id: uuid(),
      userId: nurse.id,
      type: "VACATION",
      startDate: iso(daysAgo(60)),
      endDate: iso(daysAgo(56)),
      note: "Congé annuel — voyage en famille.",
      createdAt: iso(daysAgo(75)),
    },
    {
      id: uuid(),
      userId: nurse.id,
      type: "SICK",
      startDate: iso(daysAgo(20)),
      endDate: iso(daysAgo(19)),
      note: "Grippe.",
      createdAt: iso(daysAgo(20)),
    },
    {
      id: uuid(),
      userId: nurse2.id,
      type: "VACATION",
      startDate: iso(daysFromNow(10)),
      endDate: iso(daysFromNow(14)),
      note: "Congé approuvé — sera remplacée temporairement au besoin.",
      createdAt: iso(daysAgo(5)),
    },
  ];

  const famUsers: User[] = [
    {
      id: "fam-eugene",
      email: "eugene.remy@example.com",
      passwordHash,
      role: "FAMILY",
      name: "Eugene Remy",
      locale: "en",
      phone: "+1-305-555-0142",
      createdAt: iso(daysAgo(190)),
    },
    {
      id: "fam-nadege",
      email: "nadege.joseph@example.fr",
      passwordHash,
      role: "FAMILY",
      name: "Nadège Joseph",
      locale: "fr",
      phone: "+33-6-12-34-56-78",
      createdAt: iso(daysAgo(150)),
    },
    {
      id: "fam-carlos",
      email: "carlos.duval@example.cl",
      passwordHash,
      role: "FAMILY",
      name: "Carlos Duval",
      locale: "es",
      phone: "+56-9-8765-4321",
      createdAt: iso(daysAgo(90)),
    },
    // A second family member on Antoine's account — his daughter in Canada — so the demo can show
    // two family members sharing one patient's billing account, each with their own private
    // payment method, neither able to see the other's.
    {
      id: "fam-marise",
      email: "marise.remy@example.ca",
      passwordHash,
      role: "FAMILY",
      name: "Marise Remy",
      locale: "fr",
      phone: "+1-514-555-0198",
      createdAt: iso(daysAgo(170)),
    },
  ];

  const patients: Patient[] = [
    {
      id: "pat-antoine",
      fullName: "Antoine Remy",
      dob: "1943-02-11",
      address: "Rue Saint-Louis 12",
      town: "Jacmel",
      conditions: "Hypertension, diabète de type 2",
      carePlan: {
        trackBP: true,
        trackGlucose: true,
        trackWound: false,
        trackWeight: true,
        bpSystolicMax: 150,
        bpDiastolicMax: 95,
        glucoseMax: 180,
        glucoseMin: 70,
      },
      emergencyContact: "Clinique Saint-Michel",
      emergencyPhone: "+509-2812-3344",
      cin: "07-12-01-1943-02-00456",
      monthlyFee: 50,
      currency: "USD",
      createdAt: iso(daysAgo(190)),
      active: true,
      nurseId: nurse.id,
      assignedByAdvisorId: advisor.id,
      assignedAt: iso(daysAgo(190)),
      servicePlan: "GOLD",
      planAssignedByAdvisorId: advisor.id,
      planAssignedAt: iso(daysAgo(190)),
    },
    {
      id: "pat-marielle",
      fullName: "Marielle Joseph",
      dob: "1938-07-22",
      address: "Impasse Fleuri 4",
      town: "Jacmel",
      conditions: "Soins de plaie post-opératoire, arthrose",
      carePlan: {
        trackBP: true,
        trackGlucose: false,
        trackWound: true,
        trackWeight: false,
        bpSystolicMax: 145,
        bpDiastolicMax: 90,
        glucoseMax: 999,
        glucoseMin: 0,
      },
      emergencyContact: "Hôpital Saint-Michel de Jacmel",
      emergencyPhone: "+509-2812-1122",
      cin: "07-12-01-1938-07-00892",
      monthlyFee: 100,
      currency: "USD",
      createdAt: iso(daysAgo(150)),
      active: true,
      nurseId: nurse.id,
      assignedByAdvisorId: advisor.id,
      assignedAt: iso(daysAgo(150)),
      servicePlan: "PLATINUM",
      planAssignedByAdvisorId: advisor.id,
      planAssignedAt: iso(daysAgo(150)),
    },
    {
      id: "pat-lucien",
      fullName: "Lucien Duval",
      dob: "1946-11-03",
      address: "Route de Cyvadier 8",
      town: "Jacmel",
      conditions: "Insuffisance cardiaque congestive",
      carePlan: {
        trackBP: true,
        trackGlucose: false,
        trackWound: false,
        trackWeight: true,
        bpSystolicMax: 140,
        bpDiastolicMax: 90,
        glucoseMax: 999,
        glucoseMin: 0,
      },
      emergencyContact: "Centre de Santé de Cyvadier",
      emergencyPhone: "+509-2812-9988",
      cin: "07-12-01-1946-11-00213",
      monthlyFee: 50,
      currency: "USD",
      createdAt: iso(daysAgo(90)),
      active: true,
      nurseId: nurse2.id,
      assignedByAdvisorId: advisor.id,
      assignedAt: iso(daysAgo(90)),
      servicePlan: "GOLD",
      planAssignedByAdvisorId: advisor.id,
      planAssignedAt: iso(daysAgo(90)),
    },
  ];

  const familyLinks: FamilyLink[] = [
    { id: uuid(), userId: "fam-eugene", patientId: "pat-antoine", relationship: "Fils", canPay: true, country: "USA" },
    { id: uuid(), userId: "fam-marise", patientId: "pat-antoine", relationship: "Fille", canPay: true, country: "Canada" },
    { id: uuid(), userId: "fam-nadege", patientId: "pat-marielle", relationship: "Fille", canPay: true, country: "France" },
    { id: uuid(), userId: "fam-carlos", patientId: "pat-lucien", relationship: "Fils", canPay: true, country: "Chile" },
  ];

  const medicationSchedules: MedicationSchedule[] = [
    { id: uuid(), patientId: "pat-antoine", name: "Metformine", dosage: "500 mg", frequency: "Deux fois par jour", refillDate: iso(daysFromNow(6)) },
    { id: uuid(), patientId: "pat-antoine", name: "Lisinopril", dosage: "10 mg", frequency: "Une fois par jour", refillDate: iso(daysFromNow(14)) },
    { id: uuid(), patientId: "pat-marielle", name: "Amoxicilline", dosage: "500 mg", frequency: "Trois fois par jour", refillDate: iso(daysFromNow(2)) },
    { id: uuid(), patientId: "pat-lucien", name: "Furosémide", dosage: "20 mg", frequency: "Une fois par jour", refillDate: iso(daysFromNow(20)) },
  ];

  const visits: Visit[] = [];
  const visitNotes: VisitNote[] = [];
  const photos: Photo[] = [];

  // Generate ~5 weeks of history (twice-weekly visits) for each patient, plus 2 upcoming scheduled visits.
  function genHistory(patientId: string, kind: "bp-glucose" | "wound" | "heart") {
    const assignedNurseId = patients.find((p) => p.id === patientId)!.nurseId;
    for (let week = 5; week >= 0; week--) {
      for (const dayOffset of [1, 4]) {
        const scheduled = daysAgo(week * 7 + dayOffset - 4);
        const inPast = scheduled.getTime() < Date.now();
        const visitId = uuid();
        // Guarantee the showcase abnormal-vitals/referral visit (week 1, first weekly visit) is always
        // completed, so the escalation feature is reliably demonstrated rather than a coin flip.
        const isShowcaseVisit = kind === "bp-glucose" && week === 1 && dayOffset === 1;
        const status = !inPast ? "SCHEDULED" : isShowcaseVisit ? "COMPLETED" : Math.random() > 0.9 ? "MISSED" : "COMPLETED";
        visits.push({
          id: visitId,
          patientId,
          nurseId: assignedNurseId,
          scheduledAt: iso(scheduled),
          status,
          checkInAt: status === "COMPLETED" ? iso(scheduled) : undefined,
          checkOutAt: status === "COMPLETED" ? iso(new Date(scheduled.getTime() + 35 * 60000)) : undefined,
          createdAt: iso(scheduled),
        });

        if (status === "COMPLETED") {
          let bpSystolic, bpDiastolic, glucose, weight, temperature, pulse, spo2, woundAssessment, abnormalFlag, abnormalDetail, narrative;
          let referralNeeded = false;
          let referralDetail: string | undefined;
          abnormalFlag = false;
          abnormalDetail = undefined;

          if (kind === "bp-glucose") {
            bpSystolic = 128 + Math.round(Math.random() * 20);
            bpDiastolic = 78 + Math.round(Math.random() * 12);
            glucose = 110 + Math.round(Math.random() * 60);
            weight = 68 + Math.round(Math.random() * 2);
            temperature = 36.5 + Math.random();
            pulse = 70 + Math.round(Math.random() * 10);
            spo2 = 95 + Math.round(Math.random() * 4);
            // Nurse's free-text clinical notes are written in Haitian Creole, the language she and her
            // patients actually speak day to day — only the app's own interface is in French.
            narrative = "Pasyan an stab, li leve, li kolabore byen. Nou repase rejim manje a ak medikaman yo.";
            if (week === 1 && dayOffset === 1) {
              bpSystolic = 186;
              bpDiastolic = 112;
              abnormalFlag = true;
              abnormalDetail = "Tansyon 186/112 depase sèy plan swen an (150/95). Enfimyè a kontakte fanmi an epi voye pasyan an Clinique Saint-Michel menm jou a.";
              narrative = "Pasyan an di li gen maltèt ak tèt vire. Nou anrejistre yon tansyon wo, nou swiv pwotokòl ijans lan.";
              referralNeeded = true;
              referralDetail = "Voye pasyan an Clinique Saint-Michel menm jou a pou yo evalye yon ijans tansyon.";
            }
          } else if (kind === "wound") {
            bpSystolic = 130 + Math.round(Math.random() * 15);
            bpDiastolic = 80 + Math.round(Math.random() * 10);
            temperature = 36.6 + Math.random() * 0.6;
            pulse = 72 + Math.round(Math.random() * 8);
            spo2 = 96 + Math.round(Math.random() * 3);
            woundAssessment = week >= 3
              ? "Zòn kote yo te opere a wouj, gen ekoulman modere, nou chanje pansman an."
              : week >= 1
              ? "Rebò blesi a ap fèmen byen, ti kras ekoulman, nou chanje pansman an."
              : "Blesi a fèmen nèt, pa gen okenn siy enfeksyon.";
            narrative = "Nou fè swen pansman an dapre pwotokòl la. Pasyan an sipòte chanjman pansman yo byen.";
          } else {
            bpSystolic = 122 + Math.round(Math.random() * 18);
            bpDiastolic = 76 + Math.round(Math.random() * 10);
            weight = 74 + Math.round(Math.random() * 3) - 1;
            temperature = 36.5 + Math.random() * 0.5;
            pulse = 68 + Math.round(Math.random() * 10);
            spo2 = 94 + Math.round(Math.random() * 4);
            narrative = "Pa gen siy anflamasyon ki gen rapò ak likid, ni difikilte pou respire. Batman kè a regilye.";
          }

          const respiratoryRate = 16 + Math.round(Math.random() * 4);
          // The checklist is completed thoroughly in the vast majority of visits, with an occasional
          // realistically-missed item, so the demo shows what an incomplete checklist looks like too.
          const mostlyDone = () => Math.random() > 0.12;

          visitNotes.push({
            id: uuid(),
            visitId,
            bpSystolic,
            bpDiastolic,
            glucose,
            temperature: Math.round(temperature! * 10) / 10,
            weight,
            pulse,
            respiratoryRate,
            spo2,
            woundAssessment,
            medicationsGiven: medicationSchedules
              .filter((m) => m.patientId === patientId)
              .map((m) => ({ name: m.name, dosage: m.dosage, given: Math.random() > 0.05 })),
            medReviewed: mostlyDone(),
            medSideEffects: mostlyDone(),
            medSupplySufficient: mostlyDone(),
            followUpFallRisk: mostlyDone(),
            followUpNutritionHydration: mostlyDone(),
            followUpHygieneWaterSafety: mostlyDone(),
            followUpTBScreen: mostlyDone(),
            followUpHomeSafety: mostlyDone(),
            followUpCaregiverEducation: mostlyDone(),
            followUpNextVisitConfirmed: mostlyDone(),
            referralNeeded,
            referralDetail,
            painScale: Math.round(Math.random() * 3),
            mobilityNotes: "Li mache pou kont li ak yon baton, pa gen okenn tonbe ki rapòte.",
            moodNotes: "Li leve, li konnen kote li ye, li nan bon fòm moral.",
            narrative,
            abnormalFlag: abnormalFlag || referralNeeded,
            abnormalDetail,
            recordedAt: iso(new Date(scheduled.getTime() + 35 * 60000)),
            createdAt: iso(scheduled),
          });

          if (kind === "wound" && week % 2 === 0) {
            photos.push({
              id: uuid(),
              visitId,
              patientId,
              url: "/uploads/placeholder-wound.svg",
              caption: `Évolution de la plaie — semaine ${5 - week}`,
              createdAt: iso(scheduled),
            });
          }
        }
      }
    }
  }

  genHistory("pat-antoine", "bp-glucose");
  genHistory("pat-marielle", "wound");
  genHistory("pat-lucien", "heart");

  // ---------- Stock room: catalog, caregiver bags, and a couple of demo supply-usage charges ----------
  const inventoryItems: InventoryItem[] = INVENTORY_CATALOG.map((c) => ({
    id: c.id,
    name: c.name,
    category: c.category,
    unit: c.unit,
    unitCost: c.unitCost,
    durable: c.durable,
    reorderThreshold: c.reorderThreshold,
    centralStockQty: c.initialCentralQty,
    createdAt: iso(daysAgo(200)),
  }));
  const findItem = (id: string) => inventoryItems.find((i) => i.id === id)!;

  // A reasonable "starter bag" every caregiver is issued: one of each piece of durable equipment,
  // plus enough consumables to get through roughly two weeks of visits before needing a restock.
  const STARTER_BAG: Record<string, number> = {
    stethoscope: 1,
    "bp-monitor": 1,
    thermometer: 1,
    "pulse-oximeter": 1,
    glucometer: 1,
    flashlight: 1,
    "tape-measure": 1,
    "straight-scissors": 1,
    "bandage-scissors": 1,
    tweezers: 1,
    tourniquets: 1,
    "thermometer-covers": 20,
    "glucometer-lancets": 15,
    "glucose-strips": 15,
    "tongue-depressors": 10,
    gloves: 40,
    masks: 20,
    aprons: 5,
    gowns: 3,
    "hand-soap": 1,
    "alcohol-gel": 1,
    "alcohol-pads": 30,
    "alcohol-bottle": 1,
    "betadine-pads": 10,
    "betadine-bottle": 1,
    "hydrogen-peroxide": 1,
    "disinfectant-wipes": 1,
    gauze: 6,
    "bandage-rolls": 4,
    "elastic-bandages": 2,
    "dressing-pads": 6,
    "sterile-drapes": 3,
    "suture-kits": 1,
    "irrigation-trays": 2,
    "sterile-saline": 3,
    "sterile-water": 2,
    "dakins-solution": 1,
    "acetic-acid": 1,
    syringes: 15,
    needles: 15,
    "sterile-qtips": 15,
    medboxes: 2,
    "sharps-container": 1,
    "biohazard-bags": 10,
  };

  const caregiverStock: CaregiverStockItem[] = [];
  const stockTransactions: StockTransaction[] = [];
  for (const nurseUser of [nurse, nurse2]) {
    for (const [itemId, qty] of Object.entries(STARTER_BAG)) {
      caregiverStock.push({ id: uuid(), nurseId: nurseUser.id, itemId, quantity: qty });
      findItem(itemId).centralStockQty -= qty;
      stockTransactions.push({
        id: uuid(),
        itemId,
        type: "DISTRIBUTE_TO_CAREGIVER",
        quantity: qty,
        nurseId: nurseUser.id,
        note: "Trousse de départ",
        performedByUserId: advisor.id,
        createdAt: nurseUser.createdAt,
      });
    }
  }

  // Two example charges — a patient without her own dressing supplies, and one who ran out of test
  // strips — left unbilled so the demo shows them waiting to be pulled into the next invoice.
  const supplyUsages: SupplyUsage[] = [];
  const marielleVisit = [...visits]
    .filter((v) => v.patientId === "pat-marielle" && v.status === "COMPLETED")
    .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime())[0];
  const antoineVisit = [...visits]
    .filter((v) => v.patientId === "pat-antoine" && v.status === "COMPLETED")
    .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime())[0];

  function useSupply(visit: Visit | undefined, itemId: string, quantity: number) {
    if (!visit) return;
    const item = findItem(itemId);
    const totalCost = Math.round(item.unitCost * quantity * 100) / 100;
    supplyUsages.push({
      id: uuid(),
      visitId: visit.id,
      patientId: visit.patientId,
      nurseId: visit.nurseId,
      itemId,
      quantity,
      unitCost: item.unitCost,
      totalCost,
      billed: false,
      createdAt: visit.scheduledAt,
    });
    const bagEntry = caregiverStock.find((c) => c.nurseId === visit.nurseId && c.itemId === itemId);
    if (bagEntry) bagEntry.quantity = Math.max(0, bagEntry.quantity - quantity);
    stockTransactions.push({
      id: uuid(),
      itemId,
      type: "USE_ON_PATIENT",
      quantity,
      nurseId: visit.nurseId,
      patientId: visit.patientId,
      visitId: visit.id,
      note: "Le patient n'avait pas ses propres fournitures.",
      performedByUserId: visit.nurseId,
      createdAt: visit.scheduledAt,
    });
  }
  useSupply(marielleVisit, "gauze", 2);
  useSupply(marielleVisit, "dressing-pads", 2);
  useSupply(antoineVisit, "glucose-strips", 3);

  // ---------- Billing accounts & payment methods ----------
  // Exactly one billing account per patient, opened the day the family first sets up payment and
  // left open ("billable") until the advisor closes it. Payment methods are never stored as full
  // card numbers — only the last 4 digits or a masked email, same as a real tokenized processor —
  // and each belongs to exactly one family member, so no one else on the same account can see it.
  const billingAccounts: BillingAccount[] = [
    { id: uuid(), patientId: "pat-antoine", status: "ACTIVE", createdAt: iso(daysAgo(188)) },
    { id: uuid(), patientId: "pat-marielle", status: "ACTIVE", createdAt: iso(daysAgo(148)) },
    { id: uuid(), patientId: "pat-lucien", status: "ACTIVE", createdAt: iso(daysAgo(88)) },
  ];

  const paymentMethods: PaymentMethod[] = [
    {
      id: "pm-eugene-card",
      patientId: "pat-antoine",
      ownerUserId: "fam-eugene",
      type: "CARD",
      brand: "Visa",
      last4: "4242",
      expMonth: 11,
      expYear: 2027,
      cardholderName: "Eugene Remy",
      addedVia: "ONLINE_SELF_SERVICE",
      addedByUserId: "fam-eugene",
      status: "ACTIVE",
      createdAt: iso(daysAgo(188)),
    },
    {
      id: "pm-marise-paypal",
      patientId: "pat-antoine",
      ownerUserId: "fam-marise",
      type: "PAYPAL",
      paypalEmailMasked: "m***@example.ca",
      addedVia: "ONLINE_SELF_SERVICE",
      addedByUserId: "fam-marise",
      status: "ACTIVE",
      createdAt: iso(daysAgo(165)),
    },
    {
      id: "pm-nadege-card",
      patientId: "pat-marielle",
      ownerUserId: "fam-nadege",
      type: "CARD",
      brand: "Mastercard",
      last4: "5588",
      expMonth: 3,
      expYear: 2028,
      cardholderName: "Nadège Joseph",
      // Nadège called Nadine and read her card details over the phone rather than using the app —
      // only the last 4 digits were ever entered into the system, exactly as if she'd typed it herself.
      addedVia: "ADVISOR_PHONE",
      addedByUserId: advisor.id,
      status: "ACTIVE",
      createdAt: iso(daysAgo(147)),
    },
    {
      id: "pm-carlos-card",
      patientId: "pat-lucien",
      ownerUserId: "fam-carlos",
      type: "CARD",
      brand: "Visa",
      last4: "1027",
      expMonth: 9,
      expYear: 2029,
      cardholderName: "Carlos Duval",
      addedVia: "ONLINE_SELF_SERVICE",
      addedByUserId: "fam-carlos",
      status: "ACTIVE",
      createdAt: iso(daysAgo(88)),
    },
  ];

  // Platinum-only: a past hospital admission request for Marielle Joseph (Platinum), showing the
  // fast-track feature actually being used, not just described.
  const hospitalAdmissionRequests: HospitalAdmissionRequest[] = [
    {
      id: uuid(),
      patientId: "pat-marielle",
      requestedByUserId: nurse.id,
      hospitalName: HOSPITAL_PARTNER_NAME,
      reason: "Signe d'infection de la plaie post-opératoire — fièvre et rougeur marquée constatées pendant la visite.",
      status: "ADMITTED",
      createdAt: iso(daysAgo(40)),
      updatedAt: iso(daysAgo(39)),
    },
  ];

  // A couple of sample responses so the advisor's feedback dashboard isn't empty on first look —
  // real submissions come in through the public /feedback page once the demo is shared.
  const feedbackEntries: FeedbackEntry[] = [
    {
      id: uuid(),
      name: "Josette M.",
      email: "josette.m@example.com",
      planInterest: "PLATINUM",
      rating: 5,
      comments:
        "L'idée du partenariat hospitalier me rassure énormément pour ma mère. J'aimerais voir un exemple de notification en temps réel.",
      createdAt: iso(daysAgo(3)),
    },
    {
      id: uuid(),
      name: "Frantz D.",
      planInterest: "GOLD",
      rating: 4,
      comments: "Très clair. Le prix du forfait Or est raisonnable. Peut-être ajouter un mode de paiement en gourdes ?",
      createdAt: iso(daysAgo(1)),
    },
  ];

  // Biweekly reports for completed periods (one per patient per prior 2-week block)
  const reports: Report[] = [];
  for (const patientId of ["pat-antoine", "pat-marielle", "pat-lucien"]) {
    for (const block of [4, 2]) {
      const periodEnd = daysAgo(block * 7 - 7);
      const periodStart = daysAgo(block * 7 + 7 - 7);
      reports.push({
        id: uuid(),
        patientId,
        periodStart: iso(periodStart),
        periodEnd: iso(periodEnd),
        narrative:
          "Résumé bihebdomadaire généré à partir des notes de visite. Signes vitaux dans les limites attendues; bonne observance du traitement. Voir les graphiques d'évolution et les photos joints.",
        token: uuid(),
        tokenExpiresAt: iso(daysFromNow(60)),
        sentAt: iso(periodEnd),
        createdAt: iso(periodEnd),
      });
    }
  }

  // Invoices: 3 prior months, mixed status
  const invoices: Invoice[] = [];
  const patientFeeMap: Record<string, number> = { "pat-antoine": 55, "pat-marielle": 60, "pat-lucien": 55 };
  const monthLabels = ["Mai 2026", "Juin 2026", "Juillet 2026"];
  monthLabels.forEach((label, idx) => {
    for (const patientId of Object.keys(patientFeeMap)) {
      const base = patientFeeMap[patientId];
      const supplyItems =
        patientId === "pat-marielle"
          ? [
              { label: "Matériel de pansement", amount: 8 },
              { label: "Gants stériles (boîte)", amount: 3 },
            ]
          : [{ label: "Bandelettes de test", amount: 5 }];
      const total = base + supplyItems.reduce((s, i) => s + i.amount, 0);
      const isPast = idx < monthLabels.length - 1;
      // For Antoine specifically, alternate which family member paid each past invoice — a concrete
      // demonstration that different invoices for the same patient can be settled by different
      // linked family members, each using their own saved payment method.
      const payer =
        isPast && patientId === "pat-antoine"
          ? idx === 0
            ? { userId: "fam-eugene", methodId: "pm-eugene-card" }
            : { userId: "fam-marise", methodId: "pm-marise-paypal" }
          : isPast && patientId === "pat-marielle"
          ? { userId: "fam-nadege", methodId: "pm-nadege-card" }
          : isPast && patientId === "pat-lucien"
          ? { userId: "fam-carlos", methodId: "pm-carlos-card" }
          : undefined;
      invoices.push({
        id: uuid(),
        patientId,
        periodLabel: label,
        baseFee: base,
        supplyItems,
        total,
        currency: "USD",
        status: isPast ? "PAID" : "PENDING",
        dueDate: iso(daysFromNow(idx === monthLabels.length - 1 ? 5 : -10)),
        paidAt: isPast ? iso(daysFromNow(idx === monthLabels.length - 1 ? 0 : -8)) : undefined,
        paidByUserId: payer?.userId,
        paidByPaymentMethodId: payer?.methodId,
        createdAt: iso(daysFromNow(idx === monthLabels.length - 1 ? -3 : -35)),
      });
    }
  });

  const messages: Message[] = [
    {
      id: uuid(),
      patientId: "pat-antoine",
      senderId: "fam-eugene",
      senderName: "Eugene Remy",
      senderRole: "FAMILY",
      body: "Bonjour Marjorie, merci pour le dernier rapport. Comment évolue sa tension cette semaine ?",
      createdAt: iso(daysAgo(6)),
    },
    {
      id: uuid(),
      patientId: "pat-antoine",
      senderId: nurse.id,
      senderName: nurse.name,
      senderRole: "NURSE",
      body: "Bonjour Eugène — sa tension était un peu élevée mardi (186/112), j'ai donc contacté la clinique tout de suite. Elle est revenue à la normale lors de la visite d'aujourd'hui.",
      createdAt: iso(daysAgo(5)),
    },
  ];

  const auditLogs = [];

  return {
    users: [nurse, nurse2, advisor, ...famUsers],
    patients,
    familyLinks,
    visits,
    visitNotes,
    photos,
    reports,
    invoices,
    messages,
    medicationSchedules,
    auditLogs,
    emailLog: [],
    whatsappLog: [],
    caregiverProfiles,
    caregiverTimeOff,
    inventoryItems,
    caregiverStock,
    stockTransactions,
    supplyUsages,
    billingAccounts,
    paymentMethods,
    hospitalAdmissionRequests,
    feedbackEntries,
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };
}

const REQUIRED_COLLECTIONS: (keyof DB)[] = [
  "users",
  "patients",
  "familyLinks",
  "visits",
  "visitNotes",
  "photos",
  "reports",
  "invoices",
  "messages",
  "medicationSchedules",
  "auditLogs",
  "emailLog",
  "whatsappLog",
  "caregiverProfiles",
  "caregiverTimeOff",
  "inventoryItems",
  "caregiverStock",
  "stockTransactions",
  "supplyUsages",
  "billingAccounts",
  "paymentMethods",
  "hospitalAdmissionRequests",
  "feedbackEntries",
];

function isValidDb(value: unknown): value is DB {
  if (!value || typeof value !== "object") return false;
  if ((value as any).schemaVersion !== CURRENT_SCHEMA_VERSION) return false;
  return REQUIRED_COLLECTIONS.every((key) => Array.isArray((value as any)[key]));
}

// ---------- Storage backend ----------
//
// Two ways to persist data, chosen automatically based on where the app is running:
//
// 1. Local file (data/db.json) — used everywhere by default: your own laptop, and any host that
//    runs the app as one long-lived process with a real disk (Render, Railway, Fly.io). Simple,
//    synchronous, zero setup.
// 2. Netlify Blobs — used automatically when the app is running on Netlify. Netlify deploys
//    Next.js as serverless functions rather than one persistent process, so a local JSON file
//    wouldn't reliably survive between requests (each invocation can get its own throwaway
//    filesystem). Netlify Blobs is Netlify's built-in persistent key/value store — no separate
//    database account to create, it's already available to any site on Netlify.
//
// Everything above this point (buildSeed, isValidDb, REQUIRED_COLLECTIONS) is storage-agnostic; it
// just produces/validates a plain DB object. Only the two functions below know which backend is
// in use.
const USE_NETLIFY_BLOBS = process.env.NETLIFY === "true" || process.env.STORAGE_BACKEND === "netlify-blobs";
const BLOB_STORE_NAME = "santeplis-db";
const BLOB_KEY = "db";

async function readDbFromFile(): Promise<DB> {
  if (!fs.existsSync(path.dirname(DB_PATH))) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  }
  if (fs.existsSync(DB_PATH)) {
    try {
      const raw = fs.readFileSync(DB_PATH, "utf-8");
      const parsed = JSON.parse(raw);
      if (isValidDb(parsed)) return parsed;
      // File exists but is missing collections (e.g. seeded by an older version of the schema, or
      // corrupted) — rebuild it from scratch rather than crash on a missing array.
    } catch {
      // Corrupted/invalid JSON — fall through and reseed.
    }
  }
  const seeded = buildSeed();
  fs.writeFileSync(DB_PATH, JSON.stringify(seeded, null, 2));
  return seeded;
}

function writeDbToFile(db: DB): void {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

// Netlify Blobs' SDK is imported lazily (inside the function, not at module load) so that
// projects running purely on a local file/Render/etc. never need the package to actually resolve
// at runtime — only `npm install` needs it present, which it always is once it's a dependency.
async function readDbFromBlobs(): Promise<DB> {
  const { getStore } = await import("@netlify/blobs");
  const store = getStore(BLOB_STORE_NAME);
  const parsed = await store.get(BLOB_KEY, { type: "json" }).catch(() => null);
  if (isValidDb(parsed)) return parsed;
  const seeded = buildSeed();
  await store.setJSON(BLOB_KEY, seeded);
  return seeded;
}

async function writeDbToBlobs(db: DB): Promise<void> {
  const { getStore } = await import("@netlify/blobs");
  const store = getStore(BLOB_STORE_NAME);
  await store.setJSON(BLOB_KEY, db);
}

export async function readDb(): Promise<DB> {
  return USE_NETLIFY_BLOBS ? readDbFromBlobs() : readDbFromFile();
}

export async function writeDb(db: DB): Promise<void> {
  return USE_NETLIFY_BLOBS ? writeDbToBlobs(db) : writeDbToFile(db);
}

export async function resetDb(): Promise<DB> {
  const seeded = buildSeed();
  await writeDb(seeded);
  return seeded;
}
