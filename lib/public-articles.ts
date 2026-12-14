import { createSupabaseServerClient } from '@/lib/supabase/server';

export type PublicArticle = {
  id: string; slug: string; title: string; excerpt: string; content: string;
  cover_image_url: string | null; published_at: string | null;
  categories: { name: string; slug: string } | null;
};

export async function getPublishedArticles() {
  const supabase = createSupabaseServerClient();
  if (!supabase) return [] as PublicArticle[];
  const { data, error } = await supabase.from('articles')
    .select('id,slug,title,excerpt,content,cover_image_url,published_at,categories(name,slug)')
    .eq('status', 'published').order('published_at', { ascending: false });
  if (error) { console.error('Supabase articles:', error.message); return [] as PublicArticle[]; }
  return (data || []) as unknown as PublicArticle[];
}
