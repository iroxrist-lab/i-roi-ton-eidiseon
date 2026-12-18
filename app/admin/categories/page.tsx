import { AdminGate } from '@/components/admin/admin-gate';
import { Categories } from '@/components/admin/categories';

export default function CategoriesPage() {
  return (
    <AdminGate>
      <Categories />
    </AdminGate>
  );
}
