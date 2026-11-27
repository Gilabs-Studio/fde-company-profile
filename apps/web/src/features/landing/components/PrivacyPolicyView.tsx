import * as React from "react";
import { LegalDocumentLayout, type LegalTocItem } from "./LegalDocumentLayout";

const PRIVACY_TOC: LegalTocItem[] = [
  { id: "pendahuluan", label: "1. Pendahuluan" },
  { id: "pengendali-data", label: "2. Identitas Pengendali Data" },
  { id: "data-dikumpulkan", label: "3. Data yang Dikumpulkan" },
  { id: "tujuan-dasar", label: "4. Tujuan dan Dasar Pemrosesan" },
  { id: "penggunaan-data", label: "5. Penggunaan Data" },
  { id: "cookies-penyimpanan", label: "6. Cookies dan Penyimpanan Browser" },
  { id: "penerima-vendor", label: "7. Penerima Data dan Penyedia Layanan" },
  { id: "penyimpanan-transfer", label: "8. Penyimpanan dan Transfer Lintas Negara" },
  { id: "retensi-penghapusan", label: "9. Retensi dan Penghapusan Data" },
  { id: "keamanan", label: "10. Keamanan Data" },
  { id: "insiden-keamanan", label: "11. Penanganan Insiden Keamanan" },
  { id: "hak-subjek-data", label: "12. Hak Subjek Data Pribadi" },
  { id: "data-anak-spesifik", label: "13. Data Anak dan Data Pribadi Spesifik" },
  { id: "data-aplikasi-pelanggan", label: "14. Data Pelanggan dalam Aplikasi Buatan GiLabs" },
  { id: "tautan-pihak-ketiga", label: "15. Tautan Pihak Ketiga" },
  { id: "perubahan-kebijakan", label: "16. Perubahan Kebijakan" },
  { id: "kontak-pengaduan", label: "17. Kontak dan Pengaduan" },
];

export function PrivacyPolicyView() {
  return (
    <LegalDocumentLayout
      activePage="privacy"
      eyebrow="Kebijakan Privasi · UU PDP No. 27 Tahun 2022"
      title="Kebijakan Privasi GiLabs"
      effectiveDate="27 November 2026"
      summary="Kebijakan ini menjelaskan bagaimana PT Griya Innovations Labs (GiLabs) mengumpulkan, menggunakan, menyimpan, melindungi, dan menghapus Data Pribadi Anda pada situs gilabs.id serta portal langganan app.gilabs.id."
      toc={PRIVACY_TOC}
    >
      <section id="pendahuluan" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">1. Pendahuluan</h2>
        <p>
          Kebijakan Privasi ini menjelaskan bagaimana{" "}
          <strong className="text-foreground font-medium">PT Griya Innovations Labs</strong>{" "}
          (beroperasi dengan nama <strong className="text-foreground font-medium">GiLabs</strong>)
          mengumpulkan, menggunakan, menyimpan, mengungkapkan, dan melindungi Data Pribadi saat Anda
          mengunjungi <span className="text-foreground">gilabs.id</span>, membuat akun di portal{" "}
          <span className="text-foreground">app.gilabs.id</span>, memilih dan membayar paket
          langganan, mengirim permintaan pekerjaan (<em>request</em>), mengunggah berkas referensi,
          atau berkomunikasi dengan tim kami. Kebijakan ini disusun dengan memperhatikan Undang-Undang
          Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi (&ldquo;UU PDP&rdquo;) dan peraturan
          perundang-undangan terkait di Republik Indonesia.
        </p>
        <p>
          Kebijakan ini mengatur Data Pribadi yang diproses GiLabs untuk menjalankan website dan
          layanan langganan pengembangan perangkat lunak. Data pengguna akhir yang diproses di dalam
          aplikasi bisnis milik Pelanggan tunduk pada kebijakan privasi masing-masing Pelanggan serta
          Perjanjian Pemrosesan Data (<em>Data Processing Agreement</em> / DPA) tersendiri apabila
          GiLabs diberikan akses.
        </p>
      </section>

      <section id="pengendali-data" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">2. Identitas Pengendali Data</h2>
        <p>
          Pengendali Data Pribadi untuk data akun, calon pelanggan, transaksi langganan, komunikasi
          portal, dan penggunaan website adalah{" "}
          <strong className="text-foreground font-medium">PT Griya Innovations Labs</strong>,
          sepanjang kami menentukan tujuan dan cara pemrosesannya.
        </p>
        <div className="threads-container-raised p-5 space-y-2 text-xs">
          <p>
            <strong className="text-foreground font-medium">Badan Hukum:</strong> PT Griya Innovations
            Labs (beroperasi dengan nama GiLabs)
          </p>
          <p>
            <strong className="text-foreground font-medium">Website:</strong> https://gilabs.id ·
            Portal: https://app.gilabs.id
          </p>
          <p>
            <strong className="text-foreground font-medium">Email Privasi:</strong>{" "}
            <a
              href="mailto:hello@gilabs.id"
              className="text-foreground underline underline-offset-4 hover:opacity-80 cursor-pointer"
            >
              hello@gilabs.id
            </a>
          </p>
          <p>
            <strong className="text-foreground font-medium">Subjek Email:</strong> Permintaan Data
            Pribadi / Privasi
          </p>
        </div>
        <p>
          Dalam proyek aplikasi Pelanggan, Pelanggan bertindak sebagai Pengendali atas data pengguna
          akhirnya. GiLabs hanya bertindak sebagai Prosesor apabila memproses data berdasarkan
          instruksi terdokumentasi dari Pelanggan sesuai perjanjian proyek atau DPA.
        </p>
      </section>

      <section id="data-dikumpulkan" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">3. Data yang Dikumpulkan</h2>
        <p>
          Sesuai arsitektur portal GiLabs, kami mengumpulkan kategori data berikut secara proporsional:
        </p>
        <ol className="list-decimal pl-5 space-y-2.5">
          <li>
            <strong className="text-foreground font-medium">Identitas dan akun:</strong> nama
            lengkap, alamat email, nomor WhatsApp, nama perusahaan/organisasi, peran keanggotaan
            (<em>client owner</em> atau <em>client member</em>), preferensi notifikasi email, serta
            kata sandi yang disimpan hanya dalam bentuk <em>hash</em> kriptografi (Argon2id) —
            kami tidak pernah menyimpan kata sandi dalam bentuk teks biasa.
          </li>
          <li>
            <strong className="text-foreground font-medium">Transaksi dan penagihan:</strong> paket
            langganan (Starter, Growth, Scale), nomor dan rincian invoice, nominal transaksi (IDR),
            periode langganan, tanggal jatuh tempo, status pembayaran, referensi invoice Xendit,
            catatan webhook status pembayaran, serta bukti transfer bank manual (gambar/PDF) jika
            Anda mengunggahnya.
          </li>
          <li>
            <strong className="text-foreground font-medium">Permintaan, kolaborasi, dan aset:</strong>{" "}
            judul dan deskripsi permintaan fitur/perbaikan, kriteria penerimaan, roadmap fitur,
            komentar, pesan live chat pada ruang kerja (<em>workspace</em>), catatan rilis, serta
            berkas yang diunggah (referensi visual klien, bukti pengerjaan fitur, dan arsip kode
            sumber).
          </li>
          <li>
            <strong className="text-foreground font-medium">Data teknis dan keamanan:</strong> alamat
            IP, informasi <em>User-Agent</em> browser/perangkat, waktu akses terakhir sesi, token
            sesi dalam bentuk <em>hash</em>, log audit aktivitas mutasi akun/organisasi, serta log
            permintaan HTTP server untuk keamanan dan diagnostik.
          </li>
          <li>
            <strong className="text-foreground font-medium">Sumber pihak ketiga yang sah:</strong>{" "}
            status pembayaran dan konfirmasi transaksi dari penyedia gerbang pembayaran (Xendit) serta
            status pengiriman email transaksional.
          </li>
        </ol>
        <p>
          Jangan mengirim kata sandi sistem produksi, <em>private key</em>, data kesehatan, data anak,
          atau data keuangan pribadi melalui formulir umum, kolom komentar, maupun chat workspace.
        </p>
      </section>

      <section id="tujuan-dasar" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">4. Tujuan dan Dasar Pemrosesan</h2>
        <p>Kami memproses Data Pribadi untuk tujuan berikut:</p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>membuat, memverifikasi, dan mengelola akun pengguna serta organisasi Pelanggan;</li>
          <li>menyediakan layanan pengembangan software berlangganan dan mengerjakan backlog request;</li>
          <li>menerbitkan invoice, memproses pembayaran melalui Xendit atau verifikasi transfer manual, serta pencatatan administrasi/perpajakan;</li>
          <li>mengirim email transaksional wajib keamanan (reset kata sandi, undangan tim) dan notifikasi operasional yang dapat Anda atur preferensinya;</li>
          <li>menjaga keamanan sistem, isolasi data antar-organisasi, pencatatan audit, serta mencegah penyalahgunaan;</li>
          <li>memelihara keandalan portal dan memenuhi kewajiban hukum yang berlaku di Indonesia.</li>
        </ul>
        <p>
          Dasar pemrosesan kami meliputi pelaksanaan perjanjian atau langkah pra-kontrak, pemenuhan
          kewajiban hukum, persetujuan sah Anda, serta kepentingan sah yang proporsional sebagaimana
          diatur dalam UU PDP. Apabila pemrosesan didasarkan pada persetujuan, Anda berhak menarik
          persetujuan tersebut sewaktu-waktu.
        </p>
      </section>

      <section id="penggunaan-data" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">5. Penggunaan Data</h2>
        <p>
          Data digunakan untuk autentikasi akun, pengelolaan slot kapasitas langganan, pengerjaan dan
          peninjauan permintaan fitur, komunikasi operasional melalui portal maupun WhatsApp, dukungan
          teknis, keamanan, penagihan, dan pemenuhan kewajiban hukum.{" "}
          <strong className="text-foreground font-medium">
            GiLabs tidak menjual atau menyewakan Data Pribadi Anda kepada pihak mana pun.
          </strong>
        </p>
      </section>

      <section id="cookies-penyimpanan" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">
          6. Cookies dan Penyimpanan Browser
        </h2>
        <p>
          Saat ini website dan portal GiLabs hanya menggunakan cookie esensial dan penyimpanan lokal
          browser (<code>localStorage</code>) yang diperlukan untuk autentikasi sesi serta preferensi
          antarmuka. Kami <strong className="text-foreground font-medium">tidak</strong> memasang
          pixel iklan atau pelacak perilaku pihak ketiga.
        </p>
        <div className="overflow-x-auto threads-container-raised">
          <table className="w-full text-left text-xs border-collapse">
            <caption className="sr-only">
              Daftar cookies dan penyimpanan browser yang digunakan GiLabs
            </caption>
            <thead>
              <tr className="border-b border-border/60 text-foreground">
                <th scope="col" className="py-3 px-4 font-semibold">
                  Nama &amp; Jenis
                </th>
                <th scope="col" className="py-3 px-4 font-semibold">
                  Penyedia
                </th>
                <th scope="col" className="py-3 px-4 font-semibold">
                  Tujuan
                </th>
                <th scope="col" className="py-3 px-4 font-semibold">
                  Durasi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              <tr>
                <td className="py-3 px-4 font-mono text-foreground">gilabs_session (Cookie HttpOnly)</td>
                <td className="py-3 px-4">GiLabs (First-party)</td>
                <td className="py-3 px-4">Autentikasi dan pemeliharaan sesi login portal secara aman.</td>
                <td className="py-3 px-4">Maksimal 30 hari (idle timeout 7 hari), dihapus saat logout.</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-mono text-foreground">gilabs-theme (localStorage)</td>
                <td className="py-3 px-4">GiLabs (First-party)</td>
                <td className="py-3 px-4">Menyimpan preferensi tema tampilan gelap atau terang.</td>
                <td className="py-3 px-4">Persisten sampai diubah atau dihapus oleh browser Anda.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Menonaktifkan cookie esensial melalui pengaturan browser akan mencegah Anda masuk dan
          menggunakan fitur portal klien.
        </p>
      </section>

      <section id="penerima-vendor" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">
          7. Penerima Data dan Penyedia Layanan
        </h2>
        <p>
          Kami hanya membagikan Data Pribadi secara terbatas kepada penyedia layanan teknis yang
          diperlukan untuk menjalankan operasional portal:
        </p>
        <div className="overflow-x-auto threads-container-raised">
          <table className="w-full text-left text-xs border-collapse">
            <caption className="sr-only">
              Daftar penyedia layanan dan subprosesor GiLabs
            </caption>
            <thead>
              <tr className="border-b border-border/60 text-foreground">
                <th scope="col" className="py-3 px-4 font-semibold">
                  Penyedia
                </th>
                <th scope="col" className="py-3 px-4 font-semibold">
                  Kategori Data
                </th>
                <th scope="col" className="py-3 px-4 font-semibold">
                  Tujuan Pemrosesan
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              <tr>
                <td className="py-3 px-4 font-medium text-foreground">Xendit</td>
                <td className="py-3 px-4">Email pembayar, ID invoice/organisasi, nominal IDR, deskripsi paket</td>
                <td className="py-3 px-4">Pemrosesan pembayaran langganan (VA, QRIS, Kartu, E-Wallet) dan verifikasi status transaksi.</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-medium text-foreground">Cloudflare R2</td>
                <td className="py-3 px-4">Berkas unggahan aset proyek, referensi visual, arsip kode, dan bukti transfer</td>
                <td className="py-3 px-4">Penyimpanan objek terkelola dengan retensi dan penghapusan otomatis.</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-medium text-foreground">Resend / Layanan SMTP</td>
                <td className="py-3 px-4">Alamat email, nama penerima, isi notifikasi transaksional</td>
                <td className="py-3 px-4">Pengiriman email reset kata sandi, undangan tim, status request, rilis, dan tagihan.</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-medium text-foreground">Infrastruktur Server &amp; Database (PostgreSQL)</td>
                <td className="py-3 px-4">Data akun, organisasi, backlog, pesan workspace, invoice, dan log audit</td>
                <td className="py-3 px-4">Hosting aplikasi web, API, dan penyimpanan basis data operasional portal.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Kami juga dapat mengungkapkan data kepada penasihat hukum/audit yang terikat kerahasiaan
          atau otoritas berwenang apabila diwajibkan oleh perintah hukum yang sah.
        </p>
      </section>

      <section id="penyimpanan-transfer" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">
          8. Penyimpanan dan Transfer Lintas Negara
        </h2>
        <p>
          Data operasional portal disimpan pada infrastruktur server dan database PostgreSQL serta
          penyimpanan objek Cloudflare R2 yang dikonfigurasi oleh GiLabs. Karena beberapa penyedia
          layanan infrastruktur global (seperti Cloudflare R2 dan Resend) dapat memproses data di
          luar wilayah Indonesia, setiap transfer Data Pribadi lintas negara dilakukan dengan
          memperhatikan persyaratan UU PDP dan perlindungan kontraktual maupun teknis yang setara.
        </p>
        <p>
          Untuk aplikasi bisnis yang dibangun GiLabs bagi Pelanggan, aplikasi dan basis data produksi
          dijalankan langsung pada server atau akun cloud milik Pelanggan sendiri sehingga kendali
          lokasi penyimpanan data produksi sepenuhnya berada pada Pelanggan.
        </p>
      </section>

      <section id="retensi-penghapusan" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">
          9. Retensi dan Penghapusan Data
        </h2>
        <p>
          Kami menyimpan Data Pribadi hanya selama diperlukan untuk tujuan pemrosesan, pelaksanaan
          langganan, keamanan, serta kepatuhan hukum. Jadwal retensi aktual yang diterapkan sistem
          portal GiLabs adalah sebagai berikut:
        </p>
        <div className="overflow-x-auto threads-container-raised">
          <table className="w-full text-left text-xs border-collapse">
            <caption className="sr-only">
              Jadwal retensi data sistem GiLabs
            </caption>
            <thead>
              <tr className="border-b border-border/60 text-foreground">
                <th scope="col" className="py-3 px-4 font-semibold">
                  Jenis Data
                </th>
                <th scope="col" className="py-3 px-4 font-semibold">
                  Masa Retensi Aktual
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              <tr>
                <td className="py-3 px-4 font-medium text-foreground">Sesi login aktif</td>
                <td className="py-3 px-4">Maksimal 30 hari absolut atau 7 hari tidak aktif; dihapus segera saat keluar (logout).</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-medium text-foreground">Token reset kata sandi &amp; undangan tim</td>
                <td className="py-3 px-4">Token reset berlaku 1 jam; token undangan organisasi berlaku 7 hari.</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-medium text-foreground">Berkas media &amp; referensi visual unggahan</td>
                <td className="py-3 px-4">File biner dihapus otomatis dari penyimpanan setelah 30 hari; metadata dihapus permanen dari database setelah 180 hari (pembersihan otomatis berkala setiap 60 menit).</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-medium text-foreground">Arsip kode sumber (asset deliverable)</td>
                <td className="py-3 px-4">File biner dihapus otomatis dari penyimpanan setelah 90 hari; metadata dihapus permanen setelah 180 hari.</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-medium text-foreground">Akun, organisasi, backlog &amp; pesan workspace</td>
                <td className="py-3 px-4">Disimpan selama akun aktif dan hingga permintaan penutupan/penghapusan diproses sesuai kewajiban hukum.</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-medium text-foreground">Invoice, catatan pembayaran &amp; log audit</td>
                <td className="py-3 px-4">Disimpan sesuai ketentuan retensi dokumen keuangan/perpajakan Indonesia dan kebutuhan keamanan atau pembuktian sengketa.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Setelah masa retensi berakhir atau permintaan penghapusan yang sah disetujui, data akan
          dihapus, dimusnahkan, atau dianonimkan secara aman kecuali penyimpanan lanjutan diwajibkan
          oleh hukum.
        </p>
      </section>

      <section id="keamanan" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">10. Keamanan Data</h2>
        <p>
          Kami menerapkan pengendalian teknis dan organisasional yang terukur sesuai risiko, termasuk:
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <em>Hashing</em> kata sandi menggunakan <strong className="text-foreground font-medium">Argon2id</strong>{" "}
            dengan <em>salt</em> acak per pengguna;
          </li>
          <li>
            Penyimpanan token sesi, undangan, dan reset kata sandi hanya dalam bentuk <em>hash</em>,
            serta cookie sesi <code>HttpOnly</code> dan <code>SameSite=Lax</code>;
          </li>
          <li>
            Enkripsi kredensial sensitif menggunakan <strong className="text-foreground font-medium">AES-256-GCM</strong>{" "}
            dan enkripsi transmisi melalui HTTPS/TLS (HSTS);
          </li>
          <li>
            Isolasi data ketat antar-organisasi (<em>multi-tenant isolation</em>) sehingga setiap
            akses lintas organisasi ditolak;
          </li>
          <li>
            Proteksi CSRF pada seluruh mutasi API, verifikasi <em>webhook</em> pembayaran secara{" "}
            <em>constant-time</em>, validasi <em>magic bytes</em> pada unggahan berkas, header
            keamanan HTTP (CSP, X-Frame-Options, X-Content-Type-Options), serta pencatatan audit.
          </li>
        </ul>
        <p>
          Meskipun kami menerapkan langkah pengamanan yang wajar, tidak ada metode transmisi atau
          penyimpanan elektronik yang dapat dijamin 100% bebas risiko.
        </p>
      </section>

      <section id="insiden-keamanan" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">11. Penanganan Insiden Keamanan</h2>
        <p>
          Apabila terjadi kegagalan pelindungan Data Pribadi yang memenuhi kriteria pemberitahuan
          menurut UU PDP, GiLabs akan segera melakukan investigasi, mitigasi, dan menyampaikan
          pemberitahuan tertulis kepada Subjek Data Pribadi yang terdampak dan/atau otoritas berwenang
          dalam tenggat waktu sesuai peraturan yang berlaku. Apabila GiLabs bertindak sebagai Prosesor,
          kami akan memberitahu Pelanggan selaku Pengendali sesuai perjanjian proyek atau DPA.
        </p>
      </section>

      <section id="hak-subjek-data" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">12. Hak Subjek Data Pribadi</h2>
        <p>Sesuai ketentuan UU PDP, Anda berhak untuk:</p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>mendapatkan informasi mengenai kejelasan identitas, dasar kepentingan hukum, tujuan permintaan dan penggunaan Data Pribadi, serta akuntabilitas kami;</li>
          <li>melengkapi, memperbarui, dan/atau memperbaiki kesalahan atau ketidakakuratan Data Pribadi;</li>
          <li>mengakses dan memperoleh salinan Data Pribadi Anda;</li>
          <li>mengakhiri pemrosesan, menghapus, dan/atau memusnahkan Data Pribadi sesuai hukum;</li>
          <li>menarik kembali persetujuan pemrosesan Data Pribadi yang telah diberikan;</li>
          <li>menunda atau membatasi pemrosesan Data Pribadi secara proporsional sesuai ketentuan hukum;</li>
          <li>mengajukan keberatan atas keputusan yang didasarkan semata-mata pada pemrosesan otomatis yang menimbulkan akibat hukum atau dampak signifikan;</li>
          <li>menggugat dan menerima ganti rugi atas pelanggaran pemrosesan Data Pribadi sesuai peraturan perundang-undangan.</li>
        </ul>
        <p>
          Untuk menggunakan hak-hak tersebut, kirimkan permintaan ke{" "}
          <a
            href="mailto:hello@gilabs.id"
            className="text-foreground underline underline-offset-4 hover:opacity-80 cursor-pointer"
          >
            hello@gilabs.id
          </a>{" "}
          dengan subjek &ldquo;Permintaan Hak Data Pribadi&rdquo;. Kami dapat meminta verifikasi
          identitas yang wajar sebelum memproses permintaan Anda.
        </p>
      </section>

      <section id="data-anak-spesifik" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">
          13. Data Anak dan Data Pribadi Spesifik
        </h2>
        <p>
          Layanan GiLabs ditujukan untuk keperluan bisnis (B2B) dan tidak ditujukan secara khusus
          untuk anak di bawah umur. Formulir pendaftaran dan portal GiLabs tidak dirancang untuk
          mengumpulkan Data Pribadi yang bersifat spesifik (seperti data kesehatan, biometrik,
          genetika, catatan kejahatan, atau data keuangan pribadi). Apabila suatu proyek Pelanggan
          memerlukan pemrosesan data tersebut, hal itu wajib diatur terpisah dalam DPA dan dilindungi
          pengamanan khusus.
        </p>
      </section>

      <section id="data-aplikasi-pelanggan" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">
          14. Data Pelanggan dalam Aplikasi Buatan GiLabs
        </h2>
        <p>
          Pelanggan bertanggung jawab penuh atas tujuan, dasar hukum, pemberitahuan privasi, dan
          persetujuan bagi data pengguna akhir yang dikumpulkan melalui aplikasi milik Pelanggan.
          Apabila GiLabs diberikan akses ke lingkungan Pelanggan untuk pengembangan atau pemeliharaan,
          GiLabs bertindak sebagai Prosesor berdasarkan instruksi Pelanggan.
        </p>
        <p>
          Kecuali disepakati lain secara tertulis, GiLabs tidak menggunakan data produksi Pelanggan
          untuk demo, portofolio, pemasaran, maupun pelatihan model kecerdasan buatan (AI).
        </p>
      </section>

      <section id="tautan-pihak-ketiga" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">15. Tautan Pihak Ketiga</h2>
        <p>
          Website atau portal GiLabs dapat memuat tautan ke layanan pihak ketiga (seperti halaman
          pembayaran Xendit). Praktik privasi situs pihak ketiga tunduk pada kebijakan privasi
          masing-masing penyedia di luar kendali GiLabs.
        </p>
      </section>

      <section id="perubahan-kebijakan" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">16. Perubahan Kebijakan</h2>
        <p>
          Kami dapat memperbarui Kebijakan Privasi ini sewaktu-waktu untuk menyesuaikan dengan
          perubahan layanan, vendor teknis, atau peraturan hukum. Versi terbaru beserta tanggal
          berlaku akan selalu ditampilkan di halaman ini. Untuk perubahan material, kami akan
          menyampaikan pemberitahuan melalui email terdaftar atau pengumuman di portal.
        </p>
      </section>

      <section id="kontak-pengaduan" className="space-y-3 scroll-mt-24">
        <h2 className="text-lg font-semibold text-foreground">17. Kontak dan Pengaduan</h2>
        <div className="threads-container-raised p-5 space-y-1.5 text-xs">
          <p className="text-foreground font-semibold">Tim Privasi GiLabs</p>
          <p className="text-foreground">PT Griya Innovations Labs</p>
          <p>
            Email:{" "}
            <a
              href="mailto:hello@gilabs.id"
              className="text-foreground underline underline-offset-4 hover:opacity-80 cursor-pointer"
            >
              hello@gilabs.id
            </a>
          </p>
          <p>Website: https://gilabs.id</p>
        </div>
        <p>
          Anda juga berhak mengajukan pengaduan atau menyelesaikan sengketa melalui lembaga/otoritas
          pelindungan data pribadi yang berwenang sesuai hukum Republik Indonesia.
        </p>
      </section>
    </LegalDocumentLayout>
  );
}
