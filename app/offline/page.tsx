export default function OfflinePage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-20 text-center">
      <p className="mb-3 text-sm font-bold uppercase tracking-[0.2em] text-red-800">Η Ροή των Ειδήσεων</p>
      <h1 className="font-serif text-4xl font-bold">Δεν υπάρχει σύνδεση στο διαδίκτυο</h1>
      <p className="mt-5 text-lg text-stone-600">Έλεγξε τη σύνδεσή σου και προσπάθησε ξανά. Οι σελίδες που έχεις ήδη επισκεφθεί μπορεί να είναι διαθέσιμες από την προσωρινή μνήμη.</p>
      <a className="mt-8 inline-block border border-stone-900 px-5 py-3 font-semibold" href="/">Επιστροφή στην αρχική</a>
    </main>
  );
}
