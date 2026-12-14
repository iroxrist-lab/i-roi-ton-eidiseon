import Link from 'next/link';
type Article={slug:string;image:string;imageAlt:string;category:string;date:string;title:string;summary:string};
export function ArticleCard({article:a}:{article:Article}){return <article className="article-card"><Link href={`/article/${a.slug}`}><img src={a.image} alt={a.imageAlt}/></Link><div className="eyebrow">{a.category} · {a.date}</div><h3><Link href={`/article/${a.slug}`}>{a.title}</Link></h3><p>{a.summary}</p><Link className="read-more" href={`/article/${a.slug}`}>Περισσότερα →</Link></article>}
