'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

type Category = { id: string; name: string; slug: string };
type Article = { id: string; title: string; status: string; created_at: string; published_at: string | null };

export default function AdminPage() {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [user, setUser] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [status, setStatus] = useState<'draft' | 'published'>('draft');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function loadAdminData(userId: string) {
    const { data: profile, error: profileError } = await supabase.from('profiles').select('role').eq('id', userId).maybeSingle();
    if (profileError) throw profileError;
    if (profile?.role !== 'admin') { setIsAdmin(false); setMessage('Ο λογαριασμός συνδέθηκε, αλλά δεν έχει δικαιώματα διαχειριστή.'); return; }
    setIsAdmin(true);
    const [{ data: cats, error: catsError }, { data: rows, error: rowsError }] = await Promise.all([
      supabase.from('categories').select('id,name,slug').order('name'),
      supabase.from('articles').select('id,title,status,created_at,published_at').order('created_at', { ascending: false })
    ]);
    if (catsError) throw catsError;
    if (rowsError) throw rowsError;
    setCategories(cats || []); setArticles(rows || []);
    if (cats?.length && !categoryId) setCategoryId(cats[0].id);
  }

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive || !data.session?.user) return;
      setUser(data.session.user.email || null);
      try { await loadAdminData(data.session.user.id); } catch (e) { setMessage(e instanceof Error ? e.message : 'Αποτυχία φόρτωσης.'); }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!alive) return;
      setUser(session?.user.email || null);
      if (!session) { setIsAdmin(false); setArticles([]); }
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabase]);

  async function signIn(e: FormEvent) {
    e.preventDefault(); setBusy(true); setMessage('');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setMessage(error.message);
    else if (data.user) {
      setUser(data.user.email || null);
      try { await loadAdminData(data.user.id); } catch (err) { setMessage(err instanceof Error ? err.message : 'Αποτυχία φόρτωσης.'); }
    }
    setBusy(false);
  }

  async function saveArticle(e: FormEvent) {
    e.preventDefault(); setBusy(true); setMessage('');
    try {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user || !isAdmin) throw new Error('Δεν υπάρχει ενεργή σύνδεση διαχειριστή.');
      if (!title.trim() || !summary.trim() || !content.trim() || !categoryId) throw new Error('Συμπλήρωσε τίτλο, περίληψη, κείμενο και κατηγορία.');
      const slug = title.trim().toLocaleLowerCase('el').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\u0370-\u03ff]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString().slice(-6);
      let cover_image_url: string | null = null;
      if (image) {
        const safeName = image.name.toLowerCase().replace(/[^a-z0-9.-]/g, '-');
        const path = `${auth.user.id}/${Date.now()}-${safeName}`;
        const { error: uploadError } = await supabase.storage.from('article-images').upload(path, image, { upsert: false });
        if (uploadError) throw uploadError;
        const { data: publicUrl } = supabase.storage.from('article-images').getPublicUrl(path);
        cover_image_url = publicUrl.publicUrl;
      }
      const { error } = await supabase.from('articles').insert({
        title: title.trim(), slug, excerpt: summary.trim(), content: content.trim(), cover_image_url,
        category_id: categoryId, author_id: auth.user.id, status,
        published_at: status === 'published' ? new Date().toISOString() : null
      });
      if (error) throw error;
      setTitle(''); setSummary(''); setContent(''); setImage(null);
      await loadAdminData(auth.user.id);
      setMessage(status === 'published' ? 'Το άρθρο δημοσιεύτηκε.' : 'Το άρθρο αποθηκεύτηκε ως πρόχειρο.');
    } catch (err) { setMessage(err instanceof Error ? err.message : 'Δεν ήταν δυνατή η αποθήκευση.'); }
    setBusy(false);
  }

  async function changeStatus(article: Article, next: 'published' | 'draft') {
    setBusy(true); setMessage('');
    const { error } = await supabase.from('articles').update({ status: next, published_at: next === 'published' ? new Date().toISOString() : null }).eq('id', article.id);
    if (error) setMessage(error.message);
    else { setMessage(next === 'published' ? 'Το άρθρο δημοσιεύτηκε.' : 'Το άρθρο επέστρεψε στα πρόχειρα.'); if (user) { const { data } = await supabase.auth.getUser(); if (data.user) await loadAdminData(data.user.id); } }
    setBusy(false);
  }

  async function signOut() { await supabase.auth.signOut(); setUser(null); setIsAdmin(false); setMessage('Αποσυνδέθηκες.'); }

  return <main className="container page-section admin-page">
    <p className="eyebrow">Η ΡΟΗ ΤΩΝ ΕΙΔΗΣΕΩΝ</p><h1 className="page-title">Διαχείριση περιεχομένου</h1>
    {!user ? <form className="admin-panel admin-login" onSubmit={signIn}>
      <h2>Σύνδεση διαχειριστή</h2><label>Email<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} /></label>
      <label>Κωδικός<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} /></label>
      <button className="button" disabled={busy}>{busy ? 'Σύνδεση…' : 'Σύνδεση'}</button>
    </form> : <>
      <div className="admin-toolbar"><span>Συνδεδεμένος/η: {user}</span><button className="admin-secondary" onClick={signOut}>Αποσύνδεση</button></div>
      {isAdmin && <>
        <form className="admin-panel" onSubmit={saveArticle}>
          <h2>Νέο άρθρο</h2>
          <label>Τίτλος<input value={title} onChange={e=>setTitle(e.target.value)} required maxLength={180}/></label>
          <label>Περίληψη<input value={summary} onChange={e=>setSummary(e.target.value)} required maxLength={300}/></label>
          <label>Κατηγορία<select value={categoryId} onChange={e=>setCategoryId(e.target.value)} required><option value="">Επίλεξε κατηγορία</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label>Κείμενο άρθρου<textarea value={content} onChange={e=>setContent(e.target.value)} required rows={10}/></label>
          <label>Κεντρική φωτογραφία<input type="file" accept="image/*" onChange={e=>setImage(e.target.files?.[0] || null)}/></label>
          <label>Ενέργεια<select value={status} onChange={e=>setStatus(e.target.value as 'draft'|'published')}><option value="draft">Αποθήκευση ως πρόχειρο</option><option value="published">Άμεση δημοσίευση</option></select></label>
          <button className="button" disabled={busy}>{busy ? 'Αποθήκευση…' : status === 'published' ? 'Δημοσίευση άρθρου' : 'Αποθήκευση πρόχειρου'}</button>
        </form>
        <section className="admin-panel"><h2>Άρθρα ({articles.length})</h2>{articles.length === 0 ? <p>Δεν υπάρχουν ακόμη άρθρα στη βάση.</p> : articles.map(a=><div className="admin-article-row" key={a.id}><div><strong>{a.title}</strong><small>{a.status === 'published' ? 'Δημοσιευμένο' : 'Πρόχειρο'} · {new Date(a.created_at).toLocaleDateString('el-GR')}</small></div>{a.status === 'published' ? <button className="admin-secondary" disabled={busy} onClick={()=>changeStatus(a,'draft')}>Απόσυρση</button> : <button className="admin-secondary" disabled={busy} onClick={()=>changeStatus(a,'published')}>Δημοσίευση</button>}</div>)}</section>
      </>}
    </>}
    {message && <p className="admin-message" role="status">{message}</p>}
  </main>;
}
