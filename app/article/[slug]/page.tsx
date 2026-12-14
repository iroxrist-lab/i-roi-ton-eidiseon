import { notFound } from 'next/navigation';
import { articles } from '@/lib/articles';

export function generateStaticParams() { return articles.map(a => ({ slug: a.slug })); }
export default async function ArticlePage({ params }: { params: Promise<{slug:string}> }) {
  const {slug} = await params;
  const article = articles.find(a => a.slug === slug);
  if (!article) notFound();
  return <main className="container article-page">
    <div className="eyebrow">{article.category} · {article.date} · {article.author}</div>
    <h1>{article.title}</h1><p className="standfirst">{article.summary}</p>
    <img className="article-hero" src={article.image} alt={article.imageAlt}/>
    <div className="article-body"><p className="article-intro">{article.summary}</p>
      <p>Αυτό είναι ενδεικτικό περιεχόμενο της αρχικής έκδοσης του «Η Ροή των Ειδήσεων». Στην κανονική λειτουργία, εδώ θα εμφανίζεται το πρωτότυπο κείμενο που θα έχει συνταχθεί και εγκριθεί από τη συντακτική ομάδα.</p>
      <h2>Το πλαίσιο της είδησης</h2>
      <p>Η παρουσίαση μιας είδησης χρειάζεται σαφή διάκριση ανάμεσα στα επιβεβαιωμένα γεγονότα, τις δηλώσεις των εμπλεκομένων και την ανάλυση. Κάθε άρθρο θα μπορεί να περιλαμβάνει πηγές, ημερομηνία ενημέρωσης και στοιχεία συντάκτη.</p>
      <p>Το περιεχόμενο αυτό είναι placeholder και πρέπει να αντικατασταθεί πριν από τη δημόσια δημοσίευση.</p>
    </div>
    <p className="article-disclaimer">Δοκιμαστικό άρθρο — όχι πραγματική είδηση.</p>
  </main>;
}
