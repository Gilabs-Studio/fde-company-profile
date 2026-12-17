import type { IndustryFaqItem } from "../types/landing.types";

/**
 * Common general questions for `/cara-kerja` covering project submission, active slots,
 * timeline clarity, Change Request handling, infrastructure ownership, and zero lock-in.
 */
export const CARA_KERJA_FAQS: ReadonlyArray<IndustryFaqItem> = [
  {
    question: "Apakah saya harus menyiapkan spesifikasi teknis yang detail sebelum mengirim permintaan?",
    answer:
      "Tidak perlu. Anda cukup menceritakan alur kerja atau masalah operasional yang ingin diselesaikan melalui formulir portal. Forward Deployed Engineer kami akan membantu memetakan daftar fitur, arsitektur data, dan estimasi hari kerja secara tertulis sebelum pengerjaan dimulai.",
  },
  {
    question: "Berapa lama waktu pengerjaan dari pengajuan sampai aplikasi siap dijalankan?",
    answer:
      "Estimasi hari kerja ditentukan per permintaan sebelum masuk antrean aktif, umumnya mulai dari beberapa hari kerja untuk satu modul terfokus hingga bertahap per sprint untuk sistem yang lebih kompleks. Setiap perubahan status dan bukti uji dapat dipantau langsung di Workspace.",
  },
  {
    question: "Bagaimana jika di tengah jalan ada perubahan kebutuhan atau tambahan fitur?",
    answer:
      "Anda dapat mengajukan Change Request langsung di dalam workspace project. Tim kami akan memberikan rincian dampak estimasi waktu dan perubahan cakupan secara transparan sebelum menyetujui penyesuaian tersebut.",
  },
  {
    question: "Apa maksud batas 1, 2, atau 4 slot pengerjaan aktif pada langganan?",
    answer:
      "Slot aktif menentukan jumlah project atau modul yang dikerjakan tim engineering kami secara paralel pada saat bersamaan (1 di Starter, 2 di Growth, dan hingga 4 di Scale). Di luar slot aktif, Anda tetap bebas mengirim permintaan sebanyak apa pun ke backlog dan menaikkan atau menurunkan prioritasnya kapan saja.",
  },
  {
    question: "Di mana aplikasi dan database akan berjalan setelah selesai dibangun?",
    answer:
      "Aplikasi dirilis dan dijalankan langsung di server, VPS, atau akun cloud milik perusahaan Anda sendiri. Melalui menu Aplikasi dan Asset di portal, tim Anda juga memegang akses penuh atas arsip kode sumber, repositori Git, skema database, serta panduan deploy.",
  },
  {
    question: "Apakah aplikasi tetap berjalan dan kode tetap milik kami jika berhenti berlangganan?",
    answer:
      "Ya. Sejak hari pertama, seluruh source code dan database adalah 100% aset perusahaan Anda. Jika suatu saat Anda berhenti berlangganan, seluruh sistem tetap berjalan normal di server Anda tanpa biaya lisensi per pengguna ataupun ketergantungan pada vendor.",
  },
  {
    question: "Bisakah tim GiLabs melanjutkan atau memigrasikan aplikasi yang sebelumnya dibuat di AI app builder?",
    answer:
      "Bisa. Jika perusahaan Anda sudah membuat prototipe di AI app builder dan ingin memindahkannya ke server sendiri, tim Forward Deployed Engineer kami dapat mengaudit alurnya, merapikan keamanan dan struktur data, lalu merilisnya secara bertahap (estimasi 1-7 hari kerja per tugas*) di infrastruktur milik Anda.",
  },
];
