# 20. Mise en production : liste de contrôle

Liste à suivre le jour du passage en production, dans l'ordre. Chaque case vient d'un point qui a déjà posé problème ou qui ne se voit pas en développement. Les vérifications de sécurité restent dans `13-securite.md`.

État au 2026-12-09 : la base de développement contient les 5 525 questions des lots, après le tri automatique (`lots/tri-rapport.md`). Pour pouvoir tester l'application, elles y ont été **validées d'office**, sans relecture humaine, et les questions de démonstration ont été retirées. Cette validation ne vaut que pour la base de développement. Rien n'est encore en production.

## 1. Avant tout : mettre la banque à l'abri

- [ ] **Sauvegarder `lots/` et `sources/` hors de ce poste.** Les deux dossiers sont exclus de git (le dépôt est public) et de l'image Docker. Ils n'existent aujourd'hui que sur le poste de développement : un disque perdu, et la banque de questions est perdue avec. Stockage privé et chiffré, pas un dépôt public.
- [ ] Vérifier que la sauvegarde contient bien `lots/tri-rapport.md`, `lots/avant-tri/` et les quatre fichiers à importer (section 4) et les notes de relecture (`lots/lot-02/notes/`, `lots/variantes/notes/`, `lots/lot-01/NOTES-relecture.md`).

## 2. Code et base de données

Installation sur le VPS, une fois le DNS de `okayturtle.com` et `www.okayturtle.com` pointé dessus :

```
git clone https://github.com/lau2424/okayturtle.git ~/okayturtle
cd ~/okayturtle && ./scripts/install.sh    # crée .env et s'arrête : le remplir, puis relancer
```

Ensuite, chaque mise à jour : `cd ~/okayturtle && ./scripts/update.sh`. Le script sauvegarde la base, puis applique les migrations.

- [ ] Le code de la « famille » de questions est commité et déployé : colonne `questions.family`, tirage d'une seule question par famille (`src/lib/dal/attempts.ts`), champ `family` du fichier d'import.
- [ ] Sauvegarder la base de production avant toute migration : `./scripts/backup.sh`.
- [ ] Appliquer les migrations : `./scripts/update.sh` le fait, ou à la main `docker compose run --rm migrate`. Elles vont jusqu'à `drizzle/0011_user_last_login.sql`.
- [ ] `CRON_SECRET` est tiré au hasard par `./scripts/install.sh` à la création de `.env`. Vérifier que le service `cron` tourne : `docker compose logs cron`. Sans lui, le ménage ne dépend que du trafic, et les tâches des centres de plongée ne partent pas.
- [ ] **Lots des centres, en mode test Stripe avant la production** : acheter un lot, vérifier la facture (numéro de TVA du client, mention d'autoliquidation pour un centre de l'Union européenne), le crédit du stock par le webhook. Activer dans Stripe la facturation (Invoicing) et la collecte des numéros de TVA ; la facturation a un coût par facture. Le webhook doit recevoir `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `charge.refunded`, `charge.refund.updated`, `refund.failed`, `charge.dispute.created` et `charge.dispute.closed`. Tester aussi : remboursement des accès inutilisés depuis l'espace centre (le stock baisse, puis le webhook confirme), remboursement partiel fait à la main depuis le tableau de bord Stripe (le stock du lot baisse d'autant), contestation de test (le centre est suspendu ; gagnée, le lot redevient utilisable et le centre reste suspendu jusqu'à sa réactivation).
- [ ] Ne **jamais** utiliser `npm run db:push` en production. En développement la base a été mise à jour avec `db:push`. En production, seules les migrations du dossier `drizzle/` font foi.
- [ ] Ne jamais lancer `npm run db:seed` sur la production : il efface tout. Le script refuse une base non locale, mais la règle reste.
- [ ] Données de référence (fédérations, niveaux, domaines), une fois sur une base neuve : `npm run db:reference`, ou son équivalent dans le conteneur (section 4).

## 3. Relecture et validation des questions

Les questions importées arrivent en brouillon. Seules les questions **validées** sont servies aux candidats. Un statut se pose base par base : ce qui sera validé en développement ne passe pas en production.

- [ ] **Relecture humaine selon `06-pipeline-questions.md`.** Elle porte sur toutes les questions des domaines sécurité (physique pour les calculs, physiologie, décompression) et sur un échantillon de 20 % ailleurs. Si l'échantillon révèle plus d'une erreur de fond, le lot entier est relu. Les agents ont vérifié chaque question contre sa source, mais aucun moniteur ne les a encore relues.
- [ ] **Les 208 signalements du tri** (`lots/tri-rapport.md`, dernière section) : un point précis à confirmer par question. Le même rapport liste les 139 familles et 738 questions retirées, avec leur motif ; les questions retirées restent dans `lots/avant-tri/questions-retirees.json` si l'on veut en rétablir.
- [ ] **Points signalés par les relecteurs**, à trancher en priorité :
  - le vinaigre sur les piqûres de méduse, recommandé par le manuel US Navy mais contesté pour la galère portugaise ;
  - un calcul qui aboutit à une réserve de 40 bar, sous les 50 bar habituels ;
  - les questions où 1,6 bar de pression partielle d'oxygène est une mauvaise réponse, alors que certaines fédérations l'admettent comme limite de secours ;
  - les délais avant un vol en avion (12 h et 24 h) ;
  - la conduite à tenir en cas de panne d'ordinateur ;
  - les termes français absents du glossaire.

  Le détail figure, question par question, dans les fichiers de notes.
- [ ] **Outil de validation en masse : à construire avant la production.** L'admin valide une question à la fois et n'en liste que 500. Valider 5 525 questions à la main n'est pas réaliste. À prévoir : valider un lot entier, ou toutes les questions d'un domaine, une fois sa relecture faite, avec une trace dans le journal d'audit.
- [ ] Harmoniser, si on le souhaite, les drapeaux « sécurité » et « difficulté » à l'intérieur d'une même famille. Ils diffèrent parfois selon l'angle de la question.

## 4. Import en production

Les fichiers de `lots/` ne sont pas dans l'image : il faut les copier sur le serveur, hors du dossier de l'application, puis lancer l'import depuis le conteneur `migrate`, qui contient les scripts et `tsx`.

- [ ] Copier les quatre fichiers sur le serveur, dans un dossier lisible seulement par l'utilisateur de déploiement.
- [ ] Contrôler chaque fichier à blanc, puis l'importer, **dans cet ordre** (les familles des reformulations renvoient aux questions des lots précédents) :

  | Ordre | Fichier | Questions |
  |---|---|---|
  | 1 | `lots/pilote-01.json` | 50 |
  | 2 | `lots/lot-01.json` | 291 (dont 100 de standards) |
  | 3 | `lots/lot-02.json` | 1 246 |
  | 4 | `lots/lot-03-reformulations.json` | 3 938 |

  **En une commande, depuis le poste de développement :** `npm run lots:prod` copie les fichiers `lots/*.json` sur le serveur, les contrôle, demande confirmation, sauvegarde la base, importe, puis supprime les copies. Une question dont la clé est déjà en base est ignorée, quel que soit son statut : seules les absentes sont ajoutées, **directement en validé** (donc servies sans relecture ; l'import est noté dans le journal d'audit). Le serveur se désigne par `DEPLOY_SSH=utilisateur@adresse` dans `.env.local`, et doit être à jour (`./scripts/update.sh`).

  ```
  npm run lots:prod                          tous les fichiers lots/*.json
  npm run lots:prod -- lots/lot-04.json      seulement ce fichier
  npm run lots:prod -- --check               contrôle seul, rien n'est écrit
  npm run lots:prod -- --draft               importe en brouillon au lieu de validé
  npm run lots:prod -- --yes                 sans demande de confirmation
  ```

  Sur le serveur, `./scripts/import-lots.sh ~/lots` contrôle tous les fichiers `.json` du dossier ; avec `--apply`, il sauvegarde la base, importe dans l'ordre et affiche les nombres en base ; avec `--validated` en plus, les questions arrivent validées.

  À la main, fichier par fichier :

  ```
  docker compose run --rm -v /chemin/vers/lots:/app/lots:ro migrate npx tsx scripts/import-questions.ts lots/pilote-01.json
  docker compose run --rm -v /chemin/vers/lots:/app/lots:ro migrate npx tsx scripts/import-questions.ts lots/pilote-01.json --apply
  ```

- [ ] Après l'import, vérifier les nombres en base : 5 525 questions non démonstration, dont 3 944 rattachées à une famille.
- [ ] Une clé déjà importée est ignorée : une correction faite dans un fichier après l'import ne remplace rien. Une question corrigée se modifie dans l'admin, ou change de clé.
- [ ] Supprimer les fichiers copiés sur le serveur une fois l'import vérifié.

## 5. Examens blancs et standards

- [ ] **Formats d'examen réels** à saisir dans l'admin, avec la case « démonstration » décochée. Un format de démonstration n'est jamais utilisé en production : sans vrai format, l'examen blanc est indisponible.
- [ ] Un examen blanc prend **une question par famille**. Chaque domaine du format doit compter au moins autant de familles validées que de questions demandées, sinon l'examen est refusé.
- [ ] **Standards** : 25 questions seulement pour chacune de quatre fédérations, PADI, SSI, RAID et FFESSM, sans reformulation. Les autres fédérations n'ont rien : le bloc « standards » y est refusé.
- [ ] Standards RAID rédigés sur la version V58 de 2022 : à revoir avec la version en vigueur avant validation.

## 6. Juridique

- [ ] Registre des sources de `12-juridique.md` : les documents utilisés ont été trouvés sur le web, sans droit particulier. Le risque est accepté par le porteur du projet, avec la réserve de Claire : les standards sont la partie la plus exposée. À revoir avant une cession.
- [ ] Vérifier que la page « produit indépendant, sans lien avec les fédérations » est bien en ligne.
- [ ] Désactiver « Managed Payments » dans Stripe (Paramètres) : la société est le vendeur (décision 024).
- [ ] Compléter `LEGAL_ADDRESS` (numéro, code postal, ville, pays) et vérifier que la boîte `LEGAL_EMAIL` reçoit.
- [ ] Faire relire les quatre textes légaux, puis mettre `LEGAL_REVIEWED=1`.

## 7. Après l'import

- [ ] Avec un compte de test, en production :
  - une séance de 20 questions ;
  - une révision rapide de 6 questions par thème ;
  - un examen blanc ;
  - une séance « standards ».
- [ ] Contrôler qu'aucune séance ne contient deux formulations d'une même connaissance.
- [ ] Contrôler qu'aucune question de démonstration n'apparaît. Elles sont filtrées en production (`is_mock`).
- [ ] Surveiller les signalements les premiers jours : une question signalée comme fausse et touchant à la sécurité est masquée jusqu'à décision.
