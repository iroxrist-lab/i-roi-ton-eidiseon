import { AdminGate } from '@/components/admin/admin-gate';
import { Team } from '@/components/admin/team';

export default function TeamPage() {
  return (
    <AdminGate>
      <Team />
    </AdminGate>
  );
}
