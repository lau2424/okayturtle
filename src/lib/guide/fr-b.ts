import type { ArticleText } from "./types";

// Articles 6 à 10 du guide, en français. Les exemples de calcul ont été refaits à la main.

export const frB: Record<"diving-physics" | "physiology-and-decompression" | "nitrox-explained" | "exam-calculations" | "exam-day", ArticleText> = {
  "diving-physics": {
    title: "La physique de la plongée sans prise de tête",
    excerpt: "Pression absolue, Archimède, Boyle-Mariotte, Dalton, Henry, Charles : les lois qui tombent à chaque examen, expliquées simplement, avec leurs applications concrètes et des exemples corrigés.",
    category: "Théorie",
    imageAlt: "Des bulles d'air expiré remontent au-dessus d'un plongeur.",
    blocks: [
      { type: "p", text: "La physique fait peur à beaucoup de candidats. Pourtant, une poignée de lois suffit à expliquer presque tout ce qui se passe sous l'eau : pourquoi on équilibre ses oreilles, pourquoi on consomme plus au fond, pourquoi on fait des paliers, pourquoi le nitrox a une profondeur limite. Le secret tient en trois mots : **toujours la pression absolue**." },

      { type: "h2", text: "La pression, la base de tout" },
      { type: "p", text: "En surface, l'atmosphère exerce environ **1 bar** (on confond souvent bar et atmosphère, la différence est négligeable en plongée). Sous l'eau s'ajoute le poids de l'eau : **environ 1 bar tous les 10 mètres d'eau de mer**. En eau douce, moins dense, il faut un peu plus de 10 m pour ajouter 1 bar, mais on garde en général la même approximation pour les calculs d'examen, sauf indication contraire." },
      { type: "calc", title: "Pression absolue en mer", lines: ["P absolue = P atmosphérique + P hydrostatique", "P absolue = 1 + profondeur / 10", "À 10 m : 2 bar · à 20 m : 3 bar · à 30 m : 4 bar · à 40 m : 5 bar · à 60 m : 7 bar"] },
      { type: "p", text: "Le manomètre d'un bloc et le profondimètre mécanique affichent une **pression relative** (sans le bar atmosphérique). Toutes les lois des gaz, elles, se calculent en **pression absolue**. Oublier ce +1 est l'erreur numéro un des examens." },
      { type: "p", text: "Autre conséquence : les variations relatives sont les plus fortes près de la surface. De 0 à 10 m, la pression double (×2) ; de 30 à 40 m, elle n'augmente que de 25 % (×1,25). C'est pourquoi les oreilles se manifestent surtout dans les premiers mètres, et pourquoi la fin de la remontée est la phase la plus délicate." },
      { type: "tip", title: "En altitude", text: "Sur un lac de montagne, la pression atmosphérique est inférieure à 1 bar. Les variations relatives sont donc plus fortes à profondeur égale, et il faut des tables ou des réglages d'ordinateur adaptés." },

      { type: "h2", text: "Archimède : la flottabilité" },
      { type: "p", text: "Tout corps plongé dans un liquide reçoit une **poussée verticale vers le haut égale au poids du volume de liquide déplacé**. On compare donc deux forces : le poids réel du corps, et cette poussée." },
      { type: "calc", title: "Poids apparent", lines: ["Poids apparent = poids réel − poussée d'Archimède", "Eau douce : 1 L déplacé ≈ 1 kg de poussée", "Eau de mer : 1 L déplacé ≈ 1,03 kg de poussée"] },
      { type: "ul", items: [
        "Poids apparent **positif** : le corps coule (flottabilité négative).",
        "Poids apparent **nul** : il reste en équilibre (flottabilité neutre), c'est le but d'un plongeur bien stabilisé.",
        "Poids apparent **négatif** : il remonte (flottabilité positive).",
      ] },
      { type: "calc", title: "Exemple : le lestage en mer après la piscine", lines: ["Un plongeur et son équipement : 100 kg pour un volume de 100 L.", "En eau douce : poussée = 100 kg, poids apparent = 0, il est équilibré.", "En mer : poussée = 100 × 1,03 = 103 kg, poids apparent = −3 kg.", "Il lui faut environ 3 kg de lest en plus pour être équilibré en mer."] },
      { type: "p", text: "Applications à connaître : réglage du lestage, gilet stabilisateur, relevage d'objets au parachute, influence de la combinaison (le néoprène s'écrase en profondeur et perd du volume, donc de la flottabilité), et vidage du bloc (un bloc de 12 L contient environ 3 kg d'air à 200 bar : il s'allège au fil de la plongée)." },

      { type: "h2", text: "Boyle-Mariotte : pression et volume" },
      { type: "p", text: "À température constante, le volume d'une quantité de gaz varie à l'inverse de la pression absolue : **P × V = constante**, soit **P1 × V1 = P2 × V2**. Si la pression double, le volume est divisé par deux, et inversement." },
      { type: "calc", title: "Exemple : un ballon qui descend", lines: ["6 L d'air en surface (1 bar).", "À 10 m (2 bar) : 6 × 1 / 2 = 3 L", "À 30 m (4 bar) : 6 × 1 / 4 = 1,5 L", "Remonté de 30 m à la surface, un volume de 1,5 L redevient 6 L : il quadruple."] },
      { type: "p", text: "C'est la loi la plus utilisée en plongée. Elle explique :" },
      { type: "ul", items: [
        "**Les barotraumatismes** : oreilles, sinus, masque à la descente ; poumons à la remontée.",
        "**Le gilet et la combinaison** : l'air du gilet se dilate en remontant, il faut purger ; il se comprime en descendant, il faut gonfler.",
        "**La consommation** : à 30 m, chaque inspiration prend quatre fois plus de molécules d'air qu'en surface, donc le bloc se vide quatre fois plus vite.",
        "**L'autonomie et le gonflage des blocs** : on raisonne en « litres d'air détendu », P × V.",
      ] },
      { type: "tip", title: "Pourquoi on ne bloque jamais sa respiration", text: "Des poumons pleins à 10 m contiennent un volume d'air qui doublerait s'il ne pouvait pas s'échapper en remontant à la surface. Les alvéoles se déchirent : c'est la surpression pulmonaire, possible même dans une piscine de 3 à 4 m." },

      { type: "h2", text: "Dalton : les pressions partielles" },
      { type: "p", text: "Dans un mélange de gaz, chaque gaz se comporte comme s'il était seul. La pression qu'il exerce, sa **pression partielle**, est égale à la pression absolue multipliée par sa proportion dans le mélange. La somme des pressions partielles donne la pression absolue." },
      { type: "calc", title: "Formule et exemple", lines: ["Pp gaz = P absolue × fraction du gaz", "L'air : 21 % d'O2 (0,21) et 79 % d'N2 (0,79)", "Air à 40 m (5 bar) : PpO2 = 5 × 0,21 = 1,05 bar ; PpN2 = 5 × 0,79 = 3,95 bar", "À 60 m (7 bar) : PpO2 = 1,47 bar ; PpN2 = 5,53 bar"] },
      { type: "p", text: "Ce sont les pressions partielles, pas les pourcentages, qui agissent sur l'organisme. D'où :" },
      { type: "ul", items: [
        "**La narcose** à l'azote, qui augmente avec la PpN2.",
        "**La toxicité de l'oxygène** au-delà d'environ 1,6 bar de PpO2, et l'hypoxie en dessous d'environ 0,16 bar.",
        "**La pollution du gaz** : 1 % de monoxyde de carbone dans un bloc est déjà dangereux en surface, et cinq fois plus « puissant » à 40 m.",
        "**Tous les calculs de nitrox et de trimix** : profondeur maximale, meilleur mélange, profondeur équivalente.",
      ] },

      { type: "h2", text: "Henry : la dissolution des gaz" },
      { type: "p", text: "À température donnée, la quantité de gaz dissous dans un liquide est **proportionnelle à la pression partielle** de ce gaz au contact du liquide. Mais la dissolution n'est pas instantanée : elle prend du temps, et la vitesse dépend du tissu." },
      { type: "ul", items: [
        "**À la descente et au fond**, la PpN2 respirée augmente : l'azote se dissout dans le sang puis dans les tissus. C'est la **saturation**.",
        "**À la remontée**, la PpN2 diminue : les tissus se retrouvent **sursaturés** et rendent leur azote au sang, qui l'évacue par les poumons. C'est la **désaturation**.",
        "**Si la pression baisse trop vite**, la sursaturation devient trop forte et le gaz forme des bulles, comme une bouteille de soda ouverte d'un coup. C'est l'accident de décompression.",
      ] },
      { type: "p", text: "Toute la théorie de la décompression (tables, ordinateurs, vitesse de remontée, paliers) découle de cette loi." },

      { type: "h2", text: "Charles (ou Gay-Lussac) : la température" },
      { type: "p", text: "À volume constant, la pression d'un gaz est **proportionnelle à sa température absolue**, exprimée en kelvins (K = °C + 273). C'est le cas d'un bloc de plongée, dont le volume ne change pas." },
      { type: "calc", title: "Exemple : le bloc gonflé trop vite", lines: ["P1 / T1 = P2 / T2", "Bloc gonflé à 200 bar à 40 °C (313 K), puis plongé dans une eau à 20 °C (293 K).", "P2 = 200 × 293 / 313 ≈ 187 bar", "On a perdu 13 bar sans respirer une seule bouffée."] },
      { type: "p", text: "Inversement, un bloc plein laissé en plein soleil dans un coffre de voiture voit sa pression monter : c'est pour ça que les blocs sont protégés par un disque de rupture ou une soupape selon les robinetteries." },

      { type: "h2", text: "Et les autres notions qui tombent" },
      { type: "ul", items: [
        "**La lumière** : l'eau absorbe d'abord le rouge (dès les premiers mètres), puis l'orange et le jaune ; le bleu va le plus loin. La réfraction fait paraître les objets environ un tiers plus gros et un quart plus proches à travers le masque.",
        "**Le son** se propage environ quatre fois plus vite dans l'eau que dans l'air : on l'entend bien, mais on ne sait pas d'où il vient.",
        "**La chaleur** : l'eau conduit la chaleur environ 25 fois mieux que l'air. On se refroidit vite, même dans une eau qui paraît bonne.",
      ] },
      { type: "cta", title: "Vérifie que c'est acquis", text: "Lance une séance sur la physique : chaque réponse est corrigée et expliquée, et tu vois ton score dans ce domaine." },
    ],
  },

  "physiology-and-decompression": {
    title: "Physiologie et décompression : ce qu'il faut maîtriser",
    excerpt: "Barotraumatismes, accident de décompression, modèles de Haldane et Bühlmann, narcose, toxicité de l'oxygène, essoufflement, conduite à tenir : les accidents de plongée expliqués par leurs causes.",
    category: "Théorie",
    imageAlt: "Des plongeurs font un palier de décompression le long d'une ligne.",
    blocks: [
      { type: "p", text: "Apprendre la liste des symptômes par cœur ne suffit pas. Ce qu'on attend d'un professionnel, c'est de **relier chaque accident à sa cause physique** : c'est ce qui permet de le prévenir dans un briefing, de le reconnaître sur le bateau et de réagir correctement. On classe classiquement les accidents en trois familles : mécaniques, de décompression et biochimiques." },

      { type: "h2", text: "Les accidents mécaniques : les barotraumatismes" },
      { type: "p", text: "Ils découlent de **Boyle-Mariotte** : une cavité du corps remplie d'air ne s'équilibre pas avec la pression ambiante. Ils surviennent surtout là où la variation relative de pression est la plus forte, c'est-à-dire **près de la surface**." },
      { type: "h3", text: "Les oreilles" },
      { type: "p", text: "À la descente, la pression appuie sur le tympan. Il faut faire entrer de l'air dans l'oreille moyenne par la **trompe d'Eustache** : manœuvre de Valsalva (souffler nez pincé, à faire en douceur), Frenzel (pousser avec la langue), ou béance tubaire volontaire. Sans équilibrage : douleur, puis rupture possible du tympan, avec risque de vertige si l'eau froide entre dans l'oreille. Un Valsalva forcé ou fait à la remontée peut aussi léser l'oreille interne : c'est un accident grave." },
      { type: "h3", text: "Sinus, dents, masque, intestins" },
      { type: "p", text: "Sinus bouchés (rhume) : douleur au front ou aux pommettes. Plombage défectueux : douleur dentaire. Masque non équilibré par le nez : « placage de masque », yeux rouges. Gaz intestinaux qui se dilatent à la remontée : coliques. Tous suivent la même logique." },
      { type: "h3", text: "La surpression pulmonaire" },
      { type: "p", text: "C'est l'accident mécanique le plus grave. À la remontée, l'air des poumons se dilate ; s'il ne peut pas sortir (blocage de la respiration, panique, remontée rapide, spasme, zone pulmonaire mal ventilée), les alvéoles se déchirent. Conséquences possibles : passage d'air dans les vaisseaux (**embolie gazeuse artérielle**, avec signes neurologiques brutaux), pneumothorax, emphysème. Elle peut survenir **dès 2 à 3 mètres de profondeur**." },
      { type: "ul", items: [
        "**Prévention** : expirer pendant toute remontée d'urgence, ne jamais bloquer sa respiration, maîtriser sa vitesse de remontée, ne pas plonger avec une pathologie pulmonaire.",
      ] },

      { type: "h2", text: "L'accident de décompression (ADD)" },
      { type: "p", text: "Il découle de la **loi de Henry**. Pendant la plongée, l'azote se dissout dans les tissus en fonction de la profondeur et du temps. À la remontée, il doit repartir par le sang puis les poumons. Si la pression baisse plus vite que les tissus ne peuvent éliminer leur azote, des **bulles** se forment dans les tissus et les vaisseaux. Elles bloquent la circulation, compriment les tissus et déclenchent une réaction inflammatoire." },
      { type: "h3", text: "Les formes" },
      { type: "ul", items: [
        "**Cutanées** : démangeaisons (« puces »), marbrures de la peau (« moutons »).",
        "**Ostéo-articulaires** : douleurs profondes d'une articulation (« bends »), souvent l'épaule.",
        "**Neurologiques** : fourmillements, faiblesse ou paralysie d'un membre, troubles urinaires, troubles de la vue ou de la parole. Ce sont les plus graves.",
        "**Cochléo-vestibulaires** : vertiges violents, nausées, perte d'audition.",
        "**Signes généraux** : fatigue inhabituelle intense après la plongée, à ne jamais négliger.",
      ] },
      { type: "p", text: "Les signes apparaissent le plus souvent dans l'heure qui suit la sortie de l'eau, mais peuvent survenir jusqu'à 24 heures après, notamment en cas de voyage en avion ou en altitude." },
      { type: "h3", text: "Les modèles de décompression" },
      { type: "p", text: "Au début du XXe siècle, **John Scott Haldane** a proposé de représenter le corps par des **compartiments** (ou tissus théoriques) qui se chargent et se déchargent en azote à des vitesses différentes. Chaque compartiment a sa **période** : le temps nécessaire pour se saturer à moitié. Les compartiments courts (5 ou 10 minutes) se chargent et se vident vite ; les compartiments longs (plusieurs heures) lentement. Chaque compartiment tolère une certaine sursaturation : son **coefficient critique**. Quand la remontée ferait dépasser ce seuil, il faut un palier." },
      { type: "ul", items: [
        "**Les tables MN90** de la Marine nationale française, utilisées à la FFESSM, reposent sur 12 compartiments, de 5 à 120 minutes de période.",
        "**Le modèle de Bühlmann (ZH-L16)**, avec 16 compartiments, est la base de nombreux ordinateurs ; on y ajoute souvent des **facteurs de gradient** pour régler la prudence.",
        "**Les modèles à bulles** (RGBM, VPM) cherchent aussi à limiter la croissance des micro-bulles, et produisent souvent des paliers plus profonds.",
      ] },
      { type: "h3", text: "Les facteurs favorisants" },
      { type: "p", text: "Effort pendant ou après la plongée, froid, fatigue, déshydratation, âge, surpoids, remontée rapide, profils en yo-yo, plongées successives et multiples jours de plongée, apnée après la plongée, alcool, et le **foramen ovale perméable** (une communication entre les deux oreillettes du cœur, présente chez une partie importante de la population, qui peut laisser passer des bulles vers la circulation artérielle)." },
      { type: "h3", text: "La prévention" },
      { type: "ul", items: [
        "Respecter la vitesse de remontée (en général **autour de 10 m/min**, selon les tables, l'ordinateur ou l'organisme, plus lente dans les derniers mètres).",
        "Faire un **palier de sécurité** de 3 minutes vers 3 à 5 m, même quand il n'est pas obligatoire.",
        "Faire la plongée la plus profonde en premier, et la plus profonde au début de la plongée.",
        "Garder une marge par rapport aux limites, s'hydrater, éviter l'effort et l'apnée après la plongée.",
        "**Avion** : les recommandations courantes (notamment celles du DAN) sont d'attendre au moins **12 heures** après une plongée unique sans palier, **18 heures** après des plongées multiples ou plusieurs jours de plongée, et davantage après des plongées avec paliers obligatoires.",
      ] },
      { type: "h3", text: "La conduite à tenir" },
      { type: "ol", items: [
        "Mettre la victime au repos, allongée, et la protéger du froid.",
        "Administrer de l'**oxygène pur à fort débit** (inhalateur à haute concentration, 15 L/min) le plus tôt possible, sans l'arrêter même si les signes disparaissent.",
        "Faire boire de l'eau plate si la victime est consciente et n'a pas de nausées.",
        "Alerter les secours (en France, le CROSS en mer par la VHF canal 16, le 15 ou le 112 à terre) et organiser l'évacuation vers un **caisson hyperbare**.",
        "Noter les paramètres de la plongée et les heures d'apparition des signes, et surveiller les autres plongeurs de la palanquée.",
      ] },

      { type: "h2", text: "Les accidents biochimiques" },
      { type: "p", text: "Ils découlent de la **loi de Dalton** : un gaz devient gênant ou toxique au-delà d'une certaine pression partielle." },
      { type: "h3", text: "La narcose à l'azote" },
      { type: "p", text: "L'azote sous pression a un effet proche de l'ivresse : euphorie ou angoisse, ralentissement de la pensée, troubles de la mémoire, fixation sur une idée, mauvaise lecture des instruments. Les effets deviennent sensibles **vers 30 à 40 mètres à l'air**, avec une grande variabilité selon les personnes et les jours (fatigue, froid, stress, CO2, alcool). Ils **disparaissent en remontant de quelques mètres**. Le danger, c'est la mauvaise décision qu'on prend sans s'en rendre compte. En plongée technique, on la réduit avec le trimix." },
      { type: "h3", text: "La toxicité de l'oxygène" },
      { type: "ul", items: [
        "**Neurologique (effet Paul Bert)** : au-delà d'environ **1,6 bar** de PpO2, risque de **crise convulsive** sans prévenir, souvent fatale sous l'eau par noyade. Signes possibles avant : troubles visuels, contractions du visage, nausées, irritabilité, mais ils ne sont pas constants.",
        "**Pulmonaire (effet Lorrain Smith)** : exposition longue à une PpO2 au-dessus d'environ 0,5 bar, surtout en plongée technique ou en caisson. Irritation des poumons, toux, gêne respiratoire.",
        "On suit l'exposition avec l'« horloge SNC » (pourcentage de la limite neurologique) et les **OTU** pour la toxicité pulmonaire.",
      ] },
      { type: "h3", text: "L'essoufflement (hypercapnie)" },
      { type: "p", text: "Le CO2 produit par l'organisme s'accumule quand la ventilation devient inefficace : effort, froid, stress, combinaison trop serrée, détendeur qui respire mal, et surtout **gaz plus dense en profondeur**. Le plongeur respire vite et superficiellement, ce qui aggrave le problème : c'est un cercle vicieux qui peut mener à la panique. Réponse : s'arrêter, se tenir, **expirer longuement**, et remonter de quelques mètres si besoin. Le guide doit le repérer à la fréquence des bulles." },
      { type: "h3", text: "Le monoxyde de carbone" },
      { type: "p", text: "Un compresseur mal placé (prise d'air près d'un échappement) ou défectueux peut polluer l'air des blocs. Le CO se fixe sur l'hémoglobine à la place de l'oxygène. Signes : maux de tête, nausées, malaise, et le classique teint rouge, pas toujours présent. D'où l'importance de l'entretien et des analyses de l'air." },

      { type: "h2", text: "Les autres risques" },
      { type: "ul", items: [
        "**Hypothermie** : l'eau refroidit environ 25 fois plus vite que l'air. Frissons, maladresse, confusion. Le froid favorise aussi l'essoufflement et l'ADD.",
        "**Noyade** et syncope, notamment après une perte de connaissance sous l'eau.",
        "**Faune et environnement** : piqûres, coupures, courants, et accidents de surface (bateaux).",
      ] },
      { type: "tip", title: "Trois questions à te poser pour chaque accident", text: "Quelle loi l'explique ? Quand survient-il (descente, fond, remontée, après la plongée) ? Qu'est-ce qu'on fait concrètement pour le prévenir et pour réagir ? Si tu peux répondre aux trois, tu es prêt pour l'examen." },
      { type: "cta", title: "Entraîne-toi sur la physiologie", text: "Questions de physiologie et de décompression, avec l'explication du mécanisme à chaque fois." },
    ],
  },

  "nitrox-explained": {
    title: "Le nitrox expliqué : PpO2, profondeur maximale, profondeur équivalente",
    excerpt: "Avantages, limites, PpO2 maximale, MOD, meilleur mélange, profondeur équivalente air, exposition à l'oxygène, analyse et matériel : tout le nitrox pour ton examen, avec des exemples pas à pas.",
    category: "Théorie",
    imageAlt: "Une bouteille marquée « Enriched Air Nitrox » sur un bateau de plongée.",
    blocks: [
      { type: "p", text: "Le nitrox est un mélange d'oxygène et d'azote plus riche en oxygène que l'air. En plongée loisir, on utilise surtout des mélanges entre **22 et 40 % d'oxygène**, notés EAN (Enriched Air Nitrox) suivi du pourcentage : EAN32 contient 32 % d'O2 et 68 % d'N2. Les mélanges les plus courants sont l'EAN32 et l'EAN36." },

      { type: "h2", text: "Pourquoi du nitrox ?" },
      { type: "ul", items: [
        "**Moins d'azote** respiré, donc moins d'azote dissous : des **temps sans palier plus longs**, ou une marge de sécurité plus grande si on garde les limites de l'air.",
        "Des **intervalles de surface plus courts** entre deux plongées, intéressants pour les plongées successives.",
        "Beaucoup de plongeurs se sentent moins fatigués après la plongée, même si ce point est discuté.",
      ] },
      { type: "p", text: "Ce que le nitrox **ne fait pas** : il ne permet pas d'aller plus profond (au contraire), et il ne réduit pas la narcose de façon fiable, car l'oxygène est lui aussi considéré comme narcotique." },

      { type: "h2", text: "La formule de base" },
      { type: "calc", title: "Loi de Dalton appliquée à l'oxygène", lines: ["PpO2 = P absolue × FO2", "FO2 : fraction d'oxygène (0,32 pour un EAN32)", "Les trois formules dérivées :", "P absolue max = PpO2 max / FO2", "FO2 idéale = PpO2 max / P absolue", "PpO2 = P absolue × FO2"] },
      { type: "p", text: "Une astuce pour ne jamais se tromper : le **triangle de Dalton**. PpO2 en haut, P absolue et FO2 en bas. Cache ce que tu cherches : si les deux autres sont côte à côte, on multiplie ; si l'un est au-dessus de l'autre, on divise." },
      { type: "p", text: "Les organismes internationaux retiennent généralement une PpO2 maximale de **1,4 bar** pour la plongée, et **1,6 bar** comme limite absolue, réservée aux imprévus ou aux paliers. La FFESSM et le Code du sport retiennent 1,6 bar comme limite. **Vérifie toujours la valeur retenue par ta fédération** : c'est elle qui fait la bonne réponse à l'examen." },

      { type: "h2", text: "Profondeur maximale d'utilisation (MOD)" },
      { type: "calc", title: "EAN32 avec PpO2 max de 1,4 bar", lines: ["P absolue max = 1,4 / 0,32 = 4,375 bar", "Profondeur = (4,375 − 1) × 10 = 33,75 m", "On arrondit toujours vers le bas : 33 m"] },
      { type: "calc", title: "EAN32 avec PpO2 max de 1,6 bar", lines: ["P absolue max = 1,6 / 0,32 = 5 bar, soit 40 m"] },
      { type: "calc", title: "EAN36 avec PpO2 max de 1,4 bar", lines: ["P absolue max = 1,4 / 0,36 ≈ 3,89 bar", "Profondeur = 28,9 m, arrondie à 28 m"] },
      { type: "table", head: ["Mélange", "MOD à 1,4 bar", "MOD à 1,6 bar"], rows: [
        ["Air (21 %)", "56 m", "66 m"],
        ["EAN28", "40 m", "47 m"],
        ["EAN32", "33 m", "40 m"],
        ["EAN36", "28 m", "34 m"],
        ["EAN40", "25 m", "30 m"],
      ] },
      { type: "p", text: "La MOD doit être **écrite sur le bloc** et réglée dans l'ordinateur. Le guide la rappelle au briefing." },

      { type: "h2", text: "Le meilleur mélange" },
      { type: "p", text: "Pour une profondeur maximale prévue, on cherche le mélange le plus riche en oxygène qui reste sous la PpO2 maximale : c'est celui qui donne le plus d'avantage de décompression." },
      { type: "calc", title: "Plongée prévue à 30 m, PpO2 max 1,4 bar", lines: ["P absolue = 4 bar", "FO2 = 1,4 / 4 = 0,35", "Meilleur mélange : EAN35 (on arrondit vers le bas)"] },
      { type: "calc", title: "Plongée prévue à 25 m, PpO2 max 1,4 bar", lines: ["P absolue = 3,5 bar", "FO2 = 1,4 / 3,5 = 0,40", "Meilleur mélange : EAN40"] },

      { type: "h2", text: "La profondeur équivalente air (EAD)" },
      { type: "p", text: "Pour utiliser des **tables à l'air** avec du nitrox, on calcule la profondeur à laquelle l'air donnerait la même pression partielle d'azote. On lit ensuite la table à cette profondeur : le nitrox « se comporte » comme une plongée à l'air moins profonde." },
      { type: "calc", title: "EAN32 à 30 m", lines: ["Méthode : on égale les PpN2", "PpN2 réelle = 4 × 0,68 = 2,72 bar", "P absolue équivalente à l'air = 2,72 / 0,79 ≈ 3,44 bar", "EAD ≈ 24,4 m → on lit la table à la profondeur supérieure : 25 m"] },
      { type: "calc", title: "La même chose en une formule", lines: ["EAD = [(1 − FO2) × (profondeur + 10) / 0,79] − 10", "EAD = [0,68 × 40 / 0,79] − 10 ≈ 24,4 m"] },
      { type: "tip", title: "Les arrondis, source n°1 d'erreurs", text: "MOD et meilleur mélange : on arrondit **vers le bas**, pour rester du côté de la sécurité. EAD : on lit la table à la profondeur **supérieure**. Le jour de l'examen, une réponse proposée qui arrondit dans le mauvais sens est souvent là pour te piéger." },

      { type: "h2", text: "L'exposition à l'oxygène" },
      { type: "p", text: "Plus la PpO2 est élevée, plus le temps d'exposition admissible est court. Les tables de la NOAA, utilisées par la plupart des organismes, donnent par exemple :" },
      { type: "table", head: ["PpO2", "Exposition maximale (une plongée)"], rows: [
        ["1,6 bar", "45 min"],
        ["1,5 bar", "120 min"],
        ["1,4 bar", "150 min"],
        ["1,3 bar", "180 min"],
        ["1,2 bar", "210 min"],
        ["1,0 bar", "300 min"],
      ] },
      { type: "p", text: "On exprime cette exposition en **pourcentage de la limite SNC** (l'« horloge oxygène ») : 30 minutes à 1,4 bar représentent 30/150 = 20 %. Les ordinateurs nitrox le calculent automatiquement. En plongée récréative, on reste en général loin de ces limites ; c'est en plongée technique, avec des gaz de décompression riches, qu'elles deviennent déterminantes, avec le suivi pulmonaire en OTU." },

      { type: "h2", text: "Analyse, marquage et matériel" },
      { type: "ul", items: [
        "**Chaque plongeur analyse son propre mélange** avant la plongée, avec un analyseur étalonné, et note le résultat, la date et sa signature sur un registre ou une étiquette.",
        "**Le bloc est identifié** (étiquette nitrox, souvent bande verte et jaune) avec le pourcentage d'O2 et la MOD.",
        "**Le matériel doit être compatible** avec l'oxygène au-delà d'une certaine proportion, selon les règles de ton organisme et de ton pays : nettoyage, graisses et joints adaptés. En Europe, certains pays imposent un raccord spécifique (M26×2) pour les blocs de mélanges.",
        "**L'ordinateur est réglé** sur le bon pourcentage avant chaque plongée : une erreur de réglage fausse toute la décompression et la protection oxygène.",
        "**Les méthodes de fabrication** : mélange par pressions partielles (on ajoute de l'oxygène pur, puis de l'air), mélange en continu, ou membrane. Elles relèvent de qualifications de gonfleur spécifiques.",
      ] },
      { type: "cta", title: "Calcule, vérifie, recommence", text: "Les questions de calcul d'Okay Turtle ont leurs valeurs vérifiées par programme, et chaque réponse détaille le calcul." },
    ],
  },

  "exam-calculations": {
    title: "Les calculs qui tombent à l'examen, et comment ne plus les rater",
    excerpt: "Pression absolue, consommation et autonomie, consommation réelle mesurée, flottabilité, relevage, gonflage depuis un tampon, température : une méthode en quatre étapes et des exemples corrigés.",
    category: "Théorie",
    imageAlt: "Écran d'un ordinateur de plongée affichant profondeur, temps et palier.",
    blocks: [
      { type: "p", text: "Les calculs font peur, mais ce sont souvent les questions les plus faciles à réussir : une fois la méthode acquise, il n'y a pas de piège de formulation, juste une démarche à suivre. Et ils reviennent sous quelques formes seulement. Voici la méthode, puis les grands classiques, corrigés pas à pas." },

      { type: "h2", text: "La méthode en quatre étapes" },
      { type: "ol", items: [
        "**Écris ce que tu cherches** et l'unité attendue (litres, bar, minutes, mètres, kilos).",
        "**Convertis toutes les profondeurs en pression absolue.** C'est l'erreur la plus fréquente.",
        "**Pose la formule**, puis seulement les chiffres. Si tu te trompes dans le calcul, le raisonnement reste juste.",
        "**Vérifie l'ordre de grandeur** : une autonomie de 3 heures à 40 mètres, un gilet qui contient 200 L ou un plongeur de 30 kg sont des erreurs.",
      ] },

      { type: "h2", text: "1. Consommation et autonomie" },
      { type: "p", text: "Ta consommation en surface se multiplie par la pression absolue : tu respires le même volume à chaque inspiration, mais d'un gaz plus dense. On raisonne toujours en **litres d'air détendu** (mesurés à la pression atmosphérique) : volume du bloc × pression." },
      { type: "calc", title: "Bloc de 12 L gonflé à 200 bar, réserve de 50 bar, consommation de 20 L/min en surface, plongée à 30 m", lines: ["Air utilisable : (200 − 50) × 12 = 1 800 L", "Consommation à 30 m : 20 × 4 = 80 L/min", "Autonomie au fond : 1 800 / 80 = 22,5 min", "Sans compter la remontée et les paliers, qui consomment aussi."] },
      { type: "calc", title: "Variante : avec la remontée", lines: ["Même plongée, remontée à 10 m/min jusqu'à 3 m, palier de 3 min à 3 m.", "Remontée de 30 à 3 m : 2,7 min à une pression moyenne d'environ 2,65 bar → 20 × 2,65 × 2,7 ≈ 143 L", "Palier à 3 m (1,3 bar) : 20 × 1,3 × 3 = 78 L", "Air disponible pour le fond : 1 800 − 143 − 78 = 1 579 L, soit 1 579 / 80 ≈ 19,7 min"] },

      { type: "h2", text: "2. Mesurer sa consommation réelle" },
      { type: "p", text: "La question inverse tombe aussi : à partir d'une plongée réelle, retrouver la consommation en surface (SAC ou RMV)." },
      { type: "calc", title: "Bloc de 15 L, de 200 à 90 bar en 40 min à 20 m de moyenne", lines: ["Air consommé : (200 − 90) × 15 = 1 650 L", "Consommation au fond : 1 650 / 40 ≈ 41,3 L/min", "Pression absolue à 20 m : 3 bar", "Consommation en surface : 41,3 / 3 ≈ 13,8 L/min"] },

      { type: "h2", text: "3. Flottabilité et lestage" },
      { type: "calc", title: "Un plongeur pèse 95 kg équipé pour un volume de 97 L, en mer", lines: ["Poussée d'Archimède : 97 × 1,03 ≈ 99,9 kg", "Poids apparent : 95 − 99,9 ≈ −4,9 kg", "Il flotte : il lui faut environ 5 kg de lest supplémentaire pour être équilibré."] },

      { type: "h2", text: "4. Relevage avec un parachute" },
      { type: "calc", title: "Une ancre de 40 kg et de 25 L de volume, en eau douce, à 20 m", lines: ["Poussée d'Archimède : 25 kg", "Poids apparent : 40 − 25 = 15 kg", "Il faut au moins 15 L d'air dans le parachute au fond.", "À 20 m (3 bar), ces 15 L correspondent à 15 × 3 = 45 L d'air pris dans le bloc (mesurés en surface).", "Avec un bloc de 12 L, cela fait baisser sa pression de 45 / 12 ≈ 3,75 bar."] },
      { type: "p", text: "Et la suite logique : en remontant, l'air du parachute se dilate (Boyle-Mariotte). Arrivés à 10 m (2 bar), les 15 L sont devenus 22,5 L : le parachute accélère. Il faut purger, ou utiliser un parachute ouvert qui évacue l'excédent." },

      { type: "h2", text: "5. Gonflage depuis un tampon" },
      { type: "p", text: "On raisonne en quantité de gaz : pression × volume. Et on n'oublie pas qu'un tampon ne peut pas descendre sous la pression de la bouteille qu'il remplit." },
      { type: "calc", title: "Combien de bouteilles vides de 12 L peut-on gonfler à 200 bar avec un tampon de 50 L à 300 bar ?", lines: ["Gaz du tampon : 50 × 300 = 15 000 bar·L", "Bouteille 1 : 15 000 − 12 × 200 = 12 600, soit 12 600 / 50 = 252 bar dans le tampon", "Bouteille 2 : 12 600 − 2 400 = 10 200, soit 204 bar dans le tampon", "Bouteille 3 : le tampon s'équilibre avec elle, 10 200 / (50 + 12) ≈ 164 bar. Elle n'atteint pas 200 bar.", "Réponse : 2 bouteilles pleines."] },

      { type: "h2", text: "6. Température" },
      { type: "calc", title: "Bloc gonflé à 230 bar à 35 °C, utilisé dans une eau à 15 °C", lines: ["Températures absolues : 35 + 273 = 308 K ; 15 + 273 = 288 K", "P2 = 230 × 288 / 308 ≈ 215 bar"] },

      { type: "h2", text: "7. Pressions partielles" },
      { type: "calc", title: "À quelle profondeur la PpN2 de l'air atteint-elle 3,2 bar ?", lines: ["P absolue = 3,2 / 0,79 ≈ 4,05 bar", "Profondeur ≈ 30,5 m"] },
      { type: "p", text: "Pour les calculs de nitrox (MOD, meilleur mélange, EAD), voir notre article dédié." },

      { type: "tip", title: "Les unités, l'autre piège", text: "Bar ou atmosphère, mètres ou pieds (1 m ≈ 3,3 ft ; 33 ft d'eau de mer ≈ 1 bar), litres « en surface » ou « au fond », pression relative du manomètre ou pression absolue : lis bien l'énoncé. Une réponse proposée correspond souvent au calcul fait avec la mauvaise unité." },
      { type: "h2", text: "Le tableau à connaître par cœur" },
      { type: "table", head: ["Profondeur", "P absolue", "Volume d'un ballon de 10 L", "Consommation de 20 L/min"], rows: [
        ["0 m", "1 bar", "10 L", "20 L/min"],
        ["10 m", "2 bar", "5 L", "40 L/min"],
        ["20 m", "3 bar", "3,3 L", "60 L/min"],
        ["30 m", "4 bar", "2,5 L", "80 L/min"],
        ["40 m", "5 bar", "2 L", "100 L/min"],
        ["60 m", "7 bar", "1,4 L", "140 L/min"],
      ] },
      { type: "p", text: "Chez Okay Turtle, les valeurs des questions de calcul sont **calculées par programme et vérifiées automatiquement**, pas saisies à la main. Quand tu te trompes, l'explication détaille le calcul étape par étape, et les mauvaises réponses proposées correspondent aux erreurs classiques : pression relative au lieu d'absolue, arrondi dans le mauvais sens, mauvaise unité." },
      { type: "cta", title: "Entraîne tes calculs", text: "Lance une séance de 20 questions et vois tout de suite où tu perds des points." },
    ],
  },

  "exam-day": {
    title: "Le jour de l'examen : plan de révision et pièges à éviter",
    excerpt: "Un programme sur quatre semaines, les pièges des QCM et des épreuves écrites, l'examen des standards à livre ouvert, et une check-list pour rester calme le jour J.",
    category: "Examen",
    imageAlt: "Un plongeur en surface, masque sur le visage, prêt à s'immerger.",
    blocks: [
      { type: "p", text: "Tu as la théorie en tête. Reste à la restituer au bon moment, dans le temps imparti, sans te faire piéger par une formulation ou par le stress. Ça aussi, ça se prépare, et c'est souvent ce qui fait la différence entre un candidat juste au-dessus du seuil et un candidat juste en dessous." },

      { type: "h2", text: "Un plan sur quatre semaines" },
      { type: "table", head: ["Semaine", "Objectif", "Concrètement"], rows: [
        ["1", "Faire le point", "Un examen blanc complet le premier jour pour repérer tes domaines faibles. Puis 20 à 30 minutes par jour, tous thèmes mélangés."],
        ["2", "Attaquer les points faibles", "Séances ciblées sur les deux ou trois domaines les plus bas. Revue des erreurs tous les deux jours. Refaire à la main tous les types de calculs."],
        ["3", "Consolider", "Un examen blanc en début et en fin de semaine. Les standards de ta fédération : chiffres clés, procédures, ratios."],
        ["4", "Se mettre en condition", "Examens blancs chronométrés dans les vraies conditions. Revue des erreurs. Repos les deux derniers jours : rien de nouveau."],
      ] },
      { type: "p", text: "En stage intensif (IDC, Divemaster en quelques semaines), le temps est plus court : fais des séances courtes tous les jours dès le début, plutôt que d'attendre la fin de la partie pratique." },

      { type: "h2", text: "Les pièges des QCM" },
      { type: "ul", items: [
        "**Les négations** : « laquelle de ces propositions est **fausse** ? », « tout **sauf** », « n'est **pas** ». Repère-les avant de lire les réponses.",
        "**Les absolus** : « toujours », « jamais », « uniquement » rendent souvent une proposition fausse… mais pas systématiquement. En plongée, « ne jamais bloquer sa respiration » est vrai.",
        "**Les réponses presque justes** : le bon chiffre avec la mauvaise unité, la pression relative au lieu de l'absolue, un arrondi dans le mauvais sens. Ce sont les « distracteurs » préférés des rédacteurs.",
        "**La meilleure réponse** : quand plusieurs propositions sont vraies, on te demande la plus complète, la plus sûre ou la première chose à faire. Lis la question deux fois.",
        "**Ta première intuition** est souvent la bonne : ne change une réponse que si tu as une vraie raison, comme une erreur de lecture.",
        "**Ne laisse rien vide** si une mauvaise réponse ne retire pas de points : renseigne-toi sur la notation avant l'examen.",
      ] },
      { type: "h2", text: "Pour une épreuve écrite rédigée" },
      { type: "p", text: "Dans les fédérations où la théorie est un écrit (comme au Niveau 4 ou au MF1 FFESSM), le raisonnement compte autant que le résultat. Une copie bien construite rapporte des points même avec une erreur de calcul." },
      { type: "ul", items: [
        "**Pose les données** de l'énoncé, avec les unités.",
        "**Écris la formule** et la loi utilisée.",
        "**Détaille les étapes**, une ligne par calcul.",
        "**Conclus par une phrase** qui répond à la question posée, avec l'unité.",
        "**Pour une question de cours**, structure ta réponse : définition, mécanisme, conséquences, prévention, conduite à tenir. Un schéma simple vaut souvent un long paragraphe.",
        "**Gère ton temps** : regarde le barème, et commence par les exercices que tu maîtrises.",
      ] },
      { type: "h2", text: "Pour un examen de standards à livre ouvert" },
      { type: "ul", items: [
        "Connais **la structure de ton manuel** : où sont les standards généraux, où sont ceux de chaque cours, où sont les tableaux de ratios et de profondeurs.",
        "**Apprends par cœur les chiffres qui reviennent** : chercher chaque réponse prend trop de temps.",
        "Lis la question en entier : beaucoup portent sur une **exception** ou une condition particulière (âge, niveau, environnement).",
      ] },

      { type: "h2", text: "La veille et le jour J" },
      { type: "ul", items: [
        "**Dors.** Une nuit blanche fait perdre plus de points qu'elle n'en rapporte : la mémoire se consolide pendant le sommeil.",
        "**Pas de nouvelle notion** la veille. Relis seulement ton journal d'erreurs et tes formules.",
        "**Vérifie ce qui est autorisé et apporte-le** : calculatrice (souvent non programmable), tables de plongée, manuel pour les standards, pièce d'identité, stylos.",
        "**Mange avant**, et garde de l'eau. Un examen de plusieurs heures se joue aussi sur l'énergie.",
        "**Premier passage** sur les questions sûres, en marquant les autres. **Deuxième passage** sur les questions marquées. Garde quelques minutes pour relire.",
        "**Si le stress monte**, applique la règle de la plongée : stop, respire, réfléchis, agis. Trois expirations longues suffisent souvent.",
      ] },
      { type: "tip", title: "Le bon indicateur", text: "Si tes trois derniers examens blancs sont au-dessus du seuil de réussite avec une marge (5 à 10 points), tu es prêt. Si tu es juste au seuil, une semaine de plus vaut mieux qu'un échec, qui coûte souvent des frais de repassage et du temps." },
      { type: "h2", text: "Et si ça ne passe pas ?" },
      { type: "p", text: "Ça arrive à de bons plongeurs. La plupart des organismes permettent de repasser l'épreuve théorique ratée sans tout recommencer. Demande ta copie ou tes résultats par domaine, et reprends exactement ces domaines-là : c'est la façon la plus rapide de réussir la deuxième fois." },
      { type: "cta", title: "Sais-tu si tu es prêt ?", text: "La jauge de préparation d'Okay Turtle se calcule sur tes trois derniers examens blancs. Commence gratuitement." },
    ],
  },
};
