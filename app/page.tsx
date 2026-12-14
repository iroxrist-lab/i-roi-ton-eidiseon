import Link from 'next/link';
import { articles } from '@/lib/articles';
import { ArticleCard } from '@/components/article-card';

const lead = articles[0];
export default function Home() {
  return <main className="container">
    <div className="ticker"><span>Η ΡΟΗ ΤΩΝ ΕΙΔΗΣΕΩΝ</span><span>ΑΝΕΞΑΡΤΗΤΗ ΕΝΗΜΕΡΩΣΗ · ΑΡΘΡΑ · ΑΝΑΛΥΣΕΙΣ</span></div>
    <section className="lead-grid">
      <article className="lead-story">
        <Link href={`/article/${lead.slug}`} className="image-link"><img src={lead.image} alt={lead.imageAlt} /></Link>
        <div className="eyebrow">{lead.category} <span>•</span> {lead.date}</div>
        <h1><Link href={`/article/${lead.slug}`}>{lead.title}</Link></h1>
        <p className="standfirst">{lead.summary}</p>
        <Link className="read-more" href={`/article/${lead.slug}`}>Διαβάστε το άρθρο →</Link>
      </article>
      <aside className="side-leads">
        <h2 className="section-heading">ΣΤΟ ΠΡΟΣΚΗΝΙΟ</h2>
        {articles.slice(1,4).map((a,i)=><div className="side-item" key={a.id}>
          <span className="number">0{i+1}</span><div><div className="eyebrow">{a.category}</div><h3><Link href={`/article/${a.slug}`}>{a.title}</Link></h3><p>{a.summary}</p></div>
        </div>)}
      </aside>
    </section>
    <section className="latest-section">
      <div className="section-title-row"><h2 className="section-heading">ΤΕΛΕΥΤΑΙΑ ΑΡΘΡΑ</h2><span className="rule" /></div>
      <div className="article-grid">{articles.slice(1).map(a=><ArticleCard article={a} key={a.id}/>)}</div>
    </section>
    <section className="newsletter">
      <div><p className="eyebrow">ΕΝΗΜΕΡΩΣΗ ΧΩΡΙΣ ΘΟΡΥΒΟ</p><h2>Οι ειδήσεις, με ουσία.</h2><p>Πρωτότυπα άρθρα, καθαρή παρουσίαση και διαφορετικές οπτικές.</p></div>
      <Link href="/about" className="button">Γνωρίστε το μέσο</Link>
    </section>
    <p className="demo-note">Τα άρθρα της αρχικής έκδοσης είναι ενδεικτικά δείγματα σχεδιασμού και όχι πραγματικές ειδήσεις.</p>
  </main>;
}
