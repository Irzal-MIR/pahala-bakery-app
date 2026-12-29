import QuickActions from "@/components/QuickActions";
import StokStatusGrid from "@/components/StokStatusGrid";
import BerandaStats from "@/components/BerandaStats";
import BerandaShell from "@/components/BerandaShell";

export const dynamic = "force-dynamic";

function sapaan() {
  const jam = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Makassar" }).format(new Date()));
  if (jam < 11) return "Selamat pagi";
  if (jam < 15) return "Selamat siang";
  if (jam < 18) return "Selamat sore";
  return "Selamat malam";
}

export default function Beranda() {
  const tanggal = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Makassar" }).format(new Date());

  return (
    <BerandaShell sapaan={sapaan()} tanggal={tanggal}>
      <QuickActions />
      <section>
        <h2 className="sec-title">Hari ini</h2>
        <BerandaStats />
      </section>
      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="sec-title">Hitung stok per outlet</h2>
          <StokStatusGrid />
        </section>
      </div>
    </BerandaShell>
  );
}
