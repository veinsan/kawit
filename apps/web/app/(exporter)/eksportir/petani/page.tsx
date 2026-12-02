import { Suspense } from "react";
import { DeleteButton } from "@/components/delete-button";
import { createClient } from "@/lib/supabase/server";
import { deleteFarmer, deleteGroup, recordPaperConsent, updateFarmer } from "./actions";
import { FarmerForm, GroupForm, ImportForm } from "./forms";
import { DOC_LABEL } from "./labels";

type Group = {
  id: string;
  name: string;
  village: string;
  kecamatan: string;
  farmers: { id: string; name: string; doc_status: string; is_demo: boolean; plots: { count: number }[] }[];
};

const card = "rounded-md border border-border bg-surface p-md";
const small = "rounded-md px-sm py-xs text-small font-semibold";
const field = "min-h-[36px] rounded-md border border-border px-sm";

async function Directory() {
  const supabase = await createClient();
  const [{ data: groups }, { data: consents }] = await Promise.all([
    supabase
      .from("farmer_groups")
      .select("id, name, village, kecamatan, farmers(id, name, doc_status, is_demo, plots(count))")
      .order("name")
      .returns<Group[]>(),
    supabase.from("consents").select("farmer_id").not("granted_at", "is", null).is("revoked_at", null),
  ]);
  const consented = new Set((consents ?? []).map((c) => c.farmer_id as string));
  const list = groups ?? [];

  return (
    <>
      <div className="grid grid-cols-12 gap-lg">
        <section className={`${card} col-span-12 lg:col-span-6`}>
          <GroupForm />
        </section>
        <section className={`${card} col-span-12 lg:col-span-6`}>
          <FarmerForm groups={list.map((g) => ({ id: g.id, name: g.name }))} />
        </section>
      </div>

      {list.length === 0 && <p className="text-muted">Belum ada kelompok. Tambahkan kelompok atau impor CSV.</p>}
      {list.map((group) => (
        <section key={group.id} className={`${card} flex flex-col gap-sm`}>
          <div className="flex items-start justify-between gap-md">
            <div>
              <h2 className="text-h2">{group.name}</h2>
              <p className="text-small text-muted">
                {group.village}, {group.kecamatan} · {group.farmers.length} petani
              </p>
            </div>
            {group.farmers.length === 0 && (
              <DeleteButton
                action={deleteGroup}
                id={group.id}
                label="Hapus kelompok"
                confirmText={`Hapus ${group.name}?`}
                className={`${small} text-muted hover:bg-primary-soft`}
              />
            )}
          </div>
          {group.farmers.length > 0 && (
            <table className="w-full text-left">
              <thead className="text-small text-muted">
                <tr>
                  <th className="py-xs font-medium">Petani</th>
                  <th className="py-xs font-medium">Dokumen lahan</th>
                  <th className="py-xs font-medium">Izin data</th>
                  <th className="py-xs font-medium">Kebun</th>
                  <th className="py-xs font-medium">
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {group.farmers.map((farmer) => {
                  const hasConsent = consented.has(farmer.id);
                  return (
                    <tr key={farmer.id} className="border-t border-border align-top">
                      <td className="py-sm">
                        {farmer.name}
                        {farmer.is_demo && <span className="ml-sm text-small text-muted">Data contoh</span>}
                      </td>
                      <td className="py-sm">{DOC_LABEL[farmer.doc_status]}</td>
                      <td className="py-sm">
                        {hasConsent ? (
                          <span className="font-semibold text-primary">Aktif</span>
                        ) : (
                          <form action={recordPaperConsent} className="flex flex-col items-start gap-xs">
                            <span className="text-muted">Belum ada</span>
                            <input type="hidden" name="id" value={farmer.id} />
                            <button className={`${small} border border-primary text-primary hover:bg-primary-soft`}>
                              Catat izin kertas
                            </button>
                          </form>
                        )}
                      </td>
                      {/* Plots of farmers without consent are hidden by RLS, so no count is shown. */}
                      <td className="py-sm tabular-nums">{hasConsent ? (farmer.plots[0]?.count ?? 0) : "–"}</td>
                      <td className="py-sm">
                        <details>
                          <summary className="cursor-pointer text-small font-semibold text-primary">Ubah</summary>
                          <form action={updateFarmer} className="mt-sm flex flex-col gap-xs">
                            <input type="hidden" name="id" value={farmer.id} />
                            <input name="name" defaultValue={farmer.name} aria-label="Nama petani" className={field} />
                            <select
                              name="doc_status"
                              defaultValue={farmer.doc_status}
                              aria-label="Dokumen lahan"
                              className={field}
                            >
                              {Object.entries(DOC_LABEL).map(([v, t]) => (
                                <option key={v} value={v}>
                                  {t}
                                </option>
                              ))}
                            </select>
                            <button className={`${small} bg-primary text-on-primary`}>Simpan</button>
                          </form>
                          <div className="mt-xs">
                            <DeleteButton
                              action={deleteFarmer}
                              id={farmer.id}
                              label="Hapus petani"
                              confirmText={`Hapus ${farmer.name} beserta kebun dan izin datanya? Tindakan ini tidak bisa dibatalkan.`}
                              className={`${small} text-muted hover:bg-primary-soft`}
                            />
                          </div>
                        </details>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>
      ))}
    </>
  );
}

export default function PetaniPage() {
  return (
    <section className="flex flex-col gap-lg">
      <div className="flex flex-col gap-xs">
        <h1 className="text-h1">Petani</h1>
        <p className="text-muted">
          Kelompok tani, petani, dan izin data. Kebun dan nomor telepon hanya terlihat untuk petani dengan izin aktif.
        </p>
      </div>
      <section className={card}>
        <ImportForm />
      </section>
      <Suspense fallback={<p className="text-muted">Memuat petani...</p>}>
        <Directory />
      </Suspense>
    </section>
  );
}
