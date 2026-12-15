// Sample conversations shown under each post, so the feed doesn't start empty.
// Comments visitors write are added on top of these (see lib/conversation-store.ts).
import type { Locale } from '@/i18n/config';
import type { ArticleSlug } from './articles';
import type { Post } from './posts';

type Text = Record<Locale, string>;
type Seed = {
  id: string;
  parentId?: string;
  /** 'newsroom' marks a reply from the editorial team. */
  author: Text | 'newsroom';
  /** Hours after the post was published. */
  hours: number;
  likes: number;
  text: Text;
};

export type Stance = 'agree' | 'disagree' | 'unsure';
export const stances: Stance[] = ['agree', 'disagree', 'unsure'];

/** A comment ready to display, in one language. */
export type CommentView = {
  id: string;
  parentId: string | null;
  author: string;
  newsroom: boolean;
  createdAt: string;
  likes: number;
  text: string;
  mine: boolean;
};

const n = (el: string, en: string): Text => ({ el, en });

const people = {
  eleni: n('Ελένη Π.', 'Eleni P.'),
  nikos: n('Νίκος Δ.', 'Nikos D.'),
  giorgos: n('Γιώργος Μ.', 'Giorgos M.'),
  anna: n('Άννα Σ.', 'Anna S.'),
  katerina: n('Κατερίνα Λ.', 'Katerina L.'),
  dimitris: n('Δημήτρης Β.', 'Dimitris V.'),
  sofia: n('Σοφία Τ.', 'Sofia T.'),
  petros: n('Πέτρος Κ.', 'Petros K.'),
  maria: n('Μαρία Ζ.', 'Maria Z.'),
  lena: n('Λένα Χ.', 'Lena C.'),
  thodoris: n('Θοδωρής Α.', 'Thodoris A.'),
  christos: n('Χρήστος Ν.', 'Christos N.'),
  ioanna: n('Ιωάννα Ρ.', 'Ioanna R.'),
  vasilis: n('Βασίλης Ε.', 'Vasilis E.'),
  rena: n('Ρένα Μ.', 'Rena M.'),
  aris: n('Άρης Γ.', 'Aris G.'),
  stelios: n('Στέλιος Φ.', 'Stelios F.'),
  myrto: n('Μυρτώ Η.', 'Myrto I.'),
};

export const conversations: Record<ArticleSlug, { stance: Record<Stance, number>; comments: Seed[] }> = {
  'to-topio-tis-enimerosis': {
    stance: { agree: 128, disagree: 64, unsure: 41 },
    comments: [
      { id: 's1-1', author: people.eleni, hours: 2, likes: 24, text: n('Ενημερώνομαι κυρίως από τα social media, αλλά πριν κοινοποιήσω κάτι ψάχνω πάντα την αρχική πηγή.', 'I mostly get news from social media, but before sharing anything I always look for the original source.') },
      { id: 's1-2', parentId: 's1-1', author: people.nikos, hours: 3, likes: 6, text: n('Κι εγώ το ίδιο. Το πρόβλημα είναι ότι οι περισσότεροι δεν το κάνουν.', "Same here. The problem is that most people don't.") },
      { id: 's1-3', parentId: 's1-1', author: 'newsroom', hours: 4, likes: 11, text: n('Καλή πρακτική! Σε κάθε ανάρτηση θα αναφέρουμε καθαρά τις πηγές μας, ώστε ο έλεγχος να είναι εύκολος.', "Good practice! We'll clearly list our sources on every post so they're easy to check.") },
      { id: 's1-4', author: people.giorgos, hours: 5, likes: 15, text: n('Μου λείπει η ηρεμία της εφημερίδας. Οι ειδοποιήσεις όλη μέρα με κουράζουν.', 'I miss the calm of a newspaper. Notifications all day wear me out.') },
      { id: 's1-5', author: people.anna, hours: 6, likes: 9, text: n('Θα ήθελα περισσότερο πλαίσιο και λιγότερα «έκτακτα». Μια είδηση χωρίς εξήγηση δεν με βοηθά.', "I'd like more context and fewer \"breaking\" alerts. News without an explanation doesn't help me.") },
    ],
  },
  'oikonomia-kai-kathimerinotita': {
    stance: { agree: 211, disagree: 23, unsure: 30 },
    comments: [
      { id: 's2-1', author: people.katerina, hours: 3, likes: 31, text: n('Το ρεύμα και το σούπερ μάρκετ. Ο μισθός μένει ίδιος, ο λογαριασμός όχι.', "Electricity and the supermarket. My salary stays the same, the bill doesn't.") },
      { id: 's2-2', parentId: 's2-1', author: people.dimitris, hours: 4, likes: 8, text: n('Συμφωνώ. Έχουμε αρχίσει να συγκρίνουμε τιμές σε τρία μαγαζιά πριν ψωνίσουμε.', "Agreed. We've started comparing prices in three shops before we buy anything.") },
      { id: 's2-3', author: people.sofia, hours: 5, likes: 12, text: n('Το ενοίκιο είναι το μεγαλύτερο βάρος για όσους μένουν στην Αθήνα.', 'Rent is the biggest burden for anyone living in Athens.') },
      { id: 's2-4', parentId: 's2-3', author: 'newsroom', hours: 6, likes: 7, text: n('Ετοιμάζουμε ανάρτηση ειδικά για τη στέγαση. Πείτε μας εδώ τις εμπειρίες σας.', "We're preparing a post on housing. Tell us about your experience here.") },
    ],
  },
  'technologia-kai-koinonia': {
    stance: { agree: 97, disagree: 58, unsure: 44 },
    comments: [
      { id: 's3-1', author: people.petros, hours: 2, likes: 18, text: n('Οι ψηφιακές υπηρεσίες του δημοσίου. Πράγματα που ήθελαν μέρες, τώρα γίνονται σε λεπτά.', 'Public digital services. Things that used to take days now take minutes.') },
      { id: 's3-2', parentId: 's3-1', author: people.maria, hours: 3, likes: 5, text: n('Ισχύει, αν και οι μεγαλύτεροι στην οικογένειά μου δυσκολεύονται ακόμη.', 'True, although the older people in my family still struggle.') },
      { id: 's3-3', author: people.lena, hours: 4, likes: 10, text: n('Η τεχνητή νοημοσύνη στη δουλειά. Βοηθάει, αλλά δεν ξέρω ακόμη αν με ανησυχεί ή με ενθουσιάζει.', "AI at work. It helps, but I'm not sure yet whether it worries or excites me.") },
      { id: 's3-4', author: people.thodoris, hours: 7, likes: 4, text: n('Το κινητό. Δύσκολα θυμάμαι πώς οργανωνόμουν πριν.', 'My phone. I can barely remember how I got organised before it.') },
    ],
  },
  'diethneis-exelixeis': {
    stance: { agree: 143, disagree: 19, unsure: 27 },
    comments: [
      { id: 's4-1', author: people.christos, hours: 3, likes: 14, text: n('Η ενέργεια. Ό,τι συμβαίνει διεθνώς το βλέπουμε στους λογαριασμούς μας μέσα σε λίγους μήνες.', 'Energy. Whatever happens internationally shows up on our bills within a few months.') },
      { id: 's4-2', author: people.ioanna, hours: 5, likes: 7, text: n('Θα ήθελα αναλύσεις που εξηγούν τι σημαίνουν οι εξελίξεις για εμάς, όχι μόνο τι συνέβη.', "I'd like analysis that explains what events mean for us, not just what happened.") },
      { id: 's4-3', parentId: 's4-2', author: 'newsroom', hours: 6, likes: 9, text: n('Αυτός είναι ακριβώς ο στόχος μας: κάθε διεθνές θέμα θα συνοδεύεται από το «τι σημαίνει για την Ελλάδα».', "That's exactly our aim: every international story will come with \"what it means for Greece\".") },
    ],
  },
  'ellada-topikes-proteraiotites': {
    stance: { agree: 176, disagree: 21, unsure: 18 },
    comments: [
      { id: 's5-1', author: people.vasilis, hours: 2, likes: 20, text: n('Οι συγκοινωνίες. Μία ώρα για δέκα χιλιόμετρα δεν είναι φυσιολογικό.', "Public transport. An hour for ten kilometres isn't normal.") },
      { id: 's5-2', parentId: 's5-1', author: people.eleni, hours: 4, likes: 6, text: n('Και στην επαρχία είναι ακόμη χειρότερα, με λιγότερα δρομολόγια.', "And outside the cities it's even worse, with fewer routes.") },
      { id: 's5-3', author: people.rena, hours: 6, likes: 8, text: n('Η πρόληψη για τις πυρκαγιές πρέπει να ξεκινά τον χειμώνα, όχι τον Ιούλιο.', 'Wildfire prevention should start in winter, not in July.') },
    ],
  },
  'politiki-dimosios-dialogos': {
    stance: { agree: 154, disagree: 37, unsure: 49 },
    comments: [
      { id: 's6-1', author: people.aris, hours: 1, likes: 16, text: n('Λιγότερες κορόνες, περισσότερα στοιχεία. Θέλω να ξέρω τι κοστίζει κάθε πρόταση.', 'Less shouting, more facts. I want to know what each proposal costs.') },
      { id: 's6-2', parentId: 's6-1', author: people.katerina, hours: 2, likes: 5, text: n('Και να ακούμε ο ένας τον άλλον πριν απαντήσουμε.', 'And to listen to each other before we reply.') },
      { id: 's6-3', author: people.stelios, hours: 3, likes: 7, text: n('Έλεγχος γεγονότων σε πραγματικό χρόνο στα debate. Θα άλλαζε πολλά.', 'Real-time fact-checking during debates. That would change a lot.') },
      { id: 's6-4', author: people.myrto, hours: 5, likes: 3, text: n('Περισσότερος χώρος για νέους ανθρώπους στη συζήτηση.', 'More room for young people in the conversation.') },
    ],
  },
};

type PostRef = Pick<Post, 'date' | 'sampleSlug'>;

/** Sample comments for a sample post, in one language. Posts from the admin start with none. */
export function seedComments(post: PostRef, locale: Locale, newsroomName: string): CommentView[] {
  if (!post.sampleSlug) return [];
  const published = new Date(post.date).getTime();
  return conversations[post.sampleSlug].comments.map((c) => ({
    id: c.id,
    parentId: c.parentId ?? null,
    author: c.author === 'newsroom' ? newsroomName : c.author[locale],
    newsroom: c.author === 'newsroom',
    createdAt: new Date(published + c.hours * 3_600_000).toISOString(),
    likes: c.likes,
    text: c.text[locale],
    mine: false,
  }));
}

export const seedCount = (post: PostRef) => (post.sampleSlug ? conversations[post.sampleSlug].comments.length : 0);

export const seedStance = (post: PostRef): Record<Stance, number> => (post.sampleSlug ? conversations[post.sampleSlug].stance : { agree: 0, disagree: 0, unsure: 0 });

/** The most-liked top-level comment, shown as a preview on feed cards. */
export function topComment(post: PostRef, locale: Locale, newsroomName: string) {
  return seedComments(post, locale, newsroomName)
    .filter((c) => !c.parentId)
    .sort((a, b) => b.likes - a.likes)[0];
}

/** Posts ordered by how lively their conversation is (newest first when there's no activity yet). */
export function hottest<P extends PostRef & Pick<Post, 'commentCount'>>(posts: P[], count = 4) {
  const heat = (p: P) => {
    if (!p.sampleSlug) return p.commentCount * 10;
    const { comments, stance } = conversations[p.sampleSlug];
    return comments.reduce((sum, c) => sum + c.likes, 0) + comments.length * 10 + stances.reduce((s, k) => s + stance[k], 0) / 10;
  };
  return [...posts].sort((a, b) => heat(b) - heat(a) || b.date.localeCompare(a.date)).slice(0, count);
}
