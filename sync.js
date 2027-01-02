/* Synchronisation Firestore. Chargé seulement si window.FIREBASE_CONFIG est défini.
   Principe : l'app reste « local d'abord » (localStorage). Quand tu es connecté, chaque modification est aussi envoyée
   à Firestore et les modifications venues d'autres appareils arrivent en direct. */
const V = "10.14.1";
const FIELDS = ["title", "author", "pages", "status", "rating", "added", "rank", "genre", "isbn", "cover"];
const S = { available: false, status: "off", user: null, error: "" };
window.Sync = S;
const emit = () => window.dispatchEvent(new CustomEvent("sync-state"));
const norm = b => { const o = {}; for (const k of FIELDS) o[k] = b[k] ?? (k === "pages" || k === "rating" || k === "rank" ? 0 : ""); return o; };

async function boot() {
  const cfg = window.FIREBASE_CONFIG;
  if (!cfg || !cfg.apiKey) { S.status = "off"; emit(); return; }
  let A, Au, F;
  try {
    [A, Au, F] = await Promise.all([
      import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`),
      import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`),
      import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`)]);
  } catch { S.status = "unreachable"; emit(); return; }

  const app = A.initializeApp(cfg);
  const auth = Au.getAuth(app);
  let db;
  try { db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }); }
  catch { db = F.getFirestore(app); }

  const remote = new Map();   // id -> JSON des données connues côté serveur
  let unsub = null, ready = false, col = null;
  const ref = id => F.doc(db, "users", auth.currentUser.uid, "books", id);

  S.available = true;
  S.cloud = () => remote.size;
  S.signIn = (e, p) => Au.signInWithEmailAndPassword(auth, e, p);
  S.signUp = (e, p) => Au.createUserWithEmailAndPassword(auth, e, p);
  S.signOut = () => Au.signOut(auth);
  S.push = books => {
    if (!ready || !auth.currentUser) return;
    const ids = new Set();
    for (const b of books) {
      ids.add(b.id);
      const data = norm(b), js = JSON.stringify(data);
      if (remote.get(b.id) !== js) { remote.set(b.id, js); F.setDoc(ref(b.id), data).catch(() => { S.status = "error"; S.error = "Écriture impossible pour le moment."; emit(); }); }
    }
    for (const id of [...remote.keys()]) if (!ids.has(id)) { remote.delete(id); F.deleteDoc(ref(id)).catch(() => {}); }
  };

  // Réécrit tout et attend la confirmation du serveur. Renvoie le nombre de livres enregistrés.
  S.flush = async books => {
    if (!auth.currentUser) throw new Error("signedout");
    for (let i = 0; i < 40 && !ready; i++) await new Promise(r => setTimeout(r, 250));
    const t = new Promise((_, ko) => setTimeout(() => ko(new Error("timeout")), 15000));
    await Promise.race([Promise.all(books.map(b => { const d = norm(b); remote.set(b.id, JSON.stringify(d)); return F.setDoc(ref(b.id), d); })), t]);
    const v = await S.verify();
    return v.n;
  };

  // Relit la base côté serveur (pas le cache) : nombre réel de livres et chemin.
  S.verify = async () => {
    if (!auth.currentUser) throw Object.assign(new Error("signedout"), { code: "signedout" });
    const uid = auth.currentUser.uid;
    const snap = await F.getDocsFromServer(F.collection(db, "users", uid, "books"));
    return { n: snap.size, path: "users/" + uid + "/books" };
  };

  Au.onAuthStateChanged(auth, user => {
    S.user = user ? { email: user.email } : null;
    if (unsub) { unsub(); unsub = null; }
    ready = false; remote.clear();
    if (!user) { S.status = "signedout"; emit(); return; }
    S.status = "syncing"; emit();
    col = F.collection(db, "users", user.uid, "books");
    unsub = F.onSnapshot(col, snap => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      if (!ready) {
        if (snap.metadata.fromCache && list.length === 0) return;      // on attend la réponse du serveur
        ready = true;
        for (const b of list) remote.set(b.id, JSON.stringify(norm(b)));
        const ids = new Set(list.map(b => b.id));
        const localOnly = (window.getLocalBooks ? window.getLocalBooks() : []).filter(b => !ids.has(b.id));
        const merged = [...list, ...localOnly];
        window.dispatchEvent(new CustomEvent("sync-books", { detail: merged }));
        S.push(localOnly);
      } else {
        if (list.length === 0 && window.getLocalBooks && window.getLocalBooks().length > 0) { S.push(window.getLocalBooks()); return; }   // jamais vider la bibliothèque locale
        if (snap.metadata.hasPendingWrites) { S.status = "syncing"; emit(); return; }   // vue partielle de nos propres écritures
        for (const b of list) remote.set(b.id, JSON.stringify(norm(b)));
        for (const id of [...remote.keys()]) if (!list.some(b => b.id === id)) remote.delete(id);
        window.dispatchEvent(new CustomEvent("sync-books", { detail: list }));
      }
      S.status = snap.metadata.fromCache ? "offline" : "ok"; S.error = ""; emit();
    }, err => { S.status = "error"; S.error = err && err.code === "permission-denied" ? "Accès refusé : vérifie les règles Firestore." : "Synchronisation interrompue."; emit(); });
  });
}
boot().catch(() => { S.status = "error"; S.error = "Erreur d'initialisation."; emit(); });
