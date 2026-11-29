import { NotFoundState } from "@/components/ui/not-found-state";

export default function NotFoundPage() {
  return (
    <NotFoundState
      code="404"
      title="Halaman tidak ditemukan"
      description="Halaman yang Anda cari tidak tersedia atau tautannya sudah tidak berlaku."
      backHref="/dashboard"
      backLabel="Kembali ke Dashboard"
    />
  );
}
