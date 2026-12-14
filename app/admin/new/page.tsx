import { AdminGate } from '@/components/admin/admin-gate';
import { ArticleEditor } from '@/components/admin/article-editor';

export default function NewArticlePage() {
  return (
    <AdminGate>
      <ArticleEditor />
    </AdminGate>
  );
}
