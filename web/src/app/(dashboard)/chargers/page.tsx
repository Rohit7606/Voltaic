import ChargerSearchInterface from '@/components/chargers/ChargerSearchInterface';
import { demo } from '@/lib/catalog';
export const dynamic = 'force-dynamic';
export default function ChargersPage() {
  return (
    <section className="max-w-4xl mx-auto p-5 sm:p-10">
      <h1 className="text-3xl font-semibold">Charging stations</h1>
      <p className="my-3 text-zinc-400">
        {demo
          ? 'Four saved Zeon listings in Tamil Nadu. Power is listed capacity. Check availability with the operator.'
          : 'Listed stations within 50 km in India. Confirm access and availability with the operator.'}
      </p>
      <ChargerSearchInterface demo={demo} />
    </section>
  );
}
