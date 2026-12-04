export interface AboutUsStoryBeat {
  id: string;
  eyebrow: string;
  heading: string;
  description: string;
}

export const ABOUT_US_CONTENT = {
  meta: {
    title: "Tentang Kami",
    description:
      "Tentang GiLabs (PT Griya Innovations Labs) dari Semarang. Tim engineer yang membangun software bisnis rapi, aman, dan siap pakai.",
  },
  hero: {
    eyebrow: "PT Griya Innovations Labs · Semarang",
    heading: "Software bisnis yang rapi, aman, dan siap pakai.",
    subtitle:
      "GiLabs membantu perusahaan membangun dan merawat aplikasi bisnis sampai berjalan di server produksi, bukan sekadar prototipe hasil AI yang rawan bermasalah.",
    imageSrc: "/images/about/hero-craft.webp",
    imageAlt:
      "Ruang kerja minimalis gelap yang merepresentasikan ketelitian engineering GiLabs",
  },
  storyBeats: [
    {
      id: "alasan",
      eyebrow: "01 / Latar Belakang",
      heading: "Prototipe cepat tidak cukup untuk operasional bisnis.",
      description:
        "Banyak aplikasi hasil vibe coding berhenti di tahap demo karena celah keamanan dan kode yang berantakan. Tim engineer GiLabs turun langsung membangun fondasi sistem agar aman dipakai harian.",
    },
    {
      id: "tim",
      eyebrow: "02 / Tim Inti · Semarang",
      heading: "Tim kecil yang langsung mengerjakan kode Anda.",
      description:
        "Kami bekerja remote dari Semarang tanpa lapisan sales atau account manager. Anda berdiskusi langsung dengan engineer yang merancang dan menulis aplikasinya.",
    },
    {
      id: "kepemilikan",
      eyebrow: "03 / Kepemilikan Penuh",
      heading: "Kode sumber dan server sepenuhnya milik Anda.",
      description:
        "Tidak ada platform tertutup atau ketergantungan vendor. Sejak hari pertama, repositori Git, database, dan server produksi berada di bawah kendali perusahaan Anda.",
    },
  ] satisfies ReadonlyArray<AboutUsStoryBeat>,
  cta: {
    heading: "Butuh tim engineer untuk sistem bisnis Anda?",
    descriptionLead: "Mulai lewat portal langganan kami atau hubungi tim langsung di",
    email: "hello@gilabs.id",
  },
} as const;
