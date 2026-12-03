import * as React from "react";
import { Link } from "@/i18n/routing";
import { LegalDocumentLayout, type LegalTocItem } from "./LegalDocumentLayout";

const TERMS_TOC: LegalTocItem[] = [
  { id: "ruang-lingkup", label: "1. Ruang Lingkup Layanan" },
  { id: "akun-organisasi", label: "2. Akun dan Organisasi" },
  { id: "paket-kapasitas", label: "3. Paket Langganan dan Kapasitas Aktif" },
  { id: "penagihan-pembayaran", label: "4. Penagihan, Pembayaran, dan Perpanjangan" },
  { id: "hak-kekayaan-intelektual", label: "5. Kepemilikan Kode Sumber dan Data" },
  { id: "infrastruktur-pihak-ketiga", label: "6. Infrastruktur dan Layanan Pihak Ketiga" },
  { id: "kewajiban-pelanggan", label: "7. Kewajiban dan Penggunaan yang Dilarang" },
  { id: "retensi-aset", label: "8. Retensi Berkas di Portal" },
  { id: "jeda-pembatalan", label: "9. Jeda, Perubahan Paket, dan Pembatalan" },
  { id: "kerahasiaan-privasi", label: "10. Kerahasiaan dan Pelindungan Data" },
  { id: "batasan-tanggung-jawab", label: "11. Batasan Tanggung Jawab" },
  { id: "hukum-berlaku", label: "12. Hukum yang Berlaku dan Penyelesaian Sengketa" },
  { id: "kontak", label: "13. Kontak" },
];

export function TermsOfUseView() {
  return (
    <LegalDocumentLayout
      activePage="terms"
      eyebrow="Syarat & Ketentuan Layanan"
      title="Syarat & Ketentuan Penggunaan GiLabs"
      effectiveDate="27 November 2026"
      summary="Syarat & Ketentuan ini mengatur penggunaan website gilabs.id, portal klien app.gilabs.id, serta layanan pengembangan perangkat lunak berlangganan yang disediakan oleh PT Griya Innovations Labs (GiLabs)."
      toc={TERMS_TOC}
    >
      <section id="ruang-lingkup" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">1. Ruang Lingkup Layanan</h2>
        <p>
          Dengan mendaftar akun, melakukan checkout, atau menggunakan layanan{" "}
          <strong className="text-foreground font-medium">GiLabs</strong> yang dioperasikan oleh{" "}
          <strong className="text-foreground font-medium">PT Griya Innovations Labs</strong>, Anda
          (baik sebagai individu yang mewakili badan usaha maupun perusahaan/organisasi Pelanggan)
          menyetujui untuk terikat pada Syarat &amp; Ketentuan ini serta{" "}
          <Link
            href="/privacy"
            className="text-foreground underline underline-offset-4 hover:opacity-80 cursor-pointer"
          >
            Kebijakan Privasi GiLabs
          </Link>
          .
        </p>
        <p>
          GiLabs menyediakan layanan pengembangan perangkat lunak berbasis langganan bulanan yang
          dikelola melalui portal klien (<em>backlog request</em>, penjadwalan roadmap, ruang
          komunikasi workspace, pengelolaan aset deliverable, catatan rilis, dan penagihan).
        </p>
      </section>

      <section id="akun-organisasi" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">2. Akun dan Organisasi</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            Anda wajib memberikan informasi yang akurat dan terkini saat pendaftaran (email aktif,
            nomor WhatsApp, serta nama organisasi).
          </li>
          <li>
            Anda bertanggung jawab menjaga kerahasiaan kata sandi dan seluruh aktivitas yang terjadi
            di bawah akun atau organisasi Anda, termasuk anggota tim yang Anda undang melalui portal.
          </li>
          <li>
            GiLabs berhak menangguhkan sementara akses organisasi apabila terdeteksi pelanggaran
            keamanan, penyalahgunaan layanan, atau kewajiban pembayaran yang tertunda sesuai
            pemberitahuan tertulis.
          </li>
        </ul>
      </section>

      <section id="paket-kapasitas" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">
          3. Paket Langganan dan Kapasitas Aktif
        </h2>
        <p>
          Pelanggan dapat memasukkan permintaan (<em>request</em>) tanpa batas ke dalam antrean
          backlog portal kapan saja. Namun, pengerjaan aktif berjalan sesuai kapasitas slot paralel
          paket yang dipilih:
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong className="text-foreground font-medium">Starter:</strong> 1 tugas* aktif dalam
            satu waktu untuk semua jenis aplikasi &amp; fitur tanpa batas cakupan, dengan estimasi
            progres 3–7 hari kerja per tugas* dan respons portal asinkron maksimal 2 hari kerja.
          </li>
          <li>
            <strong className="text-foreground font-medium">Growth:</strong> 2 tugas* aktif paralel
            untuk semua jenis aplikasi &amp; fitur tanpa batas cakupan, dengan pembaruan progres
            rutin tiap 2–4 hari kerja dan respons portal berkala maksimal 1 hari kerja.
          </li>
          <li>
            <strong className="text-foreground font-medium">Scale:</strong> hingga 4 tugas* aktif
            paralel untuk semua jenis aplikasi &amp; fitur tanpa batas cakupan, dilengkapi review
            arsitektur dan jalur komunikasi prioritas pada hari kerja yang sama. Paket Scale
            menyediakan kapasitas paralel yang lebih besar dari tim engineering GiLabs, bukan
            penempatan tim eksklusif penuh waktu (<em>dedicated full-time headcount</em>).
          </li>
        </ul>
        <p>
          Estimasi waktu pengerjaan dan rincian roadmap untuk setiap permintaan akan dikonfirmasi oleh
          tim engineering GiLabs melalui portal sebelum atau saat pengerjaan dimulai.
        </p>
      </section>

      <section id="penagihan-pembayaran" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">
          4. Penagihan, Pembayaran, dan Perpanjangan
        </h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            Biaya langganan ditagihkan di muka per siklus bulanan dalam mata uang Rupiah (IDR)
            sesuai paket yang dipilih saat checkout atau penyesuaian paket di portal.
          </li>
          <li>
            Pembayaran diproses melalui gerbang pembayaran resmi <strong className="text-foreground font-medium">Xendit</strong>{" "}
            (Virtual Account, QRIS, Kartu Kredit, atau E-Wallet) atau melalui unggah bukti transfer
            bank manual yang diverifikasi oleh tim keuangan GiLabs.
          </li>
          <li>
            Layanan langganan aktif setelah pembayaran terkonfirmasi. Saat ini GiLabs{" "}
            <strong className="text-foreground font-medium">tidak menerapkan auto-debit otomatis</strong>;
            perpanjangan siklus berikutnya dilakukan berdasarkan penerbitan dan pelunasan invoice
            periode terkait.
          </li>
          <li>
            Biaya langganan yang telah dibayarkan untuk siklus berjalan bersifat non-refundable
            setelah pengerjaan atau alokasi kapasitas dimulai, kecuali disepakati lain secara
            tertulis atau terjadi kegagalan layanan yang sepenuhnya disebabkan oleh GiLabs.
          </li>
        </ul>
      </section>

      <section id="hak-kekayaan-intelektual" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">
          5. Kepemilikan Kode Sumber dan Data
        </h2>
        <p>
          Setelah pembayaran tagihan terkait dilunasi, seluruh <em>source code</em> khusus, repositori
          Git, skema database, dan aset aplikasi yang dibangun khusus untuk Pelanggan menjadi{" "}
          <strong className="text-foreground font-medium">100% milik Pelanggan</strong> sejak hari
          pertama, tanpa biaya lisensi berulang maupun <em>vendor lock-in</em>.
        </p>
        <p>
          Hak kekayaan intelektual atas pustaka sumber terbuka (<em>open-source</em>) pihak ketiga
          tetap tunduk pada lisensi masing-masing, dan hak atas platform portal GiLabs sendiri tetap
          dimiliki oleh PT Griya Innovations Labs.
        </p>
      </section>

      <section id="infrastruktur-pihak-ketiga" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">
          6. Infrastruktur dan Layanan Pihak Ketiga
        </h2>
        <p>
          Harga paket langganan GiLabs mencakup jasa pengembangan perangkat lunak dan tidak termasuk
          biaya pihak ketiga seperti sewa server/VPS/cloud, domain, layanan email transaksional,
          payment gateway, WhatsApp Business API, migrasi data skala besar, maupun audit keamanan
          eksternal di luar ruang lingkup paket. Seluruh akun infrastruktur produksi didaftarkan atas
          nama dan dibayarkan langsung oleh Pelanggan agar kendali penuh tetap berada di tangan
          Pelanggan.
        </p>
      </section>

      <section id="kewajiban-pelanggan" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">
          7. Kewajiban dan Penggunaan yang Dilarang
        </h2>
        <p>Pelanggan berkewajiban untuk:</p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>memberikan spesifikasi, umpan balik, dan akses lingkungan staging/produksi yang diperlukan secara tepat waktu;</li>
          <li>memastikan seluruh materi, teks, gambar, dan data yang diserahkan ke GiLabs tidak melanggar hak kekayaan intelektual pihak lain atau hukum yang berlaku;</li>
          <li>tidak menggunakan layanan GiLabs untuk membangun perangkat lunak ilegal, penipuan, malware, perjudian daring, atau aktivitas yang melanggar peraturan Republik Indonesia.</li>
        </ul>
      </section>

      <section id="retensi-aset" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">8. Retensi Berkas di Portal</h2>
        <p>
          Untuk menjaga keamanan dan efisiensi ruang penyimpanan, portal GiLabs menerapkan penghapusan
          otomatis atas berkas biner unggahan: berkas media dan referensi visual disimpan selama 30
          hari, sedangkan arsip kode sumber deliverable disimpan selama 90 hari sejak diunggah.
          Pelanggan disarankan mengunduh arsip atau memastikan seluruh kode sudah tersinkronisasi ke
          repositori Git milik Pelanggan sebelum masa retensi berakhir.
        </p>
      </section>

      <section id="jeda-pembatalan" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">
          9. Jeda, Perubahan Paket, dan Pembatalan
        </h2>
        <p>
          Pelanggan dapat menaikkan paket kapan saja, menurunkan paket pada siklus tagihan berikutnya,
          atau berhenti berlangganan tanpa penalti. Apabila Pelanggan berhenti berlangganan, seluruh
          kode sumber dan aplikasi yang telah diserahkan serta berjalan di server Pelanggan tetap
          menjadi milik Pelanggan dan dapat terus dioperasikan secara mandiri.
        </p>
      </section>

      <section id="kerahasiaan-privasi" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">
          10. Kerahasiaan dan Pelindungan Data
        </h2>
        <p>
          Masing-masing pihak wajib menjaga kerahasiaan informasi bisnis, kode sumber, kredensial, dan
          dokumen proyek yang dipertukarkan selama masa langganan maupun setelahnya. Pemrosesan Data
          Pribadi diatur lebih lanjut dalam{" "}
          <Link
            href="/privacy"
            className="text-foreground underline underline-offset-4 hover:opacity-80 cursor-pointer"
          >
            Kebijakan Privasi GiLabs
          </Link>
          .
        </p>
      </section>

      <section id="batasan-tanggung-jawab" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">11. Batasan Tanggung Jawab</h2>
        <p>
          GiLabs berupaya melaksanakan setiap pengerjaan dengan standar rekayasa perangkat lunak yang
          baik, review kode, dan pengujian. Namun, sejauh diizinkan oleh hukum yang berlaku, PT Griya
          Innovations Labs tidak bertanggung jawab atas kerugian tidak langsung, kehilangan keuntungan,
          gangguan layanan penyedia pihak ketiga (server/cloud/payment gateway/ISP), maupun kesalahan
          operasional pada infrastruktur yang dikelola Pelanggan. Total tanggung jawab kumulatif
          GiLabs atas klaim yang timbul dari layanan ini dibatasi maksimal sebesar biaya langganan
          yang dibayarkan Pelanggan dalam 1 (satu) bulan terakhir sebelum kejadian.
        </p>
      </section>

      <section id="hukum-berlaku" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">
          12. Hukum yang Berlaku dan Penyelesaian Sengketa
        </h2>
        <p>
          Syarat &amp; Ketentuan ini diatur dan ditafsirkan berdasarkan hukum Negara Republik
          Indonesia. Setiap perselisihan yang timbul akan diupayakan penyelesaiannya secara musyawarah
          mufakat terlebih dahulu sebelum ditempuh melalui mekanisme hukum yang berlaku di Indonesia.
        </p>
      </section>

      <section id="kontak" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">13. Kontak</h2>
        <div className="threads-container-raised p-5 space-y-1.5 text-xs">
          <p className="text-foreground font-semibold">PT Griya Innovations Labs (GiLabs)</p>
          <p>
            Email dukungan:{" "}
            <a
              href="mailto:hello@gilabs.id"
              className="text-foreground underline underline-offset-4 hover:opacity-80 cursor-pointer"
            >
              hello@gilabs.id
            </a>
          </p>
          <p>Website: https://gilabs.id</p>
        </div>
      </section>
    </LegalDocumentLayout>
  );
}
