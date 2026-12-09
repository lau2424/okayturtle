import type { ArticleText } from "./types";

// Articles 1 à 5 du guide, en français. Contenu général : les prérequis et les règles
// d'examen changent, et chaque organisme publie les siens. Les chiffres cités sont les
// valeurs couramment publiées ; le texte renvoie toujours aux documents à jour.

export const frA: Record<"study-method" | "federations-compared" | "recreational-vs-technical" | "divemaster-and-equivalents" | "becoming-an-instructor", ArticleText> = {
  "study-method": {
    title: "La méthode pour réviser ta théorie de plongée pro",
    excerpt: "Relire son manuel ne suffit pas. Récupération active, répétition espacée, examens blancs : la méthode qui marche vraiment pour le Divemaster, le Guide de palanquée ou le monitorat, avec un planning type.",
    category: "Méthode",
    imageAlt: "Un plongeur évolue au-dessus d'un récif corallien.",
    blocks: [
      { type: "p", text: "Tu as passé des heures sur ton manuel, surligneur à la main. Tout te paraît clair… jusqu'à ce qu'on te pose la question autrement. Ce n'est pas un manque de travail : **relire donne l'illusion de savoir**. Le texte te semble familier, et ton cerveau confond « je reconnais » avec « je sais ». Le jour de l'examen, personne ne te montre le texte : il faut aller chercher l'information tout seul." },
      { type: "p", text: "La recherche en sciences de l'apprentissage a beaucoup étudié la question depuis plus d'un siècle. Quatre principes ressortent, très solides, et ils s'appliquent parfaitement à la théorie de plongée." },

      { type: "h2", text: "1. Se tester plutôt que relire : la récupération active" },
      { type: "p", text: "Chaque fois que tu vas chercher une réponse dans ta mémoire, tu renforces le chemin qui y mène. C'est l'**effet de test** : dans une étude devenue classique (Roediger et Karpicke, 2006), des étudiants qui s'étaient testés sur un texte s'en souvenaient nettement mieux une semaine plus tard que ceux qui l'avaient relu plusieurs fois, alors qu'ils se sentaient moins sûrs d'eux." },
      { type: "ul", items: [
        "**Réponds avant de regarder la solution**, même si tu n'es pas sûr. Une réponse fausse suivie d'une correction immédiate s'ancre mieux qu'une lecture passive.",
        "**Ferme le manuel et récite** : après un chapitre, écris de mémoire les trois idées principales et les formules. Puis compare.",
        "**Transforme tes notes en questions** : « loi de Henry » devient « Pourquoi un soda mousse-t-il quand on l'ouvre, et quel rapport avec l'ADD ? »",
      ] },

      { type: "h2", text: "2. Espacer les séances : la répétition espacée" },
      { type: "p", text: "Sans révision, on oublie vite : c'est la **courbe de l'oubli** décrite par Ebbinghaus dès 1885. Mais chaque révision faite au moment où l'on commence à oublier aplatit la courbe. Résultat : vingt minutes par jour pendant trois semaines battent largement une nuit blanche la veille de l'examen, pour le même temps total." },
      { type: "table", head: ["Quand revoir une notion", "Pourquoi"], rows: [
        ["Le jour même", "Corriger tout de suite la compréhension"],
        ["Le lendemain", "C'est là que l'oubli est le plus rapide"],
        ["3 à 4 jours après", "Consolider"],
        ["1 semaine après", "Vérifier que c'est durable"],
        ["Avant l'examen", "Dernier rappel, sans paniquer"],
      ] },
      { type: "p", text: "Tu peux le faire avec des fiches (la boîte de Leitner : une fiche réussie avance d'une case et revient moins souvent, une fiche ratée revient au début) ou avec un outil qui le fait pour toi." },

      { type: "h2", text: "3. Mélanger les thèmes : l'entrelacement" },
      { type: "p", text: "Le jour de l'examen, une question de physique suit une question de physiologie, puis un calcul de nitrox, puis une question de standards. Si tu n'as révisé que par blocs (tout Mariotte, puis tout Dalton), tu sais appliquer une formule quand on t'a dit laquelle, mais tu perds du temps à **reconnaître le type de problème**. Mélanger les thèmes dans une même séance est plus inconfortable, et c'est justement ce qui le rend efficace." },
      { type: "tip", title: "Bloc d'abord, mélange ensuite", text: "Quand tu découvres une notion, travaille-la seule quelques fois pour la comprendre. Dès qu'elle est comprise, passe aux séances mélangées. C'est le bon équilibre." },

      { type: "h2", text: "4. Passer des examens blancs dans les vraies conditions" },
      { type: "p", text: "Même nombre de questions, même durée, pas de manuel, pas de téléphone, d'une traite. L'examen blanc entraîne des compétences que les séances courtes n'entraînent pas : gérer son temps, garder sa concentration sur la durée, ne pas paniquer devant une question inconnue. Et surtout, il te donne une mesure honnête." },
      { type: "ul", items: [
        "**Un seul examen blanc ne veut rien dire** : un bon jour, un tirage favorable. Regarde la tendance sur trois.",
        "**Vise une marge** : si le seuil est à 75 %, viser 85 % en examen blanc te protège du stress du jour J.",
        "**Analyse chaque examen blanc** : quelles erreurs viennent d'un trou de connaissance, lesquelles d'une lecture trop rapide, lesquelles du temps ?",
      ] },

      { type: "h2", text: "5. Tenir le journal de ses erreurs" },
      { type: "p", text: "Note chaque erreur, la bonne réponse et surtout **la règle qui la corrige**, en une phrase. Au bout de quelques séances, tes vrais points faibles apparaissent : souvent deux ou trois notions qui reviennent sans cesse (les arrondis du nitrox, la pression absolue oubliée, une règle de standards). C'est là que se gagnent les points, bien plus qu'en relisant ce que tu sais déjà." },

      { type: "h2", text: "6. Comprendre avant de mémoriser" },
      { type: "p", text: "La théorie de plongée a une logique : presque tout découle de cinq lois physiques. Un accident de décompression, c'est la loi de Henry ; une surpression pulmonaire, c'est Boyle-Mariotte ; la narcose et la toxicité de l'oxygène, c'est Dalton. Quand tu rattaches chaque fait à sa cause, tu retiens moins de choses et tu sais répondre aux questions que tu n'as jamais vues." },
      { type: "tip", title: "Le test de l'explication", text: "Si tu n'arrives pas à expliquer une notion à un plongeur débutant en deux phrases, sans jargon, tu ne la maîtrises pas encore. Les candidats moniteurs le savent bien : enseigner, c'est le plus exigeant des examens." },

      { type: "h2", text: "Un planning type sur trois semaines" },
      { type: "table", head: ["Période", "Chaque jour (20 à 30 min)", "Chaque semaine"], rows: [
        ["Semaine 1", "Une séance de questions sur un thème nouveau, puis les erreurs de la veille", "Un examen blanc pour mesurer le point de départ"],
        ["Semaine 2", "Séances mélangées, tous thèmes", "Revue complète du journal d'erreurs"],
        ["Semaine 3", "Séances ciblées sur les 2 ou 3 domaines les plus faibles", "Deux examens blancs chronométrés"],
      ] },
      { type: "p", text: "En stage à l'étranger, avec des journées en mer, les séances courtes sont reines : six questions sur le bateau entre deux plongées valent mieux qu'aucune. Le sommeil compte aussi : c'est pendant la nuit que la mémoire consolide ce que tu as appris." },

      { type: "h2", text: "Ce que fait Okay Turtle pour toi" },
      { type: "p", text: "On a construit Okay Turtle exactement autour de ces principes, pour que tu n'aies pas à les organiser toi-même :" },
      { type: "ul", items: [
        "**Récupération active** : séances de 20 ou 30 questions, corrigées une par une, avec une **explication à chaque réponse** pour comprendre tout de suite.",
        "**Répétition des erreurs** : « Revoir mes erreurs » ne te repose que les questions ratées, et une question n'est jamais servie deux fois dans la même famille au cours d'une séance.",
        "**Séances courtes** : la révision rapide lance 6 questions sur un thème en un clic, parfait pour un trajet en bateau.",
        "**Examens blancs** chronométrés au format de ton examen (nombre de questions, durée, seuil), avec un chronomètre qui continue même si tu fermes la page.",
        "**Mesure honnête** : score par domaine, historique, et une jauge de préparation calculée sur tes trois derniers examens blancs.",
        "**Ta fédération, ta langue** : la théorie commune et les standards de ton organisme, en français ou en anglais.",
      ] },
      { type: "cta", title: "Teste-toi maintenant", text: "Tes premières questions sont gratuites, sans carte bancaire. Tu sauras en dix minutes où tu en es." },
    ],
  },

  "federations-compared": {
    title: "PADI, SSI, NAUI, CMAS, FFESSM… les vraies différences entre les fédérations",
    excerpt: "Moniteur indépendant ou rattaché à un centre, cursus modulaire ou club associatif, QCM ou écrit, BPJEPS en France : le guide détaillé de chaque organisme pour choisir ton parcours pro.",
    category: "Fédérations",
    imageAlt: "Un groupe de plongeurs en pleine eau au-dessus d'un récif.",
    blocks: [
      { type: "p", text: "Dans un club en France, on te parle de Niveau 2, de palanquée, de directeur de plongée et de MF1. Dans un centre en Thaïlande, d'Open Water, de Divemaster, d'IDC et de MSDT. Ce sont deux mondes qui plongent dans la même eau, mais qui ne s'organisent ni de la même façon, ni avec le même modèle économique. Quand tu passes pro, ces différences deviennent très concrètes : où tu pourras travailler, comment tu seras payé, combien te coûtera ton statut, et à quoi ressemblera ton examen." },

      { type: "h2", text: "Deux grandes familles" },
      { type: "p", text: "**Les organismes de formation internationaux** (PADI, SSI, NAUI, SDI/TDI, RAID…) sont des entreprises ou des associations qui conçoivent des cursus, éditent les supports et délivrent les certifications. Les cours sont modulaires et courts. Les professionnels payent une cotisation annuelle pour rester actifs et enseigner. Leur force : une carte reconnue partout dans le monde, et un cursus identique d'un pays à l'autre." },
      { type: "p", text: "**Les fédérations nationales**, généralement associatives, s'appuient sur un réseau de clubs et de bénévoles. Beaucoup sont membres de la **CMAS** (Confédération mondiale des activités subaquatiques), fondée en 1959 à Monaco, dont Jacques-Yves Cousteau fut le premier président. Leur force : une formation longue et progressive, une vraie vie de club, et souvent un rôle officiel auprès de l'État." },

      { type: "h2", text: "Les organismes internationaux, un par un" },
      { type: "h3", text: "PADI" },
      { type: "p", text: "Fondée en 1966 aux États-Unis, la Professional Association of Diving Instructors est l'organisme qui certifie le plus de plongeurs au monde. Ce qui la distingue :" },
      { type: "ul", items: [
        "**Le professionnel est membre à titre individuel.** Un moniteur PADI peut enseigner via un centre PADI, mais aussi **en indépendant**, à condition d'être à jour de sa cotisation et assuré selon les règles de son pays. C'est une vraie liberté pour les moniteurs itinérants.",
        "**Des standards très détaillés et identiques partout** : ratios, profondeurs, ordre des exercices, conditions. Ils sont réunis dans le manuel du moniteur et mis à jour régulièrement.",
        "**Un cursus pro balisé** : Divemaster, puis Open Water Scuba Instructor (OWSI) via l'IDC et l'IE, puis MSDT, IDC Staff Instructor, Master Instructor et Course Director.",
        "**Un coût plus élevé** que la moyenne : supports de cours obligatoires pour chaque élève, cotisation annuelle des professionnels, frais d'examen.",
        "**Une théorie évaluée par QCM** et un examen des standards à livre ouvert lors de l'IE.",
      ] },
      { type: "h3", text: "SSI" },
      { type: "p", text: "Scuba Schools International, fondée en 1970, rattachée aujourd'hui au groupe qui possède aussi Mares. Son modèle est différent sur un point clé :" },
      { type: "ul", items: [
        "**Le professionnel est rattaché à un centre SSI.** Un moniteur SSI enseigne au nom d'un centre agréé, qui délivre les certifications. Pas de moniteur totalement indépendant comme chez PADI : si tu changes de centre, tu changes de rattachement.",
        "**Des supports numériques largement gratuits** pour l'élève via l'application MySSI : le centre facture la formation, pas le manuel.",
        "**Plus de souplesse pédagogique** laissée au centre pour organiser les séances, dans le cadre des standards.",
        "**Un cursus pro en étapes** : Dive Guide, puis Divemaster, puis Open Water Instructor via l'ITC (Instructor Training Course), puis les niveaux de moniteur supérieurs jusqu'à Instructor Trainer.",
        "**Des passerelles faciles** : SSI propose des « crossovers » pour les professionnels venant d'autres organismes.",
      ] },
      { type: "h3", text: "NAUI" },
      { type: "p", text: "La National Association of Underwater Instructors, fondée en 1960 aux États-Unis, est une association à but non lucratif. Sa devise : « Dive Safety Through Education ». Elle est réputée pour laisser à ses moniteurs une grande **liberté pédagogique** (ajouter du contenu, adapter l'ordre des séances) tant que les exigences minimales sont respectées. Très présente en Amérique du Nord et en Asie, moins en Europe." },
      { type: "h3", text: "SDI et TDI" },
      { type: "p", text: "TDI (Technical Diving International), fondée en 1994, est l'un des grands noms de la plongée technique. SDI, sa branche récréative créée en 1998, a une particularité : **l'ordinateur de plongée est utilisé dès le premier niveau**, là où d'autres organismes enseignent d'abord les tables. Pratique si tu vises ensuite le tek dans la même famille." },
      { type: "h3", text: "RAID" },
      { type: "p", text: "Né dans les années 2000 autour des recycleurs, RAID s'est étendu à tout le cursus récréatif et technique. Il mise sur une formation **en ligne d'abord**, avec la théorie et les examens théoriques sur sa plateforme." },

      { type: "h2", text: "Les fédérations associatives" },
      { type: "h3", text: "CMAS" },
      { type: "p", text: "La CMAS n'est pas un organisme de formation au sens de PADI : c'est une **confédération** de fédérations nationales. Elle définit un système de niveaux en étoiles (plongeur 1, 2, 3 étoiles ; moniteur 1, 2, 3 étoiles) et délivre des cartes par l'intermédiaire de ses fédérations membres. En France, un plongeur FFESSM peut obtenir une **double carte FFESSM-CMAS**, utile à l'étranger. Les cursus réels restent ceux de chaque fédération nationale." },
      { type: "h3", text: "FFESSM (France)" },
      { type: "p", text: "La Fédération française d'études et de sports sous-marins, fondée en 1955, a reçu la **délégation de l'État** pour la plongée : c'est elle qui organise les compétitions officielles et définit les cursus fédéraux. Ses particularités :" },
      { type: "ul", items: [
        "**Un réseau de clubs associatifs**, avec des moniteurs majoritairement bénévoles, et des structures commerciales agréées.",
        "**Des niveaux qui donnent des prérogatives** définies par le Code du sport : Niveau 1 à 3, Guide de palanquée (Niveau 4), Directeur de plongée (Niveau 5).",
        "**Des formations longues** : un Niveau 2 ou un Niveau 4 se prépare souvent sur une saison, avec fosse l'hiver et mer au printemps.",
        "**Une théorie très présente** : physique, physiologie, décompression avec les tables MN90 de la Marine nationale, matériel, réglementation. Les épreuves sont souvent **écrites et rédigées**, avec des problèmes à résoudre, plutôt qu'un QCM.",
        "**Un parcours de moniteur bénévole** : Initiateur, MF1, MF2. Enseigner contre rémunération demande un diplôme d'État (voir plus bas).",
      ] },
      { type: "h3", text: "Les autres structures françaises" },
      { type: "p", text: "La **FSGT** (fédération omnisports) forme aussi des plongeurs selon les aptitudes du Code du sport. L'**ANMP** (Association nationale des moniteurs de plongée) et le **SNMP** (Syndicat national des moniteurs de plongée) regroupent des professionnels diplômés d'État et délivrent leurs propres brevets, reconnus par le Code du sport. L'**UCPA** forme également de nombreux plongeurs. Les grandes agences internationales sont aussi présentes en France, avec des règles particulières." },
      { type: "h3", text: "Ailleurs en Europe" },
      { type: "p", text: "Le **BSAC** britannique (fondé en 1953) suit un modèle de club, avec ses propres niveaux (Ocean Diver, Sports Diver, Dive Leader, Advanced Diver…). En Belgique, la **LIFRAS** (francophone) et la **NELOS** (néerlandophone) utilisent le système en étoiles ; en Allemagne le **VDST**, en Espagne la **FEDAS**, en Italie la **FIPSAS** jouent le même rôle." },

      { type: "h2", text: "Le cas français en détail" },
      { type: "p", text: "En France, la plongée encadrée par une structure (club ou centre) est réglementée par le **Code du sport**. C'est une exception : dans beaucoup de pays, seules les règles de l'organisme s'appliquent. Le Code définit deux choses." },
      { type: "h3", text: "Les aptitudes du plongeur" },
      { type: "table", head: ["Aptitude", "Signification", "Exemple de niveau FFESSM"], rows: [
        ["PE20", "Plonger encadré jusqu'à 20 m", "Niveau 1"],
        ["PE40 et PA20", "Encadré jusqu'à 40 m, autonome jusqu'à 20 m", "Niveau 2"],
        ["PA60", "Autonome jusqu'à 60 m", "Niveau 3"],
        ["GP", "Guider une palanquée", "Niveau 4"],
      ] },
      { type: "p", text: "Les brevets des autres organismes reçoivent des **équivalences** listées en annexe du Code du sport. Un plongeur PADI ou SSI peut donc plonger en club français, avec les aptitudes correspondant à sa carte et son expérience." },
      { type: "h3", text: "Les qualifications d'enseignant" },
      { type: "p", text: "Le Code classe les encadrants par niveaux d'enseignement, de **E1 à E4**, qui fixent la profondeur jusqu'à laquelle ils peuvent enseigner. Côté fédéral bénévole : l'Initiateur (E1, ou E2 s'il est aussi Guide de palanquée) enseigne dans la zone la moins profonde, le **MF1 (E3) jusqu'à 40 m**, le **MF2 (E4) jusqu'à 60 m**. Côté professionnel : le **BPJEPS** mention plongée subaquatique correspond en règle générale à E3, le **DEJEPS** à E4, et le DESJEPS au plus haut niveau." },
      { type: "tip", title: "Le point qui surprend les moniteurs étrangers", text: "Enseigner la plongée contre rémunération en France exige un diplôme d'État (BPJEPS, DEJEPS…) ou une qualification reconnue par l'administration. Un moniteur PADI ou SSI venu d'ailleurs ne peut pas simplement s'installer et facturer des cours : il doit faire reconnaître sa qualification ou passer le diplôme français. Renseigne-toi avant de signer un contrat." },

      { type: "h2", text: "Le tableau récapitulatif" },
      { type: "table", head: ["", "PADI", "SSI", "FFESSM"], rows: [
        ["Statut du moniteur", "Membre individuel, peut être indépendant", "Rattaché à un centre SSI", "Bénévole en club, ou diplôme d'État pour être payé"],
        ["Niveau de guide", "Divemaster", "Dive Guide puis Divemaster", "Guide de palanquée (N4)"],
        ["Premier niveau moniteur", "OWSI (IDC + IE)", "Open Water Instructor (ITC)", "MF1 (ou BPJEPS en pro)"],
        ["Durée type", "Quelques semaines en intensif", "Quelques semaines en intensif", "Souvent une saison ou plus"],
        ["Supports élève", "Payants, obligatoires", "Numériques, largement gratuits", "Manuels et cours du club"],
        ["Théorie", "QCM, standards à livre ouvert", "QCM", "Épreuves écrites, souvent rédigées"],
        ["Décompression", "Tables RDP ou ordinateur", "Tables ou ordinateur", "Tables MN90 et ordinateur"],
      ] },

      { type: "h2", text: "Ce que ça change pour ton examen" },
      { type: "ul", items: [
        "**La théorie de base est la même partout** : physique, physiologie, décompression, matériel. L'eau ne fait pas de différence entre les fédérations.",
        "**Les standards, eux, sont propres à chaque organisme** : ratios, profondeurs par niveau, procédures, rôles. C'est la partie qu'il faut apprendre dans les documents de ta fédération, et souvent la plus piégeuse.",
        "**Le format change** : un QCM chronométré se prépare avec beaucoup de questions et des examens blancs ; un écrit rédigé se prépare en rédigeant des raisonnements complets.",
        "**Les outils changent** : tables MN90 en France, RDP chez PADI, ordinateur chez SDI. Entraîne-toi avec ceux que tu auras le jour J.",
      ] },
      { type: "h2", text: "Peut-on passer d'une fédération à l'autre ?" },
      { type: "p", text: "Oui, et c'est très courant chez les professionnels : beaucoup de moniteurs ont deux ou trois cartes. Les organismes internationaux proposent des **crossovers** pour les moniteurs d'autres agences, souvent sur quelques jours, avec un examen sur leurs standards. Dans l'autre sens, la FFESSM et le Code du sport prévoient des équivalences et des passerelles, avec parfois des épreuves complémentaires. Dans tous les cas, ce sont surtout **les standards** qu'il faut réapprendre : la théorie, elle, te suit." },
      { type: "p", text: "Okay Turtle sépare justement les deux : une banque de **théorie commune** à toutes les fédérations, et une partie **standards** propre à la tienne. Tu choisis ta fédération une fois, et le format de tes examens blancs suit." },
      { type: "cta", title: "Choisis ta fédération", text: "Commence gratuitement avec la théorie commune, puis entraîne-toi sur les standards de ton organisme." },
    ],
  },

  "recreational-vs-technical": {
    title: "Plongée récréative ou technique : où passe la frontière ?",
    excerpt: "Profondeur, paliers obligatoires, trimix, redondance, recycleurs, organismes tek et cas français : tout ce qui sépare la plongée récréative de la plongée technique, en détail.",
    category: "Pratique",
    imageAlt: "Un plongeur technique équipé de plusieurs blocs remonte le long d'une ligne.",
    blocks: [
      { type: "p", text: "On imagine souvent la plongée technique comme une plongée « plus profonde ». C'est vrai, mais c'est surtout une plongée où **tu ne peux plus remonter directement à la surface** en cas de problème. Soit parce qu'un plafond physique t'en empêche (une épave, une grotte, la glace), soit parce qu'un plafond virtuel t'en empêche : des paliers de décompression obligatoires. Tout le reste en découle : le matériel, la planification, la formation et l'état d'esprit." },

      { type: "h2", text: "La plongée récréative" },
      { type: "p", text: "Dans la plupart des organismes internationaux (PADI, SSI, NAUI, SDI, RAID), la plongée récréative se définit par quelques limites claires :" },
      { type: "ul", items: [
        "**40 mètres maximum**, et généralement 18 m pour un premier niveau, 30 m après le niveau avancé et une spécialité profonde pour aller à 40 m ;",
        "**pas de palier de décompression obligatoire** : on reste dans la courbe de sécurité de sa table ou de son ordinateur, avec un palier de sécurité de 3 minutes vers 5 m fortement conseillé ;",
        "**de l'air ou du nitrox** jusqu'à 40 % d'oxygène environ, avec un seul mélange pendant la plongée ;",
        "**un accès direct à la surface** à tout moment : en cas de panne d'air, une remontée contrôlée ou un partage d'air avec le binôme suffit.",
      ] },
      { type: "p", text: "La gestion des problèmes repose sur le **binôme** : un seul bloc, un détendeur de secours (octopus), et un partenaire qui peut te donner de l'air." },

      { type: "h2", text: "La plongée technique" },
      { type: "p", text: "La plongée « tek » commence dès qu'on franchit l'une de ces limites. Comme la remontée directe n'est plus une option, chaque élément vital doit pouvoir tomber en panne sans mettre la plongée en danger. D'où cinq grandes différences." },
      { type: "h3", text: "1. La décompression planifiée" },
      { type: "p", text: "Les paliers ne sont plus une marge de sécurité, ils sont obligatoires, parfois pendant des dizaines de minutes. La plongée est planifiée à l'avance avec un logiciel (souvent basé sur le modèle de Bühlmann et des facteurs de gradient), et chaque plongeur a un plan de secours écrit en cas de perte d'un gaz." },
      { type: "h3", text: "2. Plusieurs gaz" },
      { type: "ul", items: [
        "**Le gaz fond** : air, nitrox ou trimix selon la profondeur.",
        "**Les gaz de décompression**, riches en oxygène, pour accélérer l'élimination de l'azote : par exemple un EAN50 à partir de 21 m et de l'oxygène pur à 6 m (PpO2 proche de 1,6 bar dans les deux cas).",
        "**Le trimix** (oxygène, hélium, azote) au-delà de 40 à 60 m : l'hélium remplace une partie de l'azote, ce qui réduit la **narcose** et la **densité du gaz**, donc l'effort respiratoire. On calcule une profondeur équivalente narcotique (END) pour choisir la proportion d'hélium.",
        "**Les mélanges hypoxiques** (moins de 21 % d'oxygène) pour les très grandes profondeurs, qui ne sont pas respirables en surface : il faut un gaz de transit pour la descente.",
      ] },
      { type: "h3", text: "3. La redondance" },
      { type: "p", text: "Bi-bouteille avec robinetterie isolable ou configuration **sidemount** (blocs sur les flancs), deux premiers étages, deux ordinateurs, deux lampes de secours, deux outils de coupe, un parachute de palier avec dévidoir. Les **blocs relais** (stages) portent les gaz de décompression. La règle : tout ce qui peut te tuer s'il tombe en panne doit être doublé." },
      { type: "h3", text: "4. La gestion des gaz" },
      { type: "p", text: "En récréatif, on surveille son manomètre et on garde 50 bar de réserve. En tek, on calcule avant la plongée la quantité de gaz nécessaire pour ramener **deux plongeurs** à la surface depuis le point le plus défavorable, en tenant compte du stress (consommation augmentée) : c'est le **minimum gas** ou « rock bottom ». En milieu fermé (grotte, épave), on applique souvent la **règle des tiers** : un tiers pour l'aller, un tiers pour le retour, un tiers pour la sécurité." },
      { type: "h3", text: "5. Les environnements fermés et les recycleurs" },
      { type: "p", text: "Pénétration d'épave, grotte, plongée sous glace : chacune demande une formation spécifique (fil d'Ariane, procédures de perte de visibilité, de perte du fil). Le **recycleur** (circuit fermé, CCR, ou semi-fermé) recycle le gaz expiré, élimine le CO2 dans une cartouche de chaux et réinjecte de l'oxygène pour garder une PpO2 constante : plongées longues, peu de bulles, mais une machine exigeante, à maîtriser parfaitement." },

      { type: "h2", text: "Les organismes et les cursus tek" },
      { type: "table", head: ["Organisme", "Cursus typique"], rows: [
        ["TDI", "Intro to Tech, Advanced Nitrox, Decompression Procedures, Extended Range, Trimix, Advanced Trimix"],
        ["PADI TecRec", "Tec 40, Tec 45, Tec 50, puis Tec Trimix 65 et Tec Trimix"],
        ["GUE", "Fundamentals, puis Tech 1 et Tech 2, avec une configuration standardisée pour toute l'équipe"],
        ["IANTD", "Nitrox technique, Normoxic Trimix, Trimix, recycleurs"],
        ["SSI, RAID", "Filières Extended Range (XR) et recycleurs"],
        ["FFESSM", "Nitrox, Nitrox confirmé, Trimix élémentaire, Trimix avancé, recycleurs"],
      ] },
      { type: "p", text: "Chez PADI, les numéros donnent la profondeur maximale : le Tec 40 autorise des paliers limités jusqu'à 40 m, le Tec 45 et le Tec 50 vont plus loin avec des gaz de décompression. GUE se distingue par une approche très standardisée (même matériel, mêmes procédures, mêmes gaz pour toute l'équipe)." },

      { type: "h2", text: "En France, la frontière est ailleurs" },
      { type: "p", text: "C'est une source de confusion fréquente. Un Niveau 3 FFESSM peut plonger **en autonomie jusqu'à 60 mètres à l'air** et faire des paliers de décompression obligatoires en suivant les tables MN90 ou son ordinateur. Un Niveau 2 descend à 40 m encadré. Ce qui serait de la plongée technique dans un centre international fait donc partie du cursus « loisir » français." },
      { type: "ul", items: [
        "Le Code du sport **limite la plongée à l'air à 60 mètres**. Au-delà, il faut des mélanges, donc des qualifications trimix.",
        "La plongée aux mélanges (nitrox, trimix) a ses propres aptitudes et ses propres conditions dans le Code du sport.",
        "À l'inverse, un plongeur formé dans un organisme international peut trouver les plongées françaises très engagées : paliers fréquents, profondeurs plus importantes, eau plus froide.",
      ] },
      { type: "tip", title: "Pour ton examen", text: "Même en récréatif, les questions sur la décompression, la narcose, la toxicité de l'oxygène et la gestion de l'air tombent à tous les coups. Un Divemaster ou un Guide de palanquée doit comprendre **pourquoi** les limites existent, pas seulement les connaître : c'est ce qui lui permet d'expliquer un briefing et de réagir à une situation imprévue." },

      { type: "h2", text: "Faut-il viser le tek ?" },
      { type: "p", text: "Ce n'est pas une étape obligatoire : beaucoup de professionnels font toute leur carrière en récréatif, et c'est là qu'est l'essentiel du travail. Mais le tek ouvre des sites inaccessibles autrement, et il rend meilleur plongeur : flottabilité, trim, gestion du stress, planification. Si tu y penses, la meilleure préparation est une théorie solide (pressions partielles, décompression, gestion des gaz) : exactement ce que tu travailles en préparant ton Divemaster ou ton monitorat." },
      { type: "cta", title: "Muscle ta théorie de décompression", text: "Lance une révision rapide sur la décompression ou la physique : 6 questions, chacune expliquée." },
    ],
  },

  "divemaster-and-equivalents": {
    title: "Divemaster, Guide de palanquée, Dive Leader : le même métier ?",
    excerpt: "Prérequis, prérogatives, épreuves et théorie attendue du premier niveau professionnel, organisme par organisme : PADI, SSI, FFESSM, CMAS, BSAC, avec les pièges à éviter.",
    category: "Carrière",
    imageAlt: "Trois plongeurs en pleine eau, au palier.",
    blocks: [
      { type: "p", text: "C'est souvent le moment où la plongée passe de loisir à projet : tu veux guider des plongeurs, assister des moniteurs, peut-être en faire ton métier ou partir travailler à l'étranger. Chaque fédération a un niveau pour ça. Les noms changent, les prérogatives aussi, mais le cœur du rôle reste le même : **emmener des plongeurs sous l'eau et les ramener en sécurité**." },
      { type: "table", head: ["Organisme", "Niveau de guide", "Niveau suivant"], rows: [
        ["PADI", "Divemaster", "Open Water Scuba Instructor"],
        ["SSI", "Dive Guide, puis Divemaster", "Open Water Instructor"],
        ["NAUI, SDI, RAID", "Divemaster", "Instructor"],
        ["FFESSM, FSGT", "Guide de palanquée (Niveau 4)", "MF1"],
        ["CMAS", "Plongeur 3 étoiles", "Moniteur 1 étoile"],
        ["BSAC", "Dive Leader", "Open Water Instructor"],
        ["LIFRAS / NELOS", "Plongeur 3 étoiles / 3*-duiker", "Moniteur / 1*-instructeur"],
        ["VDST", "DTSA***", "Tauchlehrer*"],
      ] },

      { type: "h2", text: "PADI Divemaster" },
      { type: "p", text: "C'est le premier niveau professionnel PADI, et le plus répandu dans le monde." },
      { type: "ul", items: [
        "**Prérequis** : 18 ans, Rescue Diver, formation aux premiers secours (EFR) de moins de 24 mois, un certificat médical, **40 plongées** pour commencer et **60** pour être certifié.",
        "**Contenu** : théorie (avec un examen final), exercices d'aisance aquatique (nage, sur-place, sauvetage), démonstrations de compétences notées sur une échelle de qualité, ateliers pratiques (cartographie d'un site, briefing, organisation d'une plongée de recherche), et une période d'assistance auprès de moniteurs.",
        "**Prérogatives** : guider des plongeurs certifiés, assister un moniteur en formation, encadrer certains programmes (randonnée palmée, réactivation de plongeurs certifiés), et avec une habilitation complémentaire, faire découvrir la plongée en piscine.",
        "**Statut** : professionnel membre de PADI, avec une cotisation annuelle pour rester actif.",
      ] },
      { type: "h2", text: "SSI Dive Guide et Divemaster" },
      { type: "p", text: "SSI sépare le rôle en deux étapes. Le **Dive Guide** apprend à guider des plongeurs certifiés ; le **Divemaster** ajoute l'assistance aux moniteurs et l'organisation des activités. Le candidat suit aussi la formation au sauvetage (Diver Stress & Rescue) et aux premiers secours (React Right). Comme tout professionnel SSI, le Divemaster exerce **rattaché à un centre SSI**." },
      { type: "h2", text: "FFESSM Guide de palanquée (Niveau 4)" },
      { type: "p", text: "C'est un niveau exigeant, réputé l'un des plus complets parmi les niveaux de guide." },
      { type: "ul", items: [
        "**Prérequis** : 17 ans au moins le jour de l'examen (18 ans pour encadrer), Niveau 3, la qualification de secourisme fédérale (RIFAP), une licence et un certificat médical. Une expérience solide en autonomie est fortement recommandée.",
        "**Prérogatives** : guider une palanquée en exploration jusqu'à 40 m, et en autonomie jusqu'à 60 m. Couplé à l'Initiateur, il peut aussi enseigner dans la zone peu profonde.",
        "**Épreuves** : condition physique (nage, apnée, mannequin), conduite de palanquée, sauvetage, et **épreuves théoriques** : trois écrits (désaturation ; anatomie, physiologie et physiopathologie du plongeur ; cadre réglementaire) et un oral sur le matériel. Chaque épreuve est notée, et certaines peuvent être éliminatoires selon le règlement en vigueur.",
        "**Format** : souvent un examen organisé par la commission technique régionale, après une formation au sein du club ou d'un stage.",
      ] },
      { type: "h2", text: "BSAC Dive Leader et CMAS 3 étoiles" },
      { type: "p", text: "Au BSAC, le **Dive Leader** apprend à organiser et diriger des plongées de club, avec un accent sur la planification et le sauvetage. Le **plongeur 3 étoiles CMAS** correspond, selon les fédérations, à un plongeur expérimenté capable de guider ; son contenu exact dépend de la fédération nationale qui le délivre." },

      { type: "h2", text: "Ce que fait un guide, partout" },
      { type: "ul", items: [
        "**Organiser la plongée** : choisir le site et le profil selon les conditions et le niveau des plongeurs, vérifier le matériel, faire un briefing clair (profil, paramètres, signes, procédures d'urgence).",
        "**Conduire le groupe** : gérer la vitesse, la profondeur, la consommation de chacun, la remontée et le palier.",
        "**Assurer la sécurité** : anticiper les problèmes, repérer un plongeur stressé avant qu'il ne panique, intervenir, porter secours et organiser l'évacuation.",
        "**Assister le moniteur** pendant les formations, en piscine comme en mer, en respectant ses consignes et les standards.",
        "**Être un modèle** : flottabilité parfaite, respect du milieu, attitude professionnelle avec les clients.",
      ] },

      { type: "h2", text: "La théorie qu'on attend de toi" },
      { type: "p", text: "Un guide doit comprendre ce qui se passe dans le corps et dans le matériel de ses plongeurs, et pouvoir l'expliquer dans un briefing. D'une fédération à l'autre, on retrouve presque toujours :" },
      { type: "table", head: ["Domaine", "Exemples de questions"], rows: [
        ["Physique", "Pression absolue, volume d'un gilet qui remonte, poids apparent, PpO2 à une profondeur"],
        ["Physiologie", "Mécanisme et prévention de l'ADD, surpression pulmonaire, narcose, essoufflement"],
        ["Décompression", "Lecture de table, plongée successive, majoration, remontée rapide"],
        ["Matériel", "Fonctionnement d'un détendeur, gel en eau froide, entretien, inspection des blocs"],
        ["Environnement", "Courants, marées, faune dangereuse, protection du milieu"],
        ["Standards", "Ratios, profondeurs maximales par niveau, procédures d'urgence de ton organisme"],
      ] },
      { type: "tip", title: "Le piège classique", text: "Beaucoup de candidats sont excellents dans l'eau et négligent la théorie, en se disant qu'elle se révisera la dernière semaine. C'est souvent elle qui retarde la certification, surtout au Niveau 4 où l'écrit pèse lourd. Commence tôt, un peu chaque jour, et passe des examens blancs." },

      { type: "h2", text: "Et après ?" },
      { type: "p", text: "Le niveau de guide ouvre la porte du monitorat : IDC chez PADI, ITC chez SSI, MF1 ou BPJEPS en France. La théorie y est approfondie, les calculs plus nombreux, et surtout tu devras l'**expliquer** à d'autres. Les candidats qui arrivent au monitorat avec une théorie solide ont l'esprit libre pour se concentrer sur la pédagogie." },
      { type: "cta", title: "Prépare ton niveau de guide", text: "Questions de théorie, examens blancs chronométrés et score par domaine, pour Divemaster comme pour Guide de palanquée." },
    ],
  },

  "becoming-an-instructor": {
    title: "Devenir moniteur de plongée : les étapes, fédération par fédération",
    excerpt: "IDC et IE chez PADI, ITC chez SSI, MF1 bénévole ou BPJEPS en France : prérequis, déroulé, épreuves et débouchés de chaque voie vers le monitorat.",
    category: "Carrière",
    imageAlt: "Un moniteur encadre des élèves en surface pendant un cours de plongée.",
    blocks: [
      { type: "p", text: "Devenir moniteur, c'est changer de rôle : tu ne plonges plus seulement pour toi ou pour guider, tu transmets. Les fédérations évaluent donc deux choses à la fois : ta maîtrise de la plongée et de sa théorie, et ta **capacité à l'enseigner** à des débutants, dans l'eau comme en salle. Le choix de la voie dépend surtout de l'endroit où tu veux travailler." },

      { type: "h2", text: "PADI : IDC puis IE" },
      { type: "ul", items: [
        "**Prérequis** : être Divemaster PADI (ou un niveau de guide équivalent d'un autre organisme), plongeur certifié depuis au moins 6 mois, 60 plongées pour commencer l'IDC et **100 plongées** pour se présenter à l'IE, formation de formateur aux premiers secours, certificat médical.",
        "**L'IDC (Instructor Development Course)** : en général une à deux semaines, dirigé par un Course Director. Au programme : la philosophie et les standards PADI, la façon de présenter la théorie, d'enseigner en piscine et en milieu naturel, la gestion des risques, le marketing et la vente.",
        "**L'IE (Instructor Examination)** : deux jours, conduit par un examinateur de PADI, indépendant du centre qui t'a formé. Épreuves : présentation théorique, enseignement en milieu protégé et en milieu naturel avec corrections d'erreurs, démonstrations de compétences, sauvetage, et **deux examens écrits** : la théorie (physique, physiologie, matériel, compétences et environnement, décompression) et les standards, à livre ouvert. Il faut atteindre 75 % dans chaque matière.",
        "**Après** : Open Water Scuba Instructor (OWSI), puis Specialty Instructor, **MSDT** (Master Scuba Diver Trainer, après cinq spécialités et 25 certifications), IDC Staff Instructor, Master Instructor, Course Director.",
      ] },
      { type: "h2", text: "SSI : l'ITC" },
      { type: "p", text: "L'**ITC (Instructor Training Course)** est dirigé par un Instructor Trainer SSI et se termine par une évaluation. Les prérequis comprennent le Divemaster SSI (ou équivalent), les formations au sauvetage et aux premiers secours, et un nombre minimal de plongées. Le moniteur SSI enseigne ensuite **au nom d'un centre SSI** auquel il est rattaché. Les niveaux suivants permettent d'enseigner les cours avancés, les spécialités, puis de former des professionnels." },
      { type: "h2", text: "NAUI, SDI, RAID" },
      { type: "p", text: "Chacun a son propre cursus, souvent organisé en stage intensif de quelques jours à quelques semaines, avec un examen final théorique et pratique. NAUI laisse une grande liberté pédagogique à ses moniteurs ; SDI enseigne avec l'ordinateur dès le premier niveau ; RAID mise sur la formation en ligne." },

      { type: "h2", text: "En France : deux voies, bénévole ou professionnelle" },
      { type: "h3", text: "La voie fédérale bénévole : Initiateur, MF1, MF2" },
      { type: "ul", items: [
        "**L'Initiateur (E1, puis E2 une fois Guide de palanquée)** est le premier pas : il enseigne dans la zone peu profonde, souvent en piscine et en début de formation.",
        "**Le MF1 (Moniteur fédéral 1er degré, E3)** enseigne jusqu'à 40 m et peut être directeur de plongée. Prérequis habituels : 18 ans, Guide de palanquée, secourisme (RIFAP), licence et certificat médical, plus le permis bateau côtier pour l'examen. L'Initiateur n'est pas obligatoire, mais il ouvre une filière allégée.",
        "**Le déroulé du MF1** : un stage initial, puis un **stage pédagogique en situation** (souvent plusieurs mois en club, sous la tutelle de moniteurs expérimentés), et enfin l'examen. On y évalue la pédagogie pratique (séances en milieu naturel), la pédagogie théorique (cours en salle), la réglementation, l'organisation de la plongée et le matériel.",
        "**Le MF2 (E4)** enseigne jusqu'à 60 m et forme les futurs moniteurs.",
        "**Limite importante** : MF1 et MF2 enseignent **bénévolement**. Ils ne peuvent pas être rémunérés pour enseigner.",
      ] },
      { type: "h3", text: "La voie professionnelle : BPJEPS et DEJEPS" },
      { type: "ul", items: [
        "**Le BPJEPS** mention plongée subaquatique est le diplôme d'État qui permet d'**enseigner contre rémunération**. Il correspond en règle générale au niveau E3. La formation dure plusieurs mois, en alternance entre un organisme de formation et une structure d'accueil, avec des exigences préalables (niveau de plongée, secourisme, tests techniques).",
        "**Le DEJEPS** correspond au niveau E4 : il ouvre l'enseignement jusqu'à 60 m, la formation de cadres et la direction technique.",
        "**Le DESJEPS** est le plus haut niveau, orienté vers l'expertise et la direction.",
        "Le titulaire d'un MF1 bénéficie souvent d'allègements pour entrer en BPJEPS : renseigne-toi auprès des organismes de formation.",
      ] },
      { type: "tip", title: "Tu vises l'étranger ou la France ?", text: "Pour travailler dans un centre à l'étranger, une certification de moniteur internationale (PADI, SSI…) est souvent la plus demandée. Pour travailler en France contre rémunération, il faut un diplôme d'État ou une qualification reconnue. Beaucoup de pros finissent par cumuler les deux." },

      { type: "h2", text: "Ce qu'on attend en théorie" },
      { type: "ul", items: [
        "**Comprendre en profondeur**, pas réciter : un élève posera toujours la question à laquelle tu ne t'attends pas, et ta crédibilité se joue là.",
        "**Calculer sans hésiter** : pressions, volumes, consommation, flottabilité, nitrox. Au monitorat, les calculs sont plus longs et combinent plusieurs lois.",
        "**Connaître les standards sur le bout des doigts** : ratios, profondeurs maximales par niveau, conditions des exercices, procédures. Une erreur de standard en situation réelle engage ta responsabilité.",
        "**Savoir expliquer simplement** : chaque notion doit pouvoir être présentée à un débutant en quelques minutes, avec un exemple concret.",
        "**La réglementation**, surtout en France : aptitudes, prérogatives, rôle du directeur de plongée, matériel de secours obligatoire.",
      ] },
      { type: "tip", title: "Les standards, une épreuve à part", text: "Chez plusieurs organismes, l'examen des standards se fait à livre ouvert. Ça ne veut pas dire qu'il est facile : sans savoir où chercher, le temps file. Entraîne-toi à retrouver vite l'information, et connais par cœur les chiffres qui reviennent tout le temps." },

      { type: "h2", text: "Combien de temps pour se préparer ?" },
      { type: "p", text: "Ça dépend de ton point de départ. Un Divemaster en activité qui guide tous les jours a la pratique, mais la théorie a parfois pris la poussière. Compte au moins **trois à quatre semaines de révisions régulières** avant le stage : arriver avec une théorie solide te laisse l'esprit libre pour la pédagogie, qui est la vraie nouveauté du monitorat. Pour le MF1, la préparation théorique s'étale naturellement sur toute la durée du stage en situation." },
      { type: "cta", title: "Arrive au monitorat avec une théorie solide", text: "L'offre Moniteur couvre aussi tous les niveaux Divemaster. Commence par les questions gratuites." },
    ],
  },
};
