# Bibliothèque

Application de suivi de lecture : étagères de trois livres, scan du code-barres avec la caméra,
recherche Google Books + Open Library (titre, auteur, pages, genre, couverture). Design en rayon 3D : les livres sont serrés en tranches et s'écartent pour montrer les couvertures, à l'horizontale ou à la verticale.
Aucune installation, aucun serveur : ce sont des fichiers statiques.

## Mettre en ligne avec GitHub Pages
1. Crée un dépôt GitHub (par exemple `bibliotheque`).
2. Dépose-y **tous** les fichiers de ce dossier, à la racine du dépôt (Add file → Upload files).
3. Va dans **Settings → Pages**, choisis « Deploy from a branch », la branche `main` et le dossier `/ (root)`, puis Save.
4. Après une minute, l'app est disponible sur `https://TON-PSEUDO.github.io/bibliotheque/`.
5. Sur iPhone : ouvre le lien dans Safari → Partager → « Sur l'écran d'accueil ». L'app s'ouvre alors en plein écran.

La caméra exige une page en HTTPS : GitHub Pages en fournit une.

## Synchroniser tes appareils (Firebase, gratuit, sans carte bancaire)
1. Va sur https://console.firebase.google.com et crée un projet (désactive Google Analytics, inutile).
2. **Build → Firestore Database → Créer une base de données** (mode production, région `eur3` ou `europe-west`).
3. Onglet **Règles** de Firestore : remplace tout par le contenu de `firestore.rules`, puis **Publier**.
4. **Build → Authentication → Commencer → Adresse e-mail / mot de passe** : active-le.
5. **Paramètres du projet (roue dentée) → Vos applications → icône Web `</>`** : enregistre une application web (sans Hosting). Firebase affiche un objet `firebaseConfig`.
6. Ouvre `config.js`, remplace `null` par cet objet (voir l'exemple dans le fichier) et envoie la modification sur GitHub.
7. Dans l'app : bouton « ⋯ » → Réglages → saisis un e-mail et un mot de passe → **Créer le compte**. Tes 40 livres partent dans le cloud.
8. Sur l'autre appareil : même adresse, « Se connecter ».
9. Sécurité : une fois ton compte créé, va dans Authentication → Paramètres → Actions de l'utilisateur et décoche « Autoriser la création de comptes ». Personne d'autre ne pourra s'inscrire.
   Dans Authentication → Paramètres → Domaines autorisés, vérifie que `ton-pseudo.github.io` est présent.

Fonctionnement : l'app reste utilisable hors ligne. Les changements sont envoyés au retour du réseau, et ceux faits sur un autre appareil arrivent en direct.
Si deux appareils modifient le même livre en même temps, la dernière modification gagne.

## Tes données
- Sans Firebase : elles sont enregistrées dans le navigateur de l'appareil (localStorage), pas sur un serveur. Avec Firebase : elles sont aussi copiées dans ton compte.
- Les 40 livres de départ sont dans `seed.js`. Ils ne sont chargés qu'à la première ouverture.
- Bouton « ⋯ » en haut à droite : **Exporter** / **Importer** une sauvegarde JSON, pour changer d'appareil ou ne rien perdre.
- Si tu vides les données du site dans Safari, la bibliothèque est effacée : pense à exporter.

## Fichiers
`index.html`, `style.css`, `app.js` (le code), `seed.js` (tes livres), `sw.js` (mode hors ligne),
`manifest.webmanifest` et `icons/` (icône de l'app), `config.js` (ta configuration Firebase), `sync.js` (synchronisation), `firestore.rules` (règles de sécurité à coller dans Firebase).
