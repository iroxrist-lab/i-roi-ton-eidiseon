import { AdminGate } from '@/components/admin/admin-gate';
import { Dashboard } from '@/components/admin/dashboard';

export default function AdminPage() {
  return (
    <AdminGate>
      <Dashboard />
    </AdminGate>
  );
}
