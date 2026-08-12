import { getCurrentUser } from "@/lib/auth";
import { readDb } from "@/lib/store";
import { CATEGORY_LABELS, CATEGORY_ORDER } from "@/lib/inventoryCatalog";
import { restockCentral, distributeToCaregiver, createInventoryItem } from "@/lib/inventoryActions";

export default async function StockRoomPage() {
  const user = await getCurrentUser();
  const db = await readDb();
  const isAdvisor = user?.role === "OWNER";
  const nurses = db.users.filter((u) => u.role === "NURSE");

  const lowStock = db.inventoryItems.filter((i) => i.centralStockQty <= i.reorderThreshold);

  return (
    <main className="p-4 sm:p-8 max-w-5xl">
      <h1 className="text-2xl font-semibold">Entrepôt</h1>
      <p className="text-sm text-gray-500 mt-1">
        Le stock central appartient à Santeplis. Le/la conseiller(ère) remet des fournitures au sac de chaque
        soignant ; si un patient n'a pas ses propres fournitures, le soignant utilise celles de son sac, et le
        coût est ajouté à la prochaine facture de la famille.
      </p>

      {lowStock.length > 0 && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
          <h2 className="text-sm font-semibold text-red-700">Stock central bas — à réapprovisionner</h2>
          <ul className="mt-2 text-sm text-red-800 space-y-0.5">
            {lowStock.map((i) => (
              <li key={i.id}>
                {i.name} — {i.centralStockQty} {i.unit}(s) restant(s) (seuil : {i.reorderThreshold})
              </li>
            ))}
          </ul>
        </div>
      )}

      {CATEGORY_ORDER.map((category) => {
        const items = db.inventoryItems.filter((i) => i.category === category);
        if (!items.length) return null;
        return (
          <section key={category} className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="font-semibold text-sm mb-3">{CATEGORY_LABELS[category]}</h2>
            <div className="divide-y">
              {items.map((item) => {
                const low = item.centralStockQty <= item.reorderThreshold;
                return (
                  <div key={item.id} className="py-2.5 flex items-center justify-between gap-3 flex-wrap">
                    <div className="min-w-0">
                      <div className="text-sm font-medium">{item.name}</div>
                      <div className="text-xs text-gray-500">
                        {item.durable ? "Équipement réutilisable" : `${item.unitCost.toFixed(2)} $ / ${item.unit}`}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-xs px-2 py-1 rounded-full ${low ? "bg-red-50 text-red-700" : "bg-gray-100 text-gray-600"}`}>
                        {item.centralStockQty} {item.unit}(s) en stock
                      </span>
                      {isAdvisor && (
                        <form action={restockCentral} className="flex items-center gap-1">
                          <input type="hidden" name="itemId" value={item.id} />
                          <input
                            type="number"
                            name="quantity"
                            min={1}
                            defaultValue={item.reorderThreshold}
                            className="w-16 rounded-lg border border-gray-300 px-2 py-1 text-xs"
                          />
                          <button className="text-xs rounded-lg border border-gray-300 px-2 py-1 font-medium hover:bg-gray-50 whitespace-nowrap">
                            + Réapprovisionner
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold text-sm mb-3">Sacs des soignants</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          {nurses.map((n) => {
            const bagCount = db.caregiverStock.filter((c) => c.nurseId === n.id && c.quantity > 0).length;
            return (
              <a
                key={n.id}
                href={`/nurse/caregivers/${n.id}`}
                className="rounded-lg border border-gray-200 p-3 text-sm hover:bg-gray-50"
              >
                <div className="font-medium">{n.name}</div>
                <div className="text-xs text-gray-500 mt-0.5">{bagCount} article(s) en sac →</div>
              </a>
            );
          })}
        </div>
      </section>

      {isAdvisor && (
        <>
          <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="font-semibold text-sm mb-3">Distribuer à un soignant</h2>
            <form action={distributeToCaregiver} className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <select name="nurseId" className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm">
                {nurses.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                  </option>
                ))}
              </select>
              <select name="itemId" className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm">
                {db.inventoryItems.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name}
                  </option>
                ))}
              </select>
              <input type="number" name="quantity" min={1} defaultValue={1} placeholder="Quantité" className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm" />
              <input name="note" placeholder="Note (optionnel)" className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm" />
              <button className="col-span-2 sm:col-span-4 mt-1 rounded-lg bg-brand-500 py-1.5 text-sm font-medium text-white hover:bg-brand-600">
                Remettre au sac
              </button>
            </form>
          </section>

          <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="font-semibold text-sm mb-3">Ajouter un article au catalogue</h2>
            <form action={createInventoryItem} className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <input name="name" placeholder="Nom de l'article" required className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm col-span-2 sm:col-span-1" />
              <select name="category" className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm">
                {CATEGORY_ORDER.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>
              <input name="unit" placeholder="Unité (ex. unité, paquet, flacon)" defaultValue="unité" className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm" />
              <input type="number" step="0.01" name="unitCost" placeholder="Coût unitaire ($)" defaultValue={0} className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm" />
              <input type="number" name="initialQty" placeholder="Quantité initiale" defaultValue={0} className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm" />
              <input type="number" name="reorderThreshold" placeholder="Seuil de réapprovisionnement" defaultValue={10} className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm" />
              <label className="flex items-center gap-2 text-sm col-span-2 sm:col-span-3">
                <input type="checkbox" name="durable" className="rounded border-gray-300" />
                Équipement réutilisable (non facturé à l'usage)
              </label>
              <button className="col-span-2 sm:col-span-3 mt-1 rounded-lg border border-gray-300 py-1.5 text-sm font-medium hover:bg-gray-50">
                + Ajouter au catalogue
              </button>
            </form>
          </section>
        </>
      )}
    </main>
  );
}
