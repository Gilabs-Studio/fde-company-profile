# Playbook Menulis Seperti Manusia (Anti-AI-Slop & Lolos Detektor AI)

Dokumen ini adalah panduan wajib bagi agent dan penulis konten GiLabs (`gilabs.id`) agar setiap studi kasus, halaman solusi, dan artikel blog benar-benar terasa ditulis manusia, mudah dicerna pemilik bisnis awam, dan tidak terbaca sebagai teks AI generik di alat seperti GPTZero.

Panduan ini dirangkum dari empat referensi utama (*Dinu Maha Kumarage - How to Stop Writing AI Slop*, *Henrik Kniberg / Abundly - How to not AI Slop*, *HubSpot - How to Use AI to Write a Blog Post*, *LightSite AI - How to Write Content With AI Without AI Slop*), gaya editorial *Linear*, serta aturan anti-slop di repositori ini.

---

## 0. Mengapa Konten AI Sering Gagal di SEO?

Kegagalan konten AI di mesin pencari terjadi karena konten hasil copy-paste melanggar standar kualitas Google, bukan semata karena terdeteksi ditulis mesin:

1. **Minim E-E-A-T (Experience, Expertise, Authoritativeness, Trustworthiness):** AI tidak memiliki pengalaman langsung (*first-hand experience*). Artikel yang hanya merangkum ulang halaman lain tanpa studi kasus nyata, detail situasi kerja, data unik, atau sudut pandang praktisi dianggap tidak memberi nilai tambah.
2. **Scaled Content Abuse:** Google menindak tegas situs yang memproduksi konten secara massal (baik memakai AI maupun manusia) demi mengejar peringkat tanpa memikirkan manfaat bagi pembaca.
3. **Pengalaman Pengguna (UX) Buruk:** Tulisan AI mentah cenderung generik, berputar-putar (*fluff*), dan penuh diksi klise. Pengunjung cepat menutup halaman, yang menjadi sinyal negatif bagi relevansi konten.
4. **Risiko Halusinasi:** Fakta yang salah, angka karangan, atau informasi kedaluwarsa merusak kredibilitas situs di mata pembaca maupun mesin pencari.

---

## 1. Kenapa Tulisan Masih Terdeteksi 100% AI Meski Tanpa Buzzword?

Banyak tulisan lolos dari larangan kata klise seperti *"di era digital"* atau *"game-changer"*, tetapi tetap langsung ketahuan AI karena **pola struktur dan ritmenya terlalu mulus serta seragam**:

1. **Keseragaman antar artikel ("meh uniformity"):** Semua artikel memakai kerangka H2 yang sama persis (*"Tiga alasan..."*, *"Begini alur kerja..."*, *"Empat hal yang perlu disiapkan..."*). Pembaca dan detektor AI langsung membaca pola mesinnya.
2. **Konstruksi kontras berulang (`Bukan X, tapi/melainkan Y`):** Model bahasa sangat gemar menulis *"Bukan karena tim malas, tapi karena datanya terpisah"* atau *"Tidak menghapus data, melainkan membuat revisi"*. Manusia biasanya langsung menyatakan faktanya.
3. **Pembuka pura-pura jujur (Fake-Candid Openers):** Frasa seperti *"Jujur saja,"*, *"Terus terang,"*, atau *"Faktanya,"* dipakai AI untuk berpura-pura akrab sebelum menyampaikan poin biasa.
4. **Daftar mekanis berpola `Label: penjelasan`:** Menulis 3 atau lebih poin beruntun berbentuk `1. Selisih stok: admin gudang...` lalu `2. Input ulang: staf harus...` adalah sidik jari LLM yang sangat kuat, baik memakai bold maupun teks polos.
5. **Kata sambung penjaga alur khas mesin:** Memulai kalimat berturut-turut dengan *"Selain itu,"*, *"Di sisi lain,"*, *"Sementara itu,"*, *"Akibatnya,"*, *"Dengan demikian,"*, atau *"Lebih jauh lagi,"*.
6. **Jargon teknis yang bocor ke pembaca bisnis:** Menyebut nama framework, database, atau istilah programmer saat berbicara ke pemilik toko, pabrik, atau restoran.

---

## 2. Tabel Perbaikan: Pola AI vs Tulisan Manusia

| Pola AI (Dilarang) | Kenapa Terasa AI | Versi Manusia (Gunakan Ini) |
| :--- | :--- | :--- |
| *"Jujur saja, tidak semua usaha butuh aplikasi sendiri."* | Pembuka teatrikal pura-pura jujur (`FAKE_CANDID_OPENER`) | *"Tidak semua usaha butuh aplikasi sendiri."* |
| *"Masalahnya bukan karena tim malas, tapi karena datanya terpisah."* | Paralelisme negatif khas LLM (`NEGATIVE_PARALLELISM_CLUSTER`) | *"Tim sebenarnya sudah kerja keras, hanya saja datanya memang tersebar di empat tempat."* |
| *"Aplikasi tidak menghapus catatan lama, melainkan menyimpan revisinya."* | Pola `tidak X, melainkan Y` (`NEGATIVE_PARALLELISM_CLUSTER`) | *"Catatan lama tetap tersimpan, lalu perubahannya dicatat sebagai revisi baru."* |
| `1. Stok selisih: admin belum catat...`<br>`2. Input ulang: kasir salin...`<br>`3. Laporan telat: pemilik tunggu...` | Daftar mekanis `Label: penjelasan` beruntun (`LABEL_COLON_LIST_TEMPLATE`) | Tulis sebagai paragraf pendek mengalir, atau daftar kalimat langsung tanpa format `Label:`. |
| *"Selain itu, tim keuangan juga kesulitan... Di sisi lain, sales butuh..."* | Kata sambung mesin (`AI_TRANSITION_CRUTCH`) | Hapus kata sambungnya. Langsung tulis subjek dan tindakannya. |
| *"Kami menggunakan Leaflet dan PostgreSQL dengan row locking."* | Jargon developer untuk pembaca awam (`DEV_JARGON_IN_BUSINESS_COPY`) | *"Manajer bisa melihat titik toko di peta, dan dua sales tidak bisa memesan stok terakhir yang sama."* |

---

## 3. Enam Prinsip Gaya Menulis Manusia (Gaya Linear + 3 Pilar)

1. **Mulai langsung dengan inti atau adegan nyata (BLUF + Inverted Pyramid):**
   Kalimat pertama harus langsung memberi jawaban utama atau situasi lapangan yang akrab di mata pembaca. Tanpa pemanasan.
2. **Pakai suara orang pertama yang konkret:**
   Tulis seperti orang yang benar-benar pernah duduk bersama admin gudang, kasir, atau pemilik usaha. Berani mengambil sikap (*"Kalau cabang baru dua, jangan bikin aplikasi dulu."*, *"Bagian ini sering dianggap sepele, padahal paling sering bikin selisih kas."*).
3. **Variasikan struktur dan heading di tiap artikel:**
   Jangan menjiplak urutan H2 yang identik dari artikel sebelumnya. Setiap cerita punya subjudul sendiri yang pendek, deskriptif (F-Shaped Reading), dan langsung menjawab pertanyaan pembaca.
4. **Pecah ritme kalimat dan paragraf (Burstiness):**
   Selingi kalimat pendek (5-9 kata) dengan kalimat penjelasan sedang (16-24 kata). Campur paragraf satu kalimat dengan paragraf tiga kalimat (aturan 1-3-1, maksimal 40-60 kata per paragraf).
5. **Gunakan kalimat aktif dan bahasa sehari-hari:**
   *"Kasir mencatat pesanan di layar"* jauh lebih hidup daripada *"Pesanan dicatat oleh kasir melalui sistem"*.
6. **Sertakan realitas lapangan (Error Empathy & Kejujuran):**
   Jelaskan apa yang terjadi kalau sinyal putus, staf salah ketik, atau ada pengecualian di lapangan. Posisikan AI sebagai fitur opsional tahap lanjut, dan jaga nada tetap netral (tidak memaksa jualan) saat menjelaskan paket langganan (`1-7 hari kerja per tugas*`).

---

## 4. Alur Penulisan & Pemeriksaan Wajib

1. **Tentukan satu tujuan & satu primary intent unik** (cek tabel registri di [docs/content-strategy.md](./content-strategy.md)).
2. **Susun kerangka H2/H3 khusus untuk topik tersebut** (jangan salin kerangka artikel lain).
3. **Tulis per bagian** dengan sudut pandang nyata, bebas jargon teknis, dan tanpa kata sambung klise.
4. **Baca ulang dengan suara keras (edit berat):**
   - Hapus semua `"bukan ..., tapi/melainkan ..."` dan `"tidak ..., melainkan ..."`.
   - Hapus semua `"Jujur saja,"`, `"Terus terang,"`, `"Faktanya,"`.
   - Pecah daftar berpola `Label: penjelasan` menjadi kalimat langsung atau paragraf.
   - Potong kalimat yang terasa terlalu rapi, terlalu sopan, atau berputar-putar.
5. **Jalankan linter ketat sebelum commit:**
   ```bash
   pnpm check:humanizer <path-file.md> --strict
   node scripts/check-blog-humanizer.mjs --test-violations
   ```
---

## 5. Alur Persona Subagent untuk Pengayaan Experience (First-Hand Experience)

Untuk memenuhi komponen *Experience* pada E-E-A-T dan menghindari tulisan datar, gunakan subagent berpersona praktisi lapangan (`field-experience-storyteller`) sebelum finalisasi draf:

1. **Tentukan persona spesifik per artikel:**
   - Untuk studi kasus nyata (`real`): gunakan sudut pandang *Field Engineer GiLabs* yang benar-benar duduk bersama pengguna, menguji layar di lokasi, dan menemukan gesekan kecil alur kerja.
   - Untuk skenario referensi (`reference`): gunakan persona praktisi operasional sehari-hari (misalnya *Admin Gudang & Sales Kanvas Distributor*, *Kepala Dapur Pusat F&B*, *Staf Maintenance & Purchasing Pabrik*, *Koordinator Teknisi Lapangan*, atau *Area Manager Multi-Cabang*).
2. **Gali detail konkret yang bisa dirasakan pembaca:**
   - Jam kejadian di lapangan (misalnya tutup shift pukul 21.00, jam antre kasir siang, pemeriksaan ruang mesin bawah tanah).
   - Benda fisik dan kebiasaan lama (map formulir rangkap, nota kertas basah oli, foto struk EDC buram, dua puluh file Excel dengan nama berbeda).
   - Gesekan antar peran dan pelajaran nyata saat merapikan alur kerja.
3. **Batas transparansi wajib:**
   - Studi kasus nyata (`real`) hanya menceritakan pengalaman rekayasa dan alur produk yang benar-benar dibangun, tanpa menyebut nama klien rahasia atau mengarang angka `%` dampak.
   - Skenario referensi (`reference`) wajib mempertahankan label `Skenario Referensi` dan disclaimer fiktif, tanpa menyebut merek/tokoh nyata dan tanpa mengarang angka `%` hasil.
   - Seluruh hasil persona wajib diedit mengikuti Bagian 2 dan 3 di atas serta lulus `pnpm check:humanizer <file> --strict`.
