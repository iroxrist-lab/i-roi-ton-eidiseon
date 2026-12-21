import { AdminGate } from '@/components/admin/admin-gate';
import { Breaking } from '@/components/admin/breaking';

export default function BreakingPage() {
  return (
    <AdminGate>
      <Breaking />
    </AdminGate>
  );
}
