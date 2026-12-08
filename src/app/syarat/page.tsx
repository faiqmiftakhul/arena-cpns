import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { getViewer } from "@/lib/access";
import { rupiah } from "@/lib/payment";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Syarat & Ketentuan" };

export default async function TermsPage() {
  const [user, s] = await Promise.all([getViewer(), getSettings()]);
  return (
    <>
      <SiteHeader user={user} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <h1 className="text-2xl font-bold">Syarat &amp; Ketentuan</h1>
        <div className="mt-5 space-y-4 text-grey [&_h2]:mt-6 [&_h2]:font-semibold [&_h2]:text-ink">
          <p>Dengan memakai Arena CPNS, kamu menyetujui ketentuan berikut.</p>
          <h2>Layanan</h2>
          <p>
            Arena CPNS menyediakan try out SKD CPNS untuk latihan mandiri. Arena CPNS bukan situs resmi BKN atau
            KemenPANRB, dan skor di sini tidak memengaruhi hasil seleksi resmi.
          </p>
          <h2>Harga dan masa akses</h2>
          <p>
            Harga akses saat ini {s.price > 0 ? rupiah(s.price) : "ditentukan admin"} ditambah kode unik maksimal Rp999.
            Akses aktif selama {s.accessDays} hari sejak pembayaran diverifikasi admin, dan bisa diperpanjang dengan
            pembayaran baru.
          </p>
          <h2>Pembayaran dan pengembalian dana</h2>
          <p>
            Pembayaran dilakukan lewat transfer manual ke rekening yang tercantum di halaman pembayaran, lalu
            diverifikasi admin paling lama 1×24 jam. Pengembalian dana hanya diberikan bila akses tidak diaktifkan dalam
            3×24 jam setelah konfirmasi yang valid. Hubungi admin untuk mengajukannya.
          </p>
          <h2>Penggunaan soal</h2>
          <p>
            Soal dan pembahasan hanya untuk penggunaan pribadi. Dilarang menyalin, menjual, atau menyebarkan ulang. Akun
            yang melanggar dapat diblokir tanpa pengembalian dana.
          </p>
          <h2>Akun</h2>
          <p>Satu akun Google untuk satu orang. Admin dapat mencabut akses akun yang dipakai bersama.</p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
