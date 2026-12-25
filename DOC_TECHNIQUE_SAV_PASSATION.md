# Documentation Technique, MCO, SAV & Passation — Don de Mobilier FSJD (RSE & Réemploi)

> **Version du document** : 2.0 — Refonte Apple Liquid Glass, Bento & Mobile-Native  
> **Application** : Don de Mobilier — Fondation Saint-Jean-de-Dieu (RSE & Réemploi)  
> **Date de révision** : Décembre 2026  
> **Auteur & Contact technique** : Guilit KALUSEVI — [`guilitkaludevi@gmail.com`](mailto:guilitkaludevi@gmail.com) — [LinkedIn](https://www.linkedin.com/in/guilit-kalusevi/)

> **ALERTE SÉCURITÉ PRIORITAIRE (AVANT PASSATION / EXPLOITATION LARGE)**  
> La variable **`ADMIN_CODE`** est actuellement codée **en clair côté client** dans `index.html` (`const ADMIN_CODE = 'FSJD-RSE-2024'`, également documentée dans `README.txt`). Tout collaborateur inspectant le code source peut obtenir le rôle `admin` à l'inscription. **Une rotation immédiate de `ADMIN_CODE` est impérative avant la passation**, idéalement couplée au remplacement par des **Firebase Auth Custom Claims** ou une attribution manuelle du rôle depuis la console Firebase. Voir le détail complet en **Section 3** et **Section 7**.

---

## 1. Fiche d'identité de l'application

| Élément | Valeur |
| :--- | :--- |
| **Nom de l'application** | Don de Mobilier — FSJD (RSE & Réemploi) |
| **Dépôt Git** | `Don-de-mobilier` (branche principale : `main`) |
| **URL de production (GitHub Pages)** | `https://guilitkaludevi-creator.github.io/Don-de-mobilier/` |
| **Architecture applicative** | SPA monolithique statique *zero-build* (`index.html` unique) |
| **Projet Firebase** | `don-mobiliers` |
| **Auth Domain Firebase** | `don-mobiliers.firebaseapp.com` |
| **Bucket Firebase Storage** | `don-mobiliers.firebasestorage.app` |
| **Messaging Sender ID** | `1482266451` |
| **Web App ID** | `1:1482266451:web:a3ad51c3670e1d4ca173a6` |
| **Région recommandée (`README.txt`)** | `europe-west3` (Francfort) |
| **Sites / établissements gérés** | Centre **Lecourbe**, Centre **Sainte-Germaine** |
| **Catégories d'équipements** | `mobilier`, `informatique`, `livre` |
| **Finalité métier & RSE** | Réemploi interne inter-sites, traçabilité des dons, estimation CO₂ & valeur économique évités (démarche Bilan Carbone / **LUCIE 26000**) |
| **Personas cibles** | Collaborateurs FSJD (consultation Bento, filtres Spotlight, réservation rapide en *bottom-sheet* mobile) & Référents RSE / Logistique / Admin (modération, KPI multi-sites, export CSV) |
| **Contact passation** | Guilit KALUSEVI — `guilitkaludevi@gmail.com` — `https://www.linkedin.com/in/guilit-kalusevi/` |

### Dépendances externes (CDN)

Aucune dépendance npm ni étape de compilation. L'application charge uniquement :

- **Firebase JS SDK Compat `10.12.0`** (`firebase-app-compat.js`, `firebase-auth-compat.js`, `firebase-firestore-compat.js`, `firebase-storage-compat.js`) via `https://www.gstatic.com/firebasejs/10.12.0/`
- **Chart.js `4.4.0`** (`chart.umd.min.js`) via `https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js`
- **Google Fonts `Inter`** (avec pile système native `-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', 'Inter', system-ui, sans-serif`)

### Paramètres métier codés en dur dans `index.html`

- **Échéance de relance automatique** : `J+15` (`echeanceRelance`), bascule vers `non_reclame` déclenchée dans `checkExpired()` lorsqu'un compte `admin` ouvre l'application.
- **Barème d'impact RSE (`CO2E` / `VALE`)** :
  - **Mobilier** : bon `55 kg / 280 €`, correct `42 kg / 190 €`, mauvais `25 kg / 90 €`
  - **Informatique** : bon `38 kg / 320 €`, correct `28 kg / 220 €`, mauvais `14 kg / 90 €`
  - **Livre / Documentation** : bon `5 kg / 35 €`, correct `4 kg / 22 €`, mauvais `2 kg / 10 €`
- **Photos par annonce** : maximum `5` fichiers image, taille maximale `5 Mo` par photo (côté client ET côté `storage.rules`).
- **Thèmes d'interface** : **Obsidienne Polaire** (Dark) et **Givre Céleste** (Light), persistés dans `localStorage` sous la clé `fsjd-theme`.

---

## 2. Architecture & arborescence

### Arborescence du dépôt

```text
Don-de-mobilier/
├── index.html                        # Application SPA complète (UI Liquid Glass, logique métier, Firebase, Chart.js)
├── firestore.rules                   # Règles de sécurité Cloud Firestore (copie de référence à synchroniser)
├── storage.rules                     # Règles de sécurité Firebase Storage (limites taille & MIME)
├── README.txt                        # Guide de démarrage initial Firebase (5 étapes)
└── DOC_TECHNIQUE_SAV_PASSATION.md    # Présente documentation technique, MCO, SAV & passation
```

> **Note Service Worker** : Aucun fichier `sw.js` ni `manifest.webmanifest` n'est présent dans ce dépôt. L'application fonctionne en ligne via CDN/Firebase avec les méta-balises iOS/Android Mobile-Native intégrées (`viewport-fit=cover`, `interactive-widget=resizes-content`, `apple-mobile-web-app-capable`, double `theme-color`).

### Architecture logique

```mermaid
flowchart LR
    U["Collaborateur / Admin (Mobile & Desktop)"] -->|HTTPS| GH["GitHub Pages<br/>index.html (SPA Liquid Glass)"]
    GH -->|"Auth Email/Password"| FA["Firebase Authentication"]
    GH -->|"CRUD temps réel (onSnapshot)"| FS["Cloud Firestore<br/>(5 collections)"]
    GH -->|"Upload photos (< 5 Mo)"| ST["Firebase Storage<br/>annonces/{id}/..."]
    GH -->|"Graphiques RSE"| CJ["Chart.js 4.4.0"]
```

### Vues applicatives (`go(view, params)`)

| ID de vue | Rôle | Accès |
| :--- | :--- | :--- |
| `#view-login` | Connexion, inscription (avec champ optionnel `ADMIN_CODE`), mot de passe oublié | Public |
| `#view-catalog` | Galerie Bento photo, bandeau mini-KPI stock/CO₂, barre de recherche & filtres Spotlight | Collaborateur & Admin |
| `#view-post` | Dépôt d'une annonce (« Je donne » + upload jusqu'à 5 photos) ou d'une demande (« Je cherche ») | Collaborateur & Admin |
| `#view-my-posts` | Onglets *Mes dons*, *Mes demandes*, *Mes intérêts* | Collaborateur & Admin |
| `#view-detail` | Fiche détaillée, stepper de cycle de vie, galerie photo, impact RSE, liste des intéressés & actions | Collaborateur & Admin |
| `#view-admin-moderate` | Tableau de modération filtrable (`Toutes`, `en_attente`, `disponible`, `reserve`, `non_reclame`, `donne`) | Admin |
| `#view-admin-dashboard` | Compteur d'impact global, 5 Bento KPI, 4 graphiques Chart.js adaptés au thème, classement Top 5 services | Admin |
| `#view-admin-export` | Export CSV (`UTF-8 BOM`, séparateur `,` ou `;` pour Excel) avec filtres centre / statut / dates | Admin |
| `#view-settings` | Mise à jour du profil, changement de mot de passe, gestion de liste noire utilisateurs (bloc admin) | Collaborateur & Admin |

### Système de design & UX (v2.0)

- **Liquid Glass (Yadokari 0.1)** : surfaces `backdrop-filter: blur(26px) saturate(185%)`, reflets spéculaires supérieurs (`inset 0 1px 0`), rayons continus (`20–28px`), ombres ambiantes profondes.
- **Thèmes doubles** : *Obsidienne Polaire* (Dark) & *Givre Céleste* (Light), bascule instantanée `#theme-toggle` / `#login-theme-toggle` avec re-rendu automatique de Chart.js.
- **Mobile-Native** : `100dvh`, dock inférieur flottant en verre dépoli sous `768px`, modales *bottom-sheet* (`border-radius: 28px 28px 0 0` + poignée grabber), champs à `16px` minimum (évite l'auto-zoom iOS Safari), `env(safe-area-inset-*)`, `overscroll-behavior: contain`/`none`, `touch-action: manipulation`, `user-select: none` sur les contrôles uniquement.
- **Mouvement & Accessibilité** : courbes `--ease-apple: cubic-bezier(0.22, 1, 0.36, 1)` & `--ease-sheet: cubic-bezier(0.32, 0.72, 0, 1)`, révélations étagées non bloquantes (`45ms`), retour tactile `:active { transform: scale(0.97) }`, `:hover` strictement confiné à `@media (hover: hover) and (pointer: fine)`, prise en charge `prefers-reduced-motion: reduce` et `prefers-reduced-transparency: reduce`.

---

## 3. Modèle Firestore, Storage, Auth & RBAC réel

### Collections Cloud Firestore

| Collection | Clé | Champs principaux | Usages |
| :--- | :--- | :--- | :--- |
| **`users`** | `{uid}` | `email`, `displayName`, `prenom`, `nom`, `centre`, `service`, `role` (`collaborateur` \| `admin`), `isBlacklisted` (booléen optionnel), `createdAt` | Profil utilisateur, RBAC applicatif, liste noire admin |
| **`annonces`** | `{annonceId}` | `titre`, `description`, `type`, `etat`, `dimensions`, `centre`, `service`, `photos[]` (URLs Storage), `statut` (`en_attente` \| `disponible` \| `reserve` \| `donne` \| `non_reclame` \| `oriente`), `deposantId`, `deposantEmail`, `deposantNom`, `interessesIds[]`, `reservePour` (`{uid, email, nom}` \| null), `destinationFinale` (`interne` \| `freres` \| `association` \| null), `destinationNote`, `echeanceRelance` (J+15), `createdAt`, `updatedAt` | Cycle de vie complet des objets donnés |
| **`interets`** | `{interetId}` | `annonceId`, `userId`, `userEmail`, `userNom`, `createdAt` | Historique horodaté des marques d'intérêt (priorité premier arrivé) |
| **`demandes`** | `{demandeId}` | `description`, `type` (`mobilier` \| `informatique` \| `livre` \| `any`), `centre`, `service`, `demandeurId`, `demandeurEmail`, `demandeurNom`, `statut` (`en_attente`), `createdAt` | Besoins exprimés (« Je cherche ») & matching automatique au dépôt |
| **`notifications`** | `{notifId}` | `userId`, `message`, `annonceId`, `read`, `createdAt` | Alertes in-app temps réel (intérêt, réservation, matching demande) |

### Index composites Firestore requis

En raison des requêtes combinant `where` + `orderBy`, les index composites suivants doivent être actifs dans Firebase Console → Firestore → Index :

1. `notifications` : `userId` (ASC) + `createdAt` (DESC)
2. `interets` : `annonceId` (ASC) + `createdAt` (ASC)
3. `interets` : `userId` (ASC) + `createdAt` (DESC)
4. `annonces` : `deposantId` (ASC) + `createdAt` (DESC)
5. `demandes` : `demandeurId` (ASC) + `createdAt` (DESC)

### Authentification (Firebase Auth)

- Méthode activée : **Email / Mot de passe** uniquement.
- Réinitialisation : `auth.sendPasswordResetEmail(email)` via le lien *Mot de passe oublié ?*.
- Changement de mot de passe dans *Paramètres* : `user.updatePassword()` (nécessite une session récente, gère `auth/requires-recent-login`).
- **Attribution du rôle** : dans `handleRegister()`, si le champ `rcode` est strictement égal à `ADMIN_CODE`, le document `users/{uid}` est créé avec `role: 'admin'`, sinon `role: 'collaborateur'`.

### Règles de sécurité réelles (`firestore.rules` — lecture seule)

Contenu exact présent dans le dépôt :

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    match /annonces/{annonceId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null;
      allow update: if request.auth != null && (
        resource.data.deposantId == request.auth.uid ||
        get(/databases//documents/users/).data.role == 'admin'
      );
      allow delete: if request.auth != null && (
        resource.data.deposantId == request.auth.uid ||
        get(/databases//documents/users/).data.role == 'admin'
      );
    }
    match /interets/{interetId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null;
      allow delete: if request.auth != null && resource.data.userId == request.auth.uid;
    }
    match /demandes/{demandeId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null;
      allow update, delete: if request.auth != null && (
        resource.data.demandeurId == request.auth.uid ||
        get(/databases//documents/users/).data.role == 'admin'
      );
    }
    match /notifications/{notifId} {
      allow read: if request.auth != null && resource.data.userId == request.auth.uid;
      allow create: if request.auth != null;
      allow update: if request.auth != null && resource.data.userId == request.auth.uid;
    }
  }
}
```

### Règles de sécurité réelles (`storage.rules` — lecture seule)

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /annonces/{annonceId}/{allPaths=**} {
      allow read: if request.auth != null;
      allow write: if request.auth != null
        && request.resource.size < 5 * 1024 * 1024
        && request.resource.contentType.matches('image/.*');
    }
  }
}
```

### Matrice RBAC effective & vulnérabilités identifiées

| Action | Collaborateur authentifié | Déposant / Demandeur | Admin (`role == 'admin'`) | Anomalie / Risque constaté |
| :--- | :--- | :--- | :--- | :--- |
| Lire `users`, `annonces`, `interets`, `demandes` | Oui | Oui | Oui | Exposition large des e-mails professionnels aux utilisateurs connectés |
| Modifier son propre document `users/{uid}` | Oui | Oui | Oui | **ÉLEVÉ** : peut s'auto-attribuer `role: 'admin'` ou retirer `isBlacklisted: true` |
| Bloquer un tiers (`isBlacklisted`) | Non | Non | Bloqué par règle actuelle ! | `users/{userId}` n'autorise que `request.auth.uid == userId` (pas les admins) |
| Mettre à jour `annonces/{id}` | Non (bloque `interessesIds` !) | Oui | **Bug chemin `get()`** | Voir anomalies A1 & A2 ci-dessous |
| Supprimer `annonces/{id}` | Non | Oui | **Bug chemin `get()`** | Voir anomalie A1 ci-dessous |
| Uploader image `< 5 Mo` dans Storage | Oui | Oui | Oui | OK pour création (`image/*`, `< 5 Mo`) |
| Supprimer image dans Storage | **Non** | **Non** | **Non** | `allow write` vérifie `request.resource` qui vaut `null` sur `delete` |

#### Anomalies critiques constatées (NON modifiées dans cette intervention)

- **A1 — Chemin `get()` corrompu dans `firestore.rules` (lignes 13, 17, 30)** : `get(/databases//documents/users/).data.role == 'admin'` est privé des variables `$(database)` et `$(request.auth.uid)`. **Correction cible recommandée** (après validation et test en simulateur Firebase) : `get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin'`.
- **A2 — `interessesIds` mis à jour par un tiers** : la fonction `confirmInt()` met à jour `annonces/{id}.interessesIds` via `arrayUnion(uid)`. Avec la règle `update` actuelle sur `annonces`, tout collaborateur non-déposant reçoit `permission-denied`. Autoriser explicitement `request.resource.data.diff(resource.data).affectedKeys().hasOnly(['interessesIds'])` lors de la future révision des règles.
- **A3 — `ADMIN_CODE` en clair** : `FSJD-RSE-2024` visible dans `index.html` et `README.txt`. À révoquer et remplacer impérativement avant passation.
- **A4 — Droit de suppression Storage & fichiers orphelins** : `storage.rules` bloque `delete` (`request.resource == null`) et `delA()` ne supprime pas les objets Storage associés aux annonces supprimées.
- **A5 — Blocage `isBlacklisted` uniquement côté client** : vérifié dans `handleSubmitPost()`, non bloqué par les règles Firestore.
- **A6 — Clé Web `apiKey` Firebase** : normale côté client (identifiant public). Restreindre les *HTTP referrers* dans Google Cloud Console à `https://guilitkaludevi-creator.github.io/*` et `http://localhost:*`.

---

## 4. Déploiement (GitHub Pages + Firebase)

### A. Déploiement Frontend (GitHub Pages — actif)

La branche `main` alimente directement GitHub Pages (`https://guilitkaludevi-creator.github.io/Don-de-mobilier/`).

```powershell
# Vérification syntaxique obligatoire des <script> inline avant commit
node -e "const fs=require('fs'),vm=require('vm');const h=fs.readFileSync('index.html','utf8');[...h.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/gi)].forEach((m,i)=>new vm.Script(m[1]));console.log('JS OK');"

# Publication
git status
git add index.html DOC_TECHNIQUE_SAV_PASSATION.md
git commit -m "chore: update app and documentation"
git push origin main
```

Le déploiement GitHub Pages est effectif en **1 à 3 minutes** après le push. Penser à forcer le rafraîchissement (`Ctrl+Shift+R`) côté navigateur si besoin.

### B. Configuration & déploiement Firebase (projet `don-mobiliers`)

- **Règles Firestore & Storage** : à publier **uniquement** après validation et test dans le *Rules Playground* de la console Firebase :
  - Console Firebase → *Firestore Database* → *Règles* (ou `firebase deploy --only firestore:rules` après correction validée des anomalies A1/A2).
  - Console Firebase → *Storage* → *Règles* (ou `firebase deploy --only storage` après validation d'une règle `allow delete` explicite).
- **Domaines autorisés Firebase Auth** : Console Firebase → *Authentication* → *Settings* → *Authorized domains* → vérifier la présence de `guilitkaludevi-creator.github.io`.
- **Option alternative Firebase Hosting** (documentée dans `README.txt`) : si migration vers Firebase Hosting un jour, initialiser `firebase.json` sur `.` (sans écraser `index.html`) et déployer **exclusivement** avec `firebase deploy --only hosting`.

---

## 5. Maintenance préventive (MCO, quotas Storage, sauvegardes)

### Fréquence recommandée

| Périodicité | Action MCO | Responsable |
| :--- | :--- | :--- |
| **Hebdomadaire** | Traiter la file *Modération → En attente* et vérifier les objets passés en `non_reclame` (J+15) | Référent RSE / Admin |
| **Mensuelle** | Exporter un CSV de sauvegarde complète (`Export → Format Excel (;)`, aucun filtre) et l'archiver sur le Drive interne FSJD | Référent RSE |
| **Mensuelle** | Vérifier les quotas Firebase (**Spark** gratuit ou **Blaze**) : lectures/écritures Firestore, espace occupé et bande passante **Storage** | DSI / Support N2 |
| **Trimestrielle** | Purger manuellement les photos orphelines dans Storage (annonces supprimées ou dons archivés > 12 mois) | DSI / Admin Firebase |
| **Trimestrielle** | Vérifier la validité des CDN (`gstatic.com` Firebase `10.12.0`, `jsdelivr` Chart.js `4.4.0`) et la liste des comptes `role: 'admin'` dans `users` | DSI / Support N2 |
| **Semestrielle** | Tester la restauration d'un export Firestore / CSV et revoir les comptes des collaborateurs sortants (`isBlacklisted` ou suppression Auth) | DSI / RH |

### Vigilance quotas Firebase Storage (plan Spark gratuit)

- Limite historique gratuit : **5 Go de stockage** / **1 Go de téléchargement par jour** (vérifier les conditions tarifaires Firebase en vigueur sur le projet `don-mobiliers`, notamment l'exigence éventuelle du plan Blaze pour `firebasestorage.app`).
- À raison de **5 photos × ~3 Mo** par annonce, **100 annonces = ~1,5 Go**. Encourager la compression des photos avant envoi (ou ajouter ultérieurement un redimensionnement `<canvas>` côté client vers `1600px` JPEG `0.8` avant `sr.put(f)`).
- Configurer une **alerte budgétaire** (ex. `5 €` / `10 €`) dans Google Cloud Billing si le projet passe en plan Blaze.

### Sauvegardes & reprise

1. **Sauvegarde métier rapide** : onglet **Export** → export CSV sans filtre (inclut ID, centre, service, déposant, dates, statut, destination, CO₂, valeur).
2. **Sauvegarde technique complète (Firestore)** : via `gcloud firestore export gs://<bucket-backup>/fsjd-$(date)` (requiert plan Blaze) ou script Node/Admin SDK de sauvegarde JSON des 5 collections.
3. **Sauvegarde du code** : historique complet versionné sur GitHub (`git log`).

---

## 6. Runbook SAV — Top 8 incidents & procédures de résolution

### Incident 1 — Photos refusées ou téléversement bloqué (photos trop lourdes / mauvais format)
- **Symptôme** : toast d'avertissement `« X dépasse 5 Mo »`, fichier ignoré ou erreur `storage/unauthorized`.
- **Diagnostic** : `handlePhF()` et `storage.rules` limitent strictement chaque photo à `< 5 Mo`, `image/*`, et `5 photos max`. Certains clichés HEIC iPhone récents ou JPEG haute résolution dépassent 5 Mo ou ne sont pas reconnus comme `image/jpeg`.
- **Résolution** : demander la réduction/compression de l'image (< 2 Mo recommandé, format JPG/PNG/WebP). En évolution MCO, implémenter un redimensionnement automatique via `<canvas>` avant upload.

### Incident 2 — Exposition ou fuite du `ADMIN_CODE` / création d'un admin non autorisé
- **Symptôme** : un utilisateur inconnu apparaît avec accès *Modération*, *Tableau de bord*, *Export*.
- **Diagnostic** : le code `ADMIN_CODE` (`FSJD-RSE-2024`) est visible dans le code source de `index.html`.
- **Résolution immédiate** :
  1. Ouvrir **Firebase Console → Firestore → `users/{uid}`** et passer `role` à `'collaborateur'` (ou désactiver le compte dans **Firebase Auth**).
  2. Modifier `ADMIN_CODE` dans `index.html` (et le retirer de `README.txt` ou ne pas y laisser le secret actif), commit + push `main`.
  3. Solution définitive : supprimer le champ *Code administrateur* côté client et attribuer `role: 'admin'` uniquement côté console Firebase / Custom Claims.

### Incident 3 — Erreur `permission-denied` pour un admin lors de la validation ou suppression
- **Symptôme** : un admin clique sur *Publier*, *Supprimer* ou *Orienter* et obtient `Missing or insufficient permissions`.
- **Diagnostic** : vérifier dans **Firebase Console → Firestore → Règles** si le bug `get(/databases//documents/users/).data.role == 'admin'` (issu du fichier `firestore.rules` local) a été copié tel quel en production.
- **Résolution** : corriger la règle dans la console Firebase en `get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin'`, tester dans le *Rules Playground*, puis aligner le dépôt Git.

### Incident 4 — Droit de suppression d'annonce / photo Storage (`storage/unauthorized` ou fichiers orphelins)
- **Symptôme** : impossibilité de supprimer une image dans Storage côté client, ou l'espace Storage ne diminue pas après `delA()`.
- **Diagnostic** : dans `storage.rules`, `allow write` vérifie `request.resource.size` et `request.resource.contentType`, qui sont `null` lors d'un `delete()`. De plus, `delA()` ne supprime que le document Firestore, pas les fichiers dans `annonces/{id}/`.
- **Résolution** : en SAV immédiat, supprimer les fichiers orphelins depuis **Firebase Console → Storage → `annonces/{id}/`**. En correctif durable, séparer `allow create, update` et `allow delete` (réservé au propriétaire/admin via Custom Claims ou suppression via Cloud Function déclenchée sur `onDelete`).

### Incident 5 — Erreur `permission-denied` au clic sur « Je suis intéressé(e) »
- **Symptôme** : le document est parfois créé dans `interets`, mais le toast affiche une erreur et le compteur `❤️ N intéressés` sur la carte ne se met pas à jour.
- **Diagnostic** : `confirmInt()` exécute `db.collection('annonces').doc(id).update({ interessesIds: arrayUnion(...) })`. Les règles Firestore bloquent la mise à jour d'`annonces` par un utilisateur qui n'est ni déposant ni admin.
- **Résolution** : ajuster la règle `update` d'`annonces` pour autoriser l'ajout/retrait de son propre UID dans `interessesIds` uniquement (`affectedKeys().hasOnly(['interessesIds'])`), ou basculer l'affichage du compteur sur la collection `interets`.

### Incident 6 — Erreur Firestore « The query requires an index »
- **Symptôme** : message rouge dans *Catalogue*, *Mes annonces*, *Détail* ou panneau *Notifications* vide.
- **Diagnostic** : un des 5 index composites listés en Section 3 est absent ou en cours de construction.
- **Résolution** : ouvrir la console navigateur (`F12`), cliquer sur le lien direct Firebase fourni dans le message d'erreur pour créer l'index automatiquement, attendre le statut *Enabled* (2 à 5 min).

### Incident 7 — Écran bloqué sur le loader ou erreur réseau / domaine non autorisé
- **Symptôme** : spinner infini `Chargement…` ou erreur `auth/unauthorized-domain`.
- **Diagnostic** : CDN Firebase (`gstatic.com`) bloqué par le pare-feu/proxy d'entreprise FSJD, ou URL d'accès absente des *Authorized domains*.
- **Résolution** : vérifier l'accès HTTPS à `www.gstatic.com`, `cdn.jsdelivr.net`, `*.googleapis.com`, `*.firebaseapp.com`. Ajouter le domaine exact dans **Firebase Console → Authentication → Settings → Authorized domains**. Tester en navigation privée pour éliminer un cache corrompu.

### Incident 8 — Export CSV / Graphiques Chart.js vides ou illisibles après bascule de thème
- **Symptôme** : accents cassés dans Excel, graphiques vides ou libellés peu contrastés.
- **Diagnostic** : Excel FR attend le séparateur `;` (utiliser le bouton **Format Excel (;)** ; le fichier inclut déjà le BOM UTF-8 `\uFEFF`). Si les graphiques semblent vides, vérifier que des annonces existent au statut `donne` ou `oriente` pour les KPI CO₂.
- **Résolution** : privilégier **Format Excel (;)** ou *Données → À partir d'un fichier texte/CSV (UTF-8)* ; basculer le thème Clair/Sombre déclenche automatiquement le recalcul des couleurs Chart.js via `buildCharts(S.lastDashAll)`.

---

## 7. Checklist de passation post-départ

### Priorité 0 — Sécurité (OBLIGATOIRE avant handover)

- [ ] **ALERTE SÉCURITÉ PRIORITAIRE — Rotation impérative de `ADMIN_CODE`** : remplacer `'FSJD-RSE-2024'` dans `index.html` et retirer le code actif de `README.txt` ; communiquer le nouveau code uniquement par canal sécurisé (ou migrer vers Firebase Custom Claims).
- [ ] **Audit des comptes administrateurs** : vérifier tous les documents `users` ayant `role == 'admin'` et rétrograder ou supprimer tout compte non légitime ou appartenant à un ancien collaborateur.
- [ ] **Corriger et vérifier `firestore.rules` en console** : confirmer la présence de `get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin'`, restreindre la modification de `role`/`isBlacklisted` sur `users/{uid}`, et autoriser `interessesIds` + `isBlacklisted` admin.
- [ ] **Vérifier `storage.rules`** : séparer `allow create, update` (`< 5 Mo`, `image/*`) et `allow delete` (owner/admin) afin d'éviter les blocages et fichiers orphelins.
- [ ] **Restreindre la clé API Web Firebase** dans Google Cloud Console (HTTP referrers : `https://guilitkaludevi-creator.github.io/*`).

### Priorité 1 — Transfert d'accès & gouvernance

- [ ] Ajouter le repreneur / compte de service DSI FSJD comme **Propriétaire (Owner)** du projet Firebase `don-mobiliers` (IAM & Admin).
- [ ] Ajouter le repreneur comme **Maintainer / Admin** sur le dépôt GitHub `Don-de-mobilier` (vérifier l'activation de GitHub Pages sur `main`).
- [ ] Transférer l'accès à la facturation Google Cloud (si plan Blaze) et paramétrer les **alertes budget & quotas Storage**.
- [ ] Archiver la présente documentation (`DOC_TECHNIQUE_SAV_PASSATION.md`) dans la base de connaissances DSI / RSE FSJD.
- [ ] Valider un test de bout en bout par le repreneur : inscription collaborateur → dépôt avec photo → validation admin → marque d'intérêt → réservation → marquage *Donné* → export CSV Excel (`;`) → bascule thème *Givre Céleste* / *Obsidienne Polaire* sur desktop et mobile.

### Contacts & escalade

- **Auteur initial / Support transition** : Guilit KALUSEVI — [`guilitkaludevi@gmail.com`](mailto:guilitkaludevi@gmail.com) — [`https://www.linkedin.com/in/guilit-kalusevi/`](https://www.linkedin.com/in/guilit-kalusevi/)
- **Statut des règles** : lors de la révision v2.0, `firestore.rules` et `storage.rules` n'ont **pas** été modifiés automatiquement afin de préserver la stabilité de la production jusqu'à validation par la DSI FSJD.
