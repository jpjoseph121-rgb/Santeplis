"use server";

import { v4 as uuid } from "uuid";
import { revalidatePath } from "next/cache";
import { readDb, writeDb } from "./store";
import { getCurrentUser } from "./auth";
import { logAudit } from "./audit";
import type { InventoryCategory } from "./types";

// The stock room is advisor-managed: only the OWNER role can add catalog items, receive stock, or
// hand supplies to a caregiver's bag. A nurse can see the stock room and her own bag, but the
// movements themselves are the advisor's accountability.

export async function createInventoryItem(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "OWNER") throw new Error("UNAUTHORIZED");
  const name = String(formData.get("name") || "").trim();
  const category = String(formData.get("category") || "DIAGNOSTIC") as InventoryCategory;
  const unit = String(formData.get("unit") || "unité").trim();
  const unitCost = Number(formData.get("unitCost") || 0);
  const durable = formData.get("durable") === "on";
  const reorderThreshold = Number(formData.get("reorderThreshold") || 10);
  const initialQty = Number(formData.get("initialQty") || 0);
  if (!name) throw new Error("Le nom de l'article est obligatoire.");

  const db = await readDb();
  const id = uuid();
  db.inventoryItems.push({
    id,
    name,
    category,
    unit,
    unitCost: durable ? 0 : unitCost,
    durable,
    reorderThreshold,
    centralStockQty: initialQty,
    createdAt: new Date().toISOString(),
  });
  if (initialQty > 0) {
    db.stockTransactions.unshift({
      id: uuid(),
      itemId: id,
      type: "RESTOCK_CENTRAL",
      quantity: initialQty,
      note: "Article ajouté au catalogue",
      performedByUserId: user.id,
      createdAt: new Date().toISOString(),
    });
  }
  await writeDb(db);
  await logAudit(user.id, user.name, "CREATE_INVENTORY_ITEM", "InventoryItem", id);
  revalidatePath("/nurse/stockroom");
}

export async function restockCentral(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "OWNER") throw new Error("UNAUTHORIZED");
  const itemId = String(formData.get("itemId"));
  const quantity = Number(formData.get("quantity") || 0);
  if (quantity <= 0) throw new Error("La quantité doit être supérieure à zéro.");

  const db = await readDb();
  const item = db.inventoryItems.find((i) => i.id === itemId);
  if (!item) throw new Error("Article introuvable.");
  item.centralStockQty += quantity;
  db.stockTransactions.unshift({
    id: uuid(),
    itemId,
    type: "RESTOCK_CENTRAL",
    quantity,
    note: strOrUndef(formData.get("note")),
    performedByUserId: user.id,
    createdAt: new Date().toISOString(),
  });
  await writeDb(db);
  await logAudit(user.id, user.name, "RESTOCK_CENTRAL", "InventoryItem", itemId);
  revalidatePath("/nurse/stockroom");
}

export async function distributeToCaregiver(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "OWNER") throw new Error("UNAUTHORIZED");
  const itemId = String(formData.get("itemId"));
  const nurseId = String(formData.get("nurseId"));
  const quantity = Number(formData.get("quantity") || 0);
  if (quantity <= 0) throw new Error("La quantité doit être supérieure à zéro.");

  const db = await readDb();
  const item = db.inventoryItems.find((i) => i.id === itemId);
  if (!item) throw new Error("Article introuvable.");
  if (item.centralStockQty < quantity) {
    throw new Error(`Stock central insuffisant (${item.centralStockQty} ${item.unit} disponible(s)).`);
  }
  item.centralStockQty -= quantity;
  const bagEntry = db.caregiverStock.find((c) => c.nurseId === nurseId && c.itemId === itemId);
  if (bagEntry) {
    bagEntry.quantity += quantity;
  } else {
    db.caregiverStock.push({ id: uuid(), nurseId, itemId, quantity });
  }
  db.stockTransactions.unshift({
    id: uuid(),
    itemId,
    type: "DISTRIBUTE_TO_CAREGIVER",
    quantity,
    nurseId,
    note: strOrUndef(formData.get("note")),
    performedByUserId: user.id,
    createdAt: new Date().toISOString(),
  });
  await writeDb(db);
  await logAudit(user.id, user.name, "DISTRIBUTE_TO_CAREGIVER", "User", nurseId);
  revalidatePath("/nurse/stockroom");
  revalidatePath(`/nurse/caregivers/${nurseId}`);
}

export async function returnToCentral(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "OWNER") throw new Error("UNAUTHORIZED");
  const itemId = String(formData.get("itemId"));
  const nurseId = String(formData.get("nurseId"));
  const quantity = Number(formData.get("quantity") || 0);
  if (quantity <= 0) throw new Error("La quantité doit être supérieure à zéro.");

  const db = await readDb();
  const bagEntry = db.caregiverStock.find((c) => c.nurseId === nurseId && c.itemId === itemId);
  if (!bagEntry || bagEntry.quantity < quantity) {
    throw new Error("Ce soignant n'a pas cette quantité dans son sac.");
  }
  bagEntry.quantity -= quantity;
  const item = db.inventoryItems.find((i) => i.id === itemId);
  if (item) item.centralStockQty += quantity;
  db.stockTransactions.unshift({
    id: uuid(),
    itemId,
    type: "RETURN_TO_CENTRAL",
    quantity,
    nurseId,
    note: strOrUndef(formData.get("note")),
    performedByUserId: user.id,
    createdAt: new Date().toISOString(),
  });
  await writeDb(db);
  await logAudit(user.id, user.name, "RETURN_TO_CENTRAL", "User", nurseId);
  revalidatePath("/nurse/stockroom");
  revalidatePath(`/nurse/caregivers/${nurseId}`);
}

// Called by a nurse during a visit: the patient didn't have their own supply, so a consumable from
// her bag was used instead. This decrements her bag and creates an unbilled charge that gets pulled
// into the patient's next invoice automatically (see createInvoice in actions.ts).
export async function recordSupplyUsage(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "NURSE") throw new Error("UNAUTHORIZED");
  const visitId = String(formData.get("visitId"));
  const itemId = String(formData.get("itemId"));
  const quantity = Number(formData.get("quantity") || 0);
  if (quantity <= 0) throw new Error("La quantité doit être supérieure à zéro.");

  const db = await readDb();
  const visit = db.visits.find((v) => v.id === visitId);
  if (!visit) throw new Error("Visite introuvable.");
  const item = db.inventoryItems.find((i) => i.id === itemId);
  if (!item) throw new Error("Article introuvable.");
  if (item.durable) throw new Error("Cet article est de l'équipement réutilisable et ne se facture pas à l'usage.");

  const bagEntry = db.caregiverStock.find((c) => c.nurseId === user.id && c.itemId === itemId);
  if (!bagEntry || bagEntry.quantity < quantity) {
    throw new Error(`Vous n'avez pas ${quantity} ${item.unit}(s) de "${item.name}" dans votre sac.`);
  }
  bagEntry.quantity -= quantity;

  const totalCost = Math.round(item.unitCost * quantity * 100) / 100;
  const usageId = uuid();
  db.supplyUsages.unshift({
    id: usageId,
    visitId,
    patientId: visit.patientId,
    nurseId: user.id,
    itemId,
    quantity,
    unitCost: item.unitCost,
    totalCost,
    billed: false,
    createdAt: new Date().toISOString(),
  });
  db.stockTransactions.unshift({
    id: uuid(),
    itemId,
    type: "USE_ON_PATIENT",
    quantity,
    nurseId: user.id,
    patientId: visit.patientId,
    visitId,
    note: "Le patient n'avait pas ses propres fournitures.",
    performedByUserId: user.id,
    createdAt: new Date().toISOString(),
  });
  await writeDb(db);
  await logAudit(user.id, user.name, "RECORD_SUPPLY_USAGE", "Patient", visit.patientId);
  revalidatePath(`/nurse/visits/${visitId}`);
  revalidatePath(`/nurse/patients/${visit.patientId}`);
}

function strOrUndef(v: FormDataEntryValue | null): string | undefined {
  if (v === null) return undefined;
  const s = String(v).trim();
  return s.length ? s : undefined;
}
