import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import { getDatabase, ref, set } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js';

const app = initializeApp({
  apiKey: 'AIzaSyDYKqjbSptrdZCjqlSIeq7qX_b7feb0Osk',
  authDomain: 'zenlox.firebaseapp.com',
  projectId: 'zenlox',
  databaseURL: 'https://zenlox-default-rtdb.europe-west1.firebasedatabase.app',
  appId: '1:146360129626:web:61afce60cc57d997316063',
});

const auth = getAuth(app);
const db = getDatabase(app);
const adminUID = 'ZNrhsLcpmnS1xrsHVgxKPDnH2M43';
const el = (id) => document.getElementById(id);

const info = (msg) => (el('ownerStatus').textContent = msg);
let notice = '';
el('login').onsubmit = async (e) => {
  e.preventDefault();
  el('connect').disabled = true;
  info('Vérification en cours…');
  try {
    await signInWithEmailAndPassword(auth, el('email').value.trim(), el('password').value);
  } catch {
    info('Connexion refusée ou indisponible.');
  } finally {
    el('password').value = '';
    el('connect').disabled = false;
  }
};
onAuthStateChanged(
  auth,
  async (user) => {
    const owner = user?.uid === adminUID;
    el('panel').hidden = !owner;
    el('login').hidden = owner;
    el('connect').disabled = false;
    if (user && !owner) {
      notice = 'Ce compte n’est pas propriétaire.';
      await signOut(auth);
      return;
    }
    info(owner ? 'Compte propriétaire connecté.' : notice);
    notice = '';
  },
  () => info('Connexion au compte impossible.'),
);
el('panel').onsubmit = async (e) => {
  e.preventDefault();
  const code = el('secret').value;
  if (auth.currentUser?.uid !== adminUID || !/^\d{4}$/.test(code)) {
    info('Compte ou code invalide.');
    return;
  }
  el('save').disabled = true;
  try {
    await set(ref(db, 'game/secret'), Number(code));
    el('secret').value = '';
    info('Code enregistré sur le serveur.');
  } catch {
    info('Firebase n’a pas enregistré le code.');
  } finally {
    el('save').disabled = false;
  }
};
el('logout').onclick = () => signOut(auth).catch(() => info('Déconnexion impossible.'));
