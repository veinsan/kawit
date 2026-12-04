import { Suspense } from "react";
import { DeleteButton } from "@/components/delete-button";
import { createClient } from "@/lib/supabase/server";
import { deleteFarmer, deleteGroup, recordPaperConsent, updateFarmer } from "./actions";
import { AddMenu } from "@/components/add-menu";
import { FarmerForm, GroupForm, ImportForm } from "./forms";
import { DOC_LABEL } from "./labels";
import { Loading } from "@/components/skeleton";

type Group = {
  id: string;
  name: string;
  village: string;
  kecamatan: string;
  farmers: { id: string; name: string; doc_status: string; is_demo: boolean; plots: { count: number }[] }[];
};

const card = "card p-4";
const small = "rounded-3xl px-2 py-1 text-body-2-semibold";
const field = "min-h-[36px] rounded-3xl border border-separator-border px-2";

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

  const demo = list.some((g) => g.farmers.some((f) => f.is_demo));
  return (
    <>
      {demo && <p className="text-body-2-regular text-text-secondary">Semua nama petani di halaman ini adalah data contoh.</p>}

      {list.length === 0 && <p className="text-text-secondary">Belum ada kelompok. Tambahkan kelompok atau impor CSV.</p>}
      {list.map((group) => (
        <section key={group.id} className={`${card} flex flex-col gap-2`}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-title-3-semibold">{group.name}</h2>
              <p className="text-body-2-regular text-text-secondary">
                {group.village}, {group.kecamatan}, {group.farmers.length} petani
              </p>
            </div>
            {group.farmers.length === 0 && (
              <DeleteButton
                action={deleteGroup}
                id={group.id}
                label="Hapus kelompok"
                confirmText={`Hapus ${group.name}?`}
                className={`${small} text-text-secondary hover:bg-accent-50`}
              />
            )}
          </div>
          {group.farmers.length > 0 && (
            <div className="w-full overflow-x-auto [-webkit-overflow-scrolling:touch]">
              <table className="bui-table bui-table-sm min-w-[560px]">
              <thead className="text-body-2-regular text-text-secondary">
                <tr>
                  <th className="py-1 font-medium">Petani</th>
                  <th className="py-1 font-medium">Dokumen lahan</th>
                  <th className="py-1 font-medium">Izin data</th>
                  <th className="py-1 font-medium">Kebun</th>
                  <th className="py-1 font-medium">
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {group.farmers.map((farmer) => {
                  const hasConsent = consented.has(farmer.id);
                  return (
                    <tr key={farmer.id} className="border-t border-separator-border align-top">
                      <td className="py-2">
                        {farmer.name}
                      </td>
                      <td className="py-2">{DOC_LABEL[farmer.doc_status]}</td>
                      <td className="py-2">
                        {hasConsent ? (
                          <span className="font-semibold text-accent-700">Aktif</span>
                        ) : (
                          <form action={recordPaperConsent} className="flex flex-col items-start gap-1">
                            <span className="text-text-secondary">Belum ada</span>
                            <input type="hidden" name="id" value={farmer.id} />
                            <button className={`${small} border border-accent-600 text-accent-700 hover:bg-accent-50`}>
                              Catat izin kertas
                            </button>
                          </form>
                        )}
                      </td>
                      {/* Plots of farmers without consent are hidden by RLS, so no count is shown. */}
                      <td className="py-2 tabular-nums">{hasConsent ? (farmer.plots[0]?.count ?? 0) : "–"}</td>
                      <td className="py-2">
                        <details>
                          <summary className="cursor-pointer text-body-2-semibold text-accent-700">Ubah</summary>
                          <form action={updateFarmer} className="mt-2 flex flex-col gap-1">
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
                            <button className={`${small} bg-accent-700 text-text-white`}>Simpan</button>
                          </form>
                          <div className="mt-1">
                            <DeleteButton
                              action={deleteFarmer}
                              id={farmer.id}
                              label="Hapus petani"
                              confirmText={`Hapus ${farmer.name} beserta kebun dan izin datanya? Tindakan ini tidak bisa dibatalkan.`}
                              className={`${small} text-text-secondary hover:bg-accent-50`}
                            />
                          </div>
                        </details>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          )}
        </section>
      ))}
    </>
  );
}

// The add forms, behind one button beside the page title.
async function AddActions() {
  const supabase = await createClient();
  const { data } = await supabase.from("farmer_groups").select("id, name").order("name").returns<{ id: string; name: string }[]>();
  const groups = data ?? [];
  return (
    <AddMenu
      items={[
        { key: "petani", label: "Tambah petani", title: "Tambah petani", content: <FarmerForm groups={groups} /> },
        { key: "kelompok", label: "Tambah kelompok", title: "Tambah kelompok", content: <GroupForm /> },
        { key: "csv", label: "Impor dari CSV", title: "Impor dari CSV", content: <ImportForm /> },
      ]}
    />
  );
}

export default function PetaniPage() {
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-title-1-semibold">Petani</h1>
          <p className="text-text-secondary">Kebun dan nomor telepon hanya terlihat untuk petani dengan izin aktif.</p>
        </div>
        <Suspense fallback={null}>
          <AddActions />
        </Suspense>
      </div>
      <Suspense fallback={<Loading label="Memuat petani..." kind="table" />}>
        <Directory />
      </Suspense>
    </section>
  );
}
