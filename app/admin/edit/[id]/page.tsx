import { AdminGate } from '@/components/admin/admin-gate';
import { ArticleEditor } from '@/components/admin/article-editor';

export default async function EditArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <AdminGate>
      <ArticleEditor id={id} />
    </AdminGate>
  );
}
