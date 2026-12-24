import { PlannerForm } from '@/components/PlannerForm';
import { demo, vehicles } from '@/lib/catalog';
export const dynamic = 'force-dynamic';
export default async function PlannerPage() {
  return <PlannerForm vehicles={await vehicles()} demo={demo} />;
}
