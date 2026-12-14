import Link from 'next/link';
import { notFound } from 'next/navigation';
import { articles, categories } from '@/lib/articles';
import { ArticleCard } from '@/components/article-card';

export function generateStaticParams() { return categories.map(c => ({slug:c.slug})); }
export default async function CategoryPage({params}:{params:Promise<{slug:string}>}) {
 const {slug}=await params; const category=categories.find(c=>c.slug===slug); if(!category) notFound();
 const items=articles.filter(a=>a.categorySlug===slug);
 return <main className="container page-section"><p className="eyebrow">ΚΑΤΗΓΟΡΙΑ</p><h1 className="page-title">{category.name}</h1><p className="standfirst">Άρθρα και αναλύσεις στην ενότητα {category.name}.</p>
 <div className="article-grid">{items.map(a=><ArticleCard article={a} key={a.id}/>)}</div>{!items.length&&<p>Δεν υπάρχουν ακόμη δημοσιευμένα άρθρα.</p>}</main>;
}
