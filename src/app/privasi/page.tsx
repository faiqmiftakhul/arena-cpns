import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { getViewer } from "@/lib/access";

export const metadata: Metadata = { title: "Kebijakan Privasi" };

export default async function PrivacyPage() {
  const user = await getViewer();
  return (
    <>
      <SiteHeader user={user} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <h1 className="text-2xl font-bold">Kebijakan Privasi</h1>
        <div className="mt-5 space-y-4 text-grey [&_h2]:mt-6 [&_h2]:font-semibold [&_h2]:text-ink">
          <h2>Data yang kami simpan</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>Dari akun Google: nama, alamat email, dan foto profil. Kami tidak meminta akses ke data Google lainnya.</li>
            <li>Jawaban, skor, dan riwayat try out.</li>
            <li>Data konfirmasi pembayaran: nama pengirim, bank asal, tanggal transfer, dan foto bukti transfer.</li>
          </ul>
          <h2>Penggunaan data</h2>
          <p>
            Data dipakai hanya untuk login, menjalankan try out, menampilkan hasil, dan memverifikasi pembayaran. Data tidak
            dijual atau dibagikan ke pihak lain.
          </p>
          <h2>Penyimpanan</h2>
          <p>
            Data disimpan di server Arena CPNS di Indonesia/Asia. Foto bukti transfer disimpan paling lama 12 bulan, lalu
            dihapus. Hanya admin yang dapat melihatnya.
          </p>
          <h2>Menghapus akun</h2>
          <p>Hubungi admin untuk menghapus akun beserta seluruh datanya.</p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
