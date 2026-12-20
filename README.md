![Noria — Clients, factures, trésorerie et stocks](docs/diagrams/noria.svg)

# Noria

Noria aide les associations, les centres de formation et les entreprises à suivre ce que leurs clients doivent, ce qu’ils ont déjà payé et ce que l’organisation peut dépenser. Une même saisie met à jour les écrans concernés. Un versement réduit le crédit du client. Un achat de matériel réduit le solde et alimente le stock.

**[Essayer Noria](#essayer-noria) · [Architecture](#architecture) · [Données](#données) · [API](#api) · [Cas d’utilisation](#cas-dutilisation) · [Feuille de route](#feuille-de-route)**

> [!IMPORTANT]
> **Version actuelle — démonstration locale.** La connexion est simulée et les données restent dans le navigateur. Utilisez des informations fictives et un mot de passe de test unique. Le backend Express, PostgreSQL et les permissions décrits plus bas constituent l’architecture cible.

## Essayer Noria

1. Clonez le dépôt ou téléchargez son archive et décompressez-la.
2. Ouvrez [index.html](index.html) dans votre navigateur **depuis la copie locale**. Aucun serveur ni paquet npm n’est nécessaire pour cette version.
3. Choisissez **Créer un compte**, renseignez un profil fictif et sélectionnez le pays de l’organisation. Pour reproduire les exemples ci-dessous, choisissez le Maroc (MAD).

```bash
git clone https://github.com/BAHARI111/Noria.git
cd Noria
```

L’interface actuelle repose sur [le document HTML](noria-crm.html), [les styles](noria-crm.css) et [le JavaScript](noria-crm.js). Conservez ces fichiers ensemble. Rafraîchir la page conserve normalement les données dans le même navigateur. Changer de navigateur, déplacer les fichiers ou effacer les données locales peut les rendre inaccessibles.

![Navigation depuis la connexion vers la vue d’ensemble, les clients, les factures, la trésorerie, les stocks et le calendrier](docs/diagrams/navigation.svg)

### Deux parcours à vérifier

| Depuis un espace vide | Action dans Noria | Résultat attendu |
|---|---|---|
| 1 · Clients | Créer un prospect pour 300 MAD avec 100 MAD déjà payés | 100 MAD encaissés et 200 MAD à recevoir |
| 2 · Factures | Cliquer sur **Convertir en client** | La fiche devient active et la facture s’ouvre. Le solde reste à 100 MAD |
| 3 · Paiements | Enregistrer un deuxième versement de 100 MAD | 200 MAD encaissés et 100 MAD à recevoir |
| 4 · Trésorerie | Ajouter une autre recette de 300 MAD | 500 MAD disponibles |
| 5 · Stocks | Dans **Ajouter une dépense**, saisir 300 MAD pour 30 chaises et 1 bureau | 200 MAD disponibles et 31 unités ajoutées |

Le tableau de bord présente la trésorerie disponible. Le calcul porte sur les sommes reçues et décaissées. Les crédits clients restent à part. Ce solde ne mesure pas le bénéfice comptable.

> [!WARNING]
> Dans la démo, supprimer un client retire aussi sa facture et ses versements. Changer le pays modifie l’unité affichée sans convertir les valeurs. Les règles de conservation des pièces financières et de changement de devise devront être fixées avant la mise en production.

## Architecture

**Cible retenue — un monolithe modulaire en MVC, avec une couche de services et une API REST.** Le frontend reste en JavaScript. Les modules métier s’exécutent dans un seul serveur Express et partagent leurs services sans appels HTTP internes.

![Architecture MVC avec vue JavaScript, API Express, contrôles, contrôleur, service, Prisma et PostgreSQL](docs/diagrams/architecture.svg)

| Couche | Choix technique | Responsabilité |
|---|---|---|
| Vue | HTML, CSS, JavaScript, Fetch | Afficher les écrans et envoyer les requêtes JSON |
| Serveur | Node.js 24 LTS, Express, TypeScript | Exposer les routes sous `/api/v1` et gérer les erreurs |
| Contrôles | Zod, middlewares Express | Valider les paramètres, les filtres et le corps des requêtes. Vérifier l’accès |
| Contrôleur | TypeScript | Traduire la requête validée en appel métier et renvoyer le statut HTTP |
| Services | TypeScript | Appliquer les règles de gestion, coordonner les modules et leurs transactions |
| Modèle | Prisma ORM, PostgreSQL | Définir les relations, contraintes, requêtes et migrations |
| Identité | Argon2id, express-session, connect-pg-simple | Hacher les mots de passe et conserver les sessions côté serveur |
| Outils | Postman, pgAdmin, Git et GitHub | Tester les routes, examiner la base et versionner les modifications |
| Optimisation ultérieure | Redis | Mettre en cache les agrégats coûteux et partager les compteurs de limitation si nécessaire |

Le développement initial utilisera PostgreSQL installé localement. Docker, NestJS et Swagger ne sont pas requis. L’application devra fonctionner sans Redis.

<details>
<summary><strong>Arborescence cible du dépôt</strong> · ouvrir la structure complète</summary>

La migration se fera module par module. Les chemins ci-dessous décrivent l’organisation prévue. Les fichiers actuels restent à la racine jusqu’à leur migration.

```text
Noria/
├── frontend/
│   ├── index.html
│   ├── noria-crm.html
│   ├── assets/                     images, icônes et polices
│   ├── css/                        styles communs et par écran
│   └── js/
│       ├── main.js                 démarrage
│       ├── router.js               navigation
│       ├── api/                    client HTTP et appels par domaine
│       ├── modules/                interactions des écrans
│       └── utils/                  dates, devises et notifications
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   ├── src/
│   │   ├── config/                 environnement, base et sessions
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   │   ├── auth.routes.ts
│   │   │   │   ├── auth.controller.ts
│   │   │   │   ├── auth.service.ts
│   │   │   │   └── auth.schema.ts
│   │   │   ├── users/
│   │   │   ├── organizations/
│   │   │   ├── employees/
│   │   │   ├── roles/
│   │   │   ├── clients/
│   │   │   ├── invoices/
│   │   │   ├── payments/
│   │   │   ├── treasury/
│   │   │   ├── expenses/
│   │   │   ├── stock/
│   │   │   ├── dashboard/
│   │   │   └── calendar/
│   │   ├── middlewares/            session, autorisation, validation, erreurs
│   │   ├── utils/
│   │   ├── types/
│   │   ├── routes.ts               routes versionnées
│   │   ├── app.ts                  assemblage Express
│   │   └── server.ts               démarrage HTTP
│   ├── tests/
│   │   ├── unit/
│   │   └── integration/
│   ├── .env.example                variables attendues, sans secrets
│   ├── prisma.config.ts
│   ├── package.json
│   ├── package-lock.json
│   └── tsconfig.json
├── docs/
│   ├── diagrams/                   sources SVG du README
│   └── postman/                    collection de requêtes à venir
├── .github/workflows/ci.yml
├── .gitignore
└── README.md
```

Dans chaque module, les fichiers `*.routes.ts` associent les routes aux contrôleurs. Les fichiers `*.schema.ts` définissent les règles Zod. Les contrôleurs délèguent les calculs aux services. Le schéma Prisma centralise les contraintes qui doivent rester vraies pour tous les modules.

</details>

### Une organisation par contexte de travail

Un utilisateur peut appartenir à plusieurs organisations. Son rôle dépend de l’espace actif. Une adresse de service partagée peut servir de contact, mais chaque employé dispose d’un identifiant, d’un mot de passe et d’un moyen de récupération individuels.

![Samira est directrice d’une association en MAD et magasinière dans un commerce en CAD](docs/diagrams/organisations.svg)

Le serveur obtient l’identité depuis la session, vérifie l’appartenance et limite chaque lecture ou écriture à l’organisation autorisée. Un identifiant envoyé par le navigateur ne suffit jamais à accorder l’accès. Les références entre tables métier doivent aussi empêcher les liens entre deux organisations différentes.

## Données

![Cardinalités principales entre les comptes, organisations, clients, factures, versements, achats et articles](docs/diagrams/donnees.svg)

<details>
<summary><strong>Tables prévues et règles de gestion</strong></summary>

| Domaine | Tables principales |
|---|---|
| Identité | `users`, `sessions`, `password_resets`, `email_verifications` |
| Organisation | `organizations`, `organization_settings`, `memberships`, `departments`, `invitations` |
| Accès | `roles`, `permissions`, `role_permissions`, `membership_roles` |
| Relation client | `clients`, `invoices`, `invoice_items`, `payments` |
| Trésorerie | `income`, `expenses`, `expense_items` |
| Inventaire | `products`, `stock_movements`, `categories` |

- **Facturation.** Un client peut avoir plusieurs factures. Un versement peut précéder l’émission de la facture. Le rattachement de ce versement ne crée aucune recette supplémentaire.
- **Trésorerie.** Les paiements des clients sont enregistrés dans `payments`. La table `income` reçoit les autres recettes. Le solde additionne ces deux sources et déduit les dépenses effectives.
- **Montants.** Utiliser une représentation décimale exacte ou des unités monétaires entières adaptées à la devise. Le serveur calcule les totaux à partir des écritures validées.
- **Stock.** Une dépense peut comporter zéro ou plusieurs articles. Une quantité de stock est un entier strictement positif. Une sortie ne peut pas rendre le stock négatif.
- **Calendrier et statistiques.** Les agrégats proviennent des opérations datées. Les filtres de période distinguent les flux de la période et le solde global.

</details>

## API

Les routes suivantes décrivent le **contrat proposé**. Elles deviendront disponibles au fil du développement du backend. Une requête passe par la vérification de session et de permissions si nécessaire, la validation Zod, le contrôleur puis le service métier.

![Séquence cible d’un achat de 300 MAD avec deux lignes de stock et validation atomique de la transaction](docs/diagrams/achat.svg)

Pour une commande, le service Trésorerie transmet la même transaction Prisma au service Stock. Si une quantité est invalide ou si une écriture échoue, aucun débit ni mouvement de stock ne doit subsister. Une clé d’idempotence empêchera un double clic de créer deux achats.

<details>
<summary><strong>Exemple de requête</strong> · achat de plusieurs articles</summary>

`POST /api/v1/expenses` · `Content-Type: application/json`

```json
{
  "title": "Mobilier de la salle de formation",
  "category": "Mobilier",
  "amount": "300.00",
  "items": [
    { "name": "Chaise", "reference": "CH-01", "quantity": 30 },
    { "name": "Bureau", "reference": "BU-01", "quantity": 1 }
  ]
}
```

Le montant correspond à l’ensemble de la commande. La devise est celle de l’organisation active. Une dépense sans entrée en stock, comme un loyer, utilise une liste d’articles vide.

Réponse attendue après validation de la transaction · `201 Created`

```json
{
  "data": {
    "id": "exp_042",
    "amount": "300.00",
    "currency": "MAD",
    "stockUnitsAdded": 31,
    "availableBalance": "200.00"
  }
}
```

Les identifiants sont fictifs. Pour cet exemple, le solde avant achat est de 500 MAD.

</details>

<details>
<summary><strong>Catalogue des routes</strong> · préfixe commun <code>/api/v1</code></summary>

| Domaine | Méthode et chemin | Usage |
|---|---|---|
| Compte | `POST /auth/register` | Créer le propriétaire et son organisation |
| Session | `POST /auth/login`, `GET /auth/me`, `POST /auth/logout` | Ouvrir, vérifier et fermer la session |
| Identité | `POST /auth/verify-email`, `POST /auth/forgot-password`, `POST /auth/reset-password` | Vérifier et récupérer le compte |
| Organisations | `GET /organizations`, `POST /auth/switch-organization` | Lister les espaces accessibles et choisir le contexte |
| Clients | `GET /clients`, `POST /clients` | Rechercher, paginer et créer |
| Fiches | `GET /clients/:id`, `PATCH /clients/:id`, `DELETE /clients/:id` | Lire, modifier et supprimer selon les droits et les règles de conservation |
| Conversion | `POST /clients/:id/conversion` | Activer le client et préparer la facture |
| Versements | `POST /clients/:id/payments` | Enregistrer un montant reçu |
| Factures | `GET /invoices`, `POST /invoices`, `GET /invoices/:id`, `GET /invoices/:id/pdf` | Lister, émettre, consulter et imprimer |
| Trésorerie | `GET /treasury/balance`, `GET /treasury/movements` | Afficher le solde et les flux filtrés |
| Opérations | `POST /income`, `POST /expenses`, `POST /expenses/:id/cancellation` | Saisir une autre recette, acheter ou annuler |
| Inventaire | `GET /products`, `POST /products`, `PATCH /products/:id`, `POST /products/:id/movements` | Suivre les articles et les quantités |
| Équipe | `GET /employees`, `POST /invitations`, `PATCH /employees/:id/roles` | Inviter et gérer les accès |
| Pilotage | `GET /dashboard`, `GET /calendar` | Agréger les indicateurs et activités |

Les listes seront paginées côté serveur. Exemple de filtre · `GET /api/v1/clients?status=active&page=2&limit=20`.

Les erreurs renverront un code métier stable, un message et, si besoin, le champ concerné. Les statuts principaux seront `401` pour une session absente, `403` pour un droit manquant, `404` pour une ressource introuvable, `409` pour un conflit, `422` pour des valeurs invalides et `429` pour un excès de requêtes.

</details>

### Sécurité et fiabilité attendues

| Risque | Mesure prévue |
|---|---|
| Compte compromis | Hachage Argon2id, vérification de l’adresse individuelle et liens de récupération expirables à usage unique |
| Session détournée | HTTPS, cookie `HttpOnly`, `Secure` et `SameSite`, renouvellement de session après connexion, révocation à la déconnexion |
| Requête non autorisée | Protection CSRF, contrôle de l’origine, validation Zod et vérification des droits sur chaque ressource |
| Tentatives répétées | Limitation des tentatives de connexion et de récupération. Les quotas d’employés restent gérés en base |
| Doublon ou stock incohérent | Contraintes uniques, transactions et mises à jour conditionnelles en cas d’accès simultanés |
| Indicateurs périmés | Si Redis est activé, clés isolées par organisation, droits et période, expiration et invalidation après validation des écritures |
| Perte de données | Sauvegardes PostgreSQL et tests de restauration avant mise en production |

Références de conception · [Sessions Express](https://expressjs.com/en/resources/middleware/session.html) · [Transactions Prisma](https://www.prisma.io/docs/orm/fundamentals/transactions) · [Mots de passe](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) · [Autorisations](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) · [Protection CSRF](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)

## Cas d’utilisation

Le visiteur peut ouvrir une organisation ou se connecter. Une fois authentifié, le membre accède aux actions de son rôle dans l’espace choisi. Le schéma illustre les parcours principaux. La matrice précise les droits proposés.

![Cas d’utilisation UML du visiteur, du membre, de la direction, de la comptabilité, du commercial et du magasinier](docs/diagrams/cas-utilisation.svg)

<details>
<summary><strong>Matrice initiale des permissions</strong> · quatre rôles personnalisables</summary>

| Action | Direction | Comptable | Agent commercial | Magasinier |
|---|:---:|:---:|:---:|:---:|
| Voir le tableau financier | Oui | Oui | — | — |
| Consulter et créer des clients | Oui | Oui | Oui | — |
| Supprimer une fiche éligible | Oui | — | — | — |
| Convertir un prospect | Oui | Oui | Oui | — |
| Émettre et imprimer une facture | Oui | Oui | Oui | — |
| Encaisser et gérer les crédits | Oui | Oui | — | — |
| Enregistrer des dépenses | Oui | Oui | — | — |
| Consulter le stock | Oui | Oui | Oui | Oui |
| Modifier directement le stock | Oui | — | — | Oui |
| Gérer les membres, les rôles et les paramètres | Oui | — | — | — |

Un tiret indique un droit absent par défaut. L’enregistrement d’un achat autorisé peut générer une entrée de stock automatique. Cette opération ne donne pas au comptable le droit de modifier librement les quantités.

</details>

## Feuille de route

| Étape | Livrable | Critère de validation |
|---|---|---|
| Disponible | Démonstration locale | Les parcours clients, paiements, factures et achats fonctionnent dans le navigateur |
| 1 · Socle | Express, TypeScript, Zod, Prisma et PostgreSQL | Démarrer le serveur, valider la configuration et appliquer une migration sur une base vide |
| 2 · Identité | Inscription, connexion et sessions | Créer un compte, se déconnecter, puis se reconnecter depuis un autre navigateur |
| 3 · Organisations | Invitations, rôles et permissions | Refuser une opération interdite, y compris avec l’identifiant d’une autre organisation |
| 4 · Clients | Clients, factures et paiements | Rejouer les versements partiels et prouver qu’un double envoi ne double pas le solde |
| 5 · Opérations | Trésorerie, achats, stock et calendrier | Valider le scénario des 31 unités et son annulation en cas d’erreur |
| 6 · Transition | Import contrôlé des données locales | Vérifier les doublons, les devises, les quantités et les soldes avant bascule |
| 7 · Livraison | Tests, sauvegardes et déploiement | Tester une restauration et les accès concurrents. Activer Redis uniquement si les mesures le justifient |

Les tests accompagneront chaque module. Postman servira à vérifier les parcours HTTP. Vitest et Supertest couvriront les règles métier et les routes. ESLint, Prettier et GitHub Actions seront introduits progressivement.

**Premier jalon backend** · Une inscription depuis l’interface crée un utilisateur, une organisation et une appartenance de direction dans la même transaction PostgreSQL. Si l’une des trois créations échoue, aucune donnée partielle ne doit subsister.
