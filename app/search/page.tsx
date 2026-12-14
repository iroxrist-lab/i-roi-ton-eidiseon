'use client';
import {useMemo,useState} from 'react';
import Link from 'next/link';
import {articles} from '@/lib/articles';
export default function SearchPage(){const [q,setQ]=useState('');const results=useMemo(()=>articles.filter(a=>(a.title+' '+a.summary+' '+a.category).toLocaleLowerCase('el').includes(q.toLocaleLowerCase('el'))),[q]);return <main className="container page-section"><p className="eyebrow">ΑΝΑΖΗΤΗΣΗ</p><h1 className="page-title">Βρείτε ένα άρθρο</h1><input className="search-input" value={q} onChange={e=>setQ(e.target.value)} placeholder="Αναζήτηση τίτλου ή θέματος..."/><div className="search-results">{q&&results.map(a=><p key={a.id}><span className="eyebrow">{a.category}</span><br/><Link href={`/article/${a.slug}`}>{a.title}</Link></p>)}{q&&!results.length&&<p>Δεν βρέθηκαν αποτελέσματα.</p>}</div></main>}
