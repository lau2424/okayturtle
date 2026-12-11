import type { ArticleText } from "./types";

// Articles 11 à 14 du guide, en français. Contenu général : les chiffres cités sont les valeurs
// couramment publiées ; le texte renvoie toujours aux documents à jour de chaque organisme.

export const frC: Record<"decompression-sickness" | "dive-tables-and-computers" | "boyles-law-exercises" | "air-consumption", ArticleText> = {
  "decompression-sickness": {
    title: "Accident de décompression : causes, symptômes et conduite à tenir",
    excerpt: "D'où viennent les bulles, comment reconnaître un accident de décompression, quels facteurs le favorisent et que faire dans les premières minutes : ce qu'un Guide de palanquée ou un moniteur doit savoir, et ce qui tombe à l'examen.",
    category: "Théorie",
    imageAlt: "Des plongeurs effectuent un palier de décompression le long d'un bout.",
    blocks: [
      { type: "p", text: "L'accident de décompression (ADD), qu'on appelle aussi accident de désaturation, est le sujet de physiologie le plus présent dans les examens de plongée pro. C'est logique : un encadrant doit savoir le prévenir, le reconnaître et réagir sans hésiter. Bonne nouvelle, tout se déduit d'un seul mécanisme." },

      { type: "h2", text: "D'où viennent les bulles" },
      { type: "p", text: "Sous pression, l'azote de l'air respiré se dissout dans le sang puis dans les tissus : c'est la **loi de Henry**. Plus la plongée est profonde et longue, plus les tissus se chargent. À la remontée, la pression baisse et l'azote doit refaire le chemin inverse, des tissus vers le sang, puis vers les poumons." },
      { type: "p", text: "Si la remontée est trop rapide par rapport à cette charge, les tissus se retrouvent en **sursaturation** excessive et l'azote quitte la solution sous forme de **bulles**, dans les tissus ou dans le sang veineux. Un peu de bulles circulantes est fréquent après une plongée normale : le filtre pulmonaire les arrête et elles ne provoquent rien. L'accident arrive quand elles sont trop nombreuses, trop grosses ou mal placées." },

      { type: "h2", text: "Les formes de l'accident" },
      { type: "p", text: "On classe traditionnellement les ADD en deux types, selon la gravité." },
      { type: "table", head: ["Type", "Ce qui est touché", "Signes typiques"], rows: [
        ["Type I (bénin)", "Peau", "Démangeaisons, plaques rouges ou marbrées"],
        ["Type I (bénin)", "Articulations et muscles", "Douleur sourde dans une épaule, un coude ou un genou (le « bend »)"],
        ["Type II (grave)", "Moelle épinière et cerveau", "Fourmillements, perte de sensibilité, faiblesse ou paralysie des jambes, troubles de la vue ou de la parole, fatigue anormale"],
        ["Type II (grave)", "Oreille interne", "Vertiges, nausées, perte d'audition"],
        ["Type II (grave)", "Poumons et circulation", "Gêne respiratoire, toux, douleur dans la poitrine, état de choc"],
      ] },
      { type: "p", text: "Les signes apparaissent **le plus souvent dans l'heure** qui suit la sortie de l'eau, et presque toujours dans les 24 heures. Un accident qui commence par une forme bénigne peut s'aggraver : aucune douleur ou sensation inhabituelle après une plongée ne doit être traitée à la légère." },

      { type: "h2", text: "ADD ou surpression pulmonaire ?" },
      { type: "p", text: "L'examen aime faire distinguer l'accident de décompression de l'embolie gazeuse due à une surpression pulmonaire. Les causes sont différentes, mais les premiers secours sont les mêmes." },
      { type: "table", head: ["", "Accident de décompression", "Embolie gazeuse artérielle"], rows: [
        ["Loi physique", "Henry (gaz dissous)", "Boyle-Mariotte (volume)"],
        ["Cause", "Trop d'azote dissous pour la vitesse de remontée", "Air bloqué dans les poumons pendant la remontée"],
        ["Délai", "De quelques minutes à plusieurs heures", "Immédiat, dans les minutes qui suivent la sortie"],
        ["Possible après", "Une plongée assez profonde et longue", "Quelques mètres seulement, même une seule inspiration"],
        ["Prévention", "Respecter le profil, la vitesse et les paliers", "Ne jamais bloquer sa respiration"],
      ] },

      { type: "h2", text: "Les facteurs favorisants" },
      { type: "ul", items: [
        "**Le profil** : profondeur et durée importantes, remontée rapide, profils en dents de scie, plongées successives rapprochées, palier écourté.",
        "**L'effort** pendant ou juste après la plongée, et le **froid** en fin de plongée, qui ralentit l'élimination.",
        "**La déshydratation** et la **fatigue**, fréquentes en stage ou en voyage.",
        "**L'âge, le surpoids** et une mauvaise condition physique.",
        "**L'altitude après la plongée** : avion ou col de montagne, la baisse de pression aggrave la sursaturation.",
        "**Un foramen ovale perméable (FOP)**, qui laisse passer des bulles du côté veineux vers le côté artériel.",
      ] },
      { type: "tip", title: "Le modèle ne te connaît pas", text: "Une table ou un ordinateur calcule un plongeur théorique. Il ne sait pas que tu as mal dormi, peu bu ou palmé contre le courant. Rester dans les limites réduit le risque, sans jamais le ramener à zéro : des accidents surviennent aussi sans aucune faute de procédure." },

      { type: "h2", text: "La conduite à tenir" },
      { type: "ol", items: [
        "**Arrêter toute activité** : le plongeur sort de l'eau, s'allonge, ne fait plus d'effort et ne replonge pas.",
        "**Alerter les secours** sans attendre, selon la procédure locale (en mer : le canal 16 de la VHF).",
        "**Donner de l'oxygène pur**, au débit le plus élevé (15 L/min au masque à haute concentration), en continu jusqu'à la prise en charge médicale.",
        "**Faire boire de l'eau**, si le plongeur est conscient et peut avaler sans difficulté.",
        "**Protéger du froid** et surveiller : conscience, respiration, évolution des signes.",
        "**Noter les paramètres** de la plongée et garder l'ordinateur avec le plongeur. Surveiller aussi son binôme, qui a fait le même profil.",
        "**Évacuer vers un caisson de recompression** : c'est le seul traitement. On ne remet jamais l'accidenté à l'eau pour « refaire ses paliers ».",
      ] },
      { type: "p", text: "Les détails varient selon les pays et les organismes : en France, par exemple, la procédure fédérale prévoit aussi de proposer de l'aspirine dans certaines conditions. Apprends la procédure de **ta** fédération, c'est elle qui sera demandée à l'examen." },
      { type: "tip", title: "Le premier symptôme, c'est le déni", text: "« C'est une courbature », « j'ai porté les blocs », « ça va passer ». La plupart des retards de traitement viennent de là. Or plus l'oxygène et la recompression commencent tôt, meilleures sont les chances de récupération complète." },

      { type: "h2", text: "La prévention" },
      { type: "ul", items: [
        "Respecter la **vitesse de remontée** de sa table ou de son ordinateur, surtout dans les derniers mètres.",
        "Faire un **palier de sécurité** de 3 à 5 minutes entre 3 et 5 mètres, même quand il n'est pas obligatoire.",
        "Garder une **marge** par rapport aux limites, et l'augmenter si l'eau est froide, l'effort important ou la forme moyenne.",
        "**Boire de l'eau** avant et après, éviter l'effort et l'apnée après la plongée.",
        "**Attendre avant de prendre l'avion** : les recommandations courantes sont d'au moins 12 heures après une plongée simple sans palier, 18 heures après des plongées répétées, et davantage après des plongées avec paliers.",
      ] },

      { type: "h2", text: "Ce qui tombe à l'examen" },
      { type: "ul", items: [
        "**La loi en cause** : Henry pour l'ADD, Boyle-Mariotte pour la surpression pulmonaire, Dalton pour la narcose et la toxicité de l'oxygène.",
        "**Le classement** d'un signe en Type I ou Type II.",
        "**L'ordre des gestes** : arrêt de l'activité, alerte, oxygène, eau, surveillance, évacuation.",
        "**Le rôle de l'oxygène** : il accélère l'élimination de l'azote et oxygène les tissus privés de sang. Il ne recomprime pas les bulles.",
        "**L'absence de symptôme ne prouve rien** : un palier manqué se traite tout de suite, même si le plongeur se sent bien.",
      ] },
      { type: "cta", title: "Teste-toi sur la physiologie", text: "Les questions sur les accidents de plongée sont corrigées une par une, avec le mécanisme expliqué à chaque réponse." },
    ],
  },

  "dive-tables-and-computers": {
    title: "Tables de plongée et ordinateurs : comprendre pour l'examen",
    excerpt: "Compartiments, courbe de sécurité, plongées successives, majoration, paliers : comment lire une table de plongée, ce que fait vraiment un ordinateur, leurs limites communes et les pièges classiques des questions d'examen.",
    category: "Théorie",
    imageAlt: "Écran d'un ordinateur de plongée affichant profondeur, temps et palier.",
    blocks: [
      { type: "p", text: "Presque tout le monde plonge aujourd'hui à l'ordinateur, et pourtant les tables restent au programme de la plupart des examens de plongée pro. La raison est simple : une table oblige à comprendre ce que l'ordinateur calcule à ta place. Et un encadrant doit pouvoir expliquer, pas seulement lire un écran." },

      { type: "h2", text: "Ce que calcule un modèle de décompression" },
      { type: "p", text: "Tables et ordinateurs reposent sur la même idée, posée par **John Scott Haldane** en 1908. Le corps est représenté par plusieurs **compartiments** théoriques qui se chargent et se déchargent en azote à des vitesses différentes. Chacun est défini par sa **période** : le temps qu'il lui faut pour faire la moitié du chemin vers l'équilibre. On considère qu'un compartiment est saturé au bout de six périodes." },
      { type: "p", text: "Chaque compartiment tolère une certaine sursaturation à la remontée. Le compartiment le plus proche de sa limite s'appelle le **compartiment directeur** : c'est lui qui impose la durée sans palier ou la profondeur du premier palier. Les compartiments rapides dirigent les plongées courtes et profondes, les lents dirigent les plongées longues et les plongées successives." },
      { type: "tip", title: "Un modèle, pas une mesure", text: "Ni la table ni l'ordinateur ne mesurent l'azote dans ton corps. Ils appliquent un calcul validé par des plongées d'essai, dans les conditions de ces essais. En dehors (froid, effort, profils inhabituels), la marge diminue." },

      { type: "h2", text: "Le vocabulaire d'une table" },
      { type: "ul", items: [
        "**Profondeur** : la profondeur maximale atteinte, même brièvement. Entre deux lignes, on prend la profondeur supérieure.",
        "**Durée de plongée** : dans la plupart des tables, du début de la descente au début de la remontée. Entre deux lignes, on prend la durée supérieure.",
        "**Courbe de sécurité** : pour chaque profondeur, la durée maximale qui permet de remonter sans palier obligatoire.",
        "**Palier** : arrêt à une profondeur fixe pendant la remontée, pour laisser les compartiments se décharger.",
        "**Vitesse de remontée** : elle fait partie de la table. La dépasser, c'est sortir du modèle.",
        "**Groupe de plongée successive** : une lettre qui résume l'azote restant à la sortie de l'eau.",
        "**Intervalle de surface** : le temps passé en surface entre deux plongées, pendant lequel l'azote continue à s'éliminer.",
        "**Majoration** (ou temps d'azote résiduel) : la durée fictive à ajouter à la deuxième plongée pour tenir compte de l'azote restant.",
      ] },

      { type: "h2", text: "Toutes les tables ne donnent pas les mêmes durées" },
      { type: "p", text: "Chaque table a ses hypothèses : public visé, vitesse de remontée, plongées avec ou sans paliers. Les durées sans palier diffèrent donc d'une table à l'autre. Deux exemples de valeurs couramment publiées, à l'air et au niveau de la mer :" },
      { type: "table", head: ["Profondeur", "Tables MN90 (France)", "Table de loisir de type RDP"], rows: [
        ["20 m", "40 min", "45 min"],
        ["30 m", "10 min", "20 min"],
        ["40 m", "5 min", "9 min"],
      ] },
      { type: "p", text: "Aucune n'est « la bonne » : ce sont deux systèmes cohérents, chacun avec ses règles (vitesse de remontée, palier de sécurité, nombre de plongées par jour). La règle d'or : **on ne mélange jamais deux tables**, et on vérifie toujours les valeurs sur le document officiel de sa formation." },

      { type: "h2", text: "Les plongées successives" },
      { type: "p", text: "En sortant de l'eau, il reste de l'azote dans les compartiments lents. La deuxième plongée ne part donc pas de zéro. La méthode est la même dans toutes les tables :" },
      { type: "ol", items: [
        "Relever le **groupe** obtenu à la fin de la première plongée.",
        "Croiser ce groupe avec l'**intervalle de surface** pour obtenir l'azote restant.",
        "Lire la **majoration** correspondant à la profondeur de la deuxième plongée.",
        "**Ajouter la majoration à la durée réelle** de la deuxième plongée, puis lire la table avec cette durée fictive.",
      ] },
      { type: "p", text: "D'où les conseils classiques : faire la plongée la plus profonde en premier, allonger les intervalles de surface, et rester prudent sur les séries de plongées profondes et courtes, pour lesquelles les essais réels sont peu nombreux." },

      { type: "h2", text: "Table ou ordinateur : les différences" },
      { type: "table", head: ["", "Table", "Ordinateur"], rows: [
        ["Profil pris en compte", "Un rectangle : toute la durée à la profondeur maximale", "Le profil réel, recalculé en continu"],
        ["Plongée multiniveaux", "Pénalisée, sauf table prévue pour", "Prise en compte, d'où des durées plus longues"],
        ["Plongées successives", "Calcul à la main, avec risque d'erreur", "Automatique, sur plusieurs jours"],
        ["Vitesse de remontée", "À contrôler soi-même", "Affichée, avec alarme"],
        ["En cas de panne", "Aucune panne possible, mais il faut une montre et un profondimètre", "Plus d'information : il faut une procédure de secours"],
      ] },

      { type: "h2", text: "Les règles d'usage de l'ordinateur" },
      { type: "ul", items: [
        "**Un ordinateur par plongeur** : il ne se prête pas et ne se partage pas, car il garde la mémoire de l'azote de son porteur.",
        "**La palanquée suit l'ordinateur le plus restrictif.**",
        "**On ne l'éteint pas et on n'en change pas** au milieu d'une série de plongées.",
        "**On connaît son réglage** : air ou nitrox, niveau de prudence, altitude.",
        "**Un palier affiché après un dépassement** en plongée de loisir est une procédure de secours, pas une invitation à planifier des paliers.",
        "**En cas de panne** en plongée : fin de plongée, remontée à vitesse normale, palier de sécurité allongé, puis pas de plongée pendant le délai prévu par le fabricant ou l'organisme.",
      ] },

      { type: "h2", text: "Altitude et avion" },
      { type: "p", text: "Les tables standard sont calculées pour une sortie au niveau de la mer. En **lac d'altitude**, la pression en surface est plus faible : il faut une table d'altitude ou un ordinateur réglé (ou qui se règle seul), et tenir compte du trajet si l'on vient de monter. Même logique pour l'**avion** après la plongée : la cabine est pressurisée à une altitude équivalente de 1 800 à 2 400 mètres, d'où les délais d'attente recommandés." },

      { type: "h2", text: "Les pièges d'examen" },
      { type: "ul", items: [
        "**Arrondir dans le mauvais sens** : en cas de doute, toujours la profondeur et la durée supérieures.",
        "**Oublier la majoration**, ou l'ajouter à la mauvaise plongée.",
        "**Confondre durée de plongée et durée totale d'immersion** : la table précise laquelle elle utilise.",
        "**Croire que le compartiment directeur est toujours le plus rapide** : cela dépend du profil.",
        "**Croire que rester sous la courbe de sécurité supprime le risque** : elle le réduit, et une remontée rapide peut suffire à provoquer un accident.",
      ] },
      { type: "cta", title: "Entraîne-toi sur la décompression", text: "Modèles, compartiments, plongées successives, altitude : les questions de décompression sont expliquées une par une." },
    ],
  },

  "boyles-law-exercises": {
    title: "Loi de Boyle-Mariotte en plongée : 6 exercices corrigés",
    excerpt: "Volume d'un ballon, surpression pulmonaire, parachute de relevage, autonomie en air, cloche de plongée : six exercices sur la loi de Boyle-Mariotte, du plus simple au plus complet, corrigés pas à pas comme à l'examen.",
    category: "Théorie",
    imageAlt: "Des bulles d'air expiré remontent au-dessus d'un plongeur.",
    blocks: [
      { type: "p", text: "La loi de Boyle-Mariotte est celle qui rapporte le plus de points à l'examen : elle sert aux questions de volume, de flottabilité, de consommation et d'accidents. Elle n'a qu'une difficulté, toujours la même : penser en **pression absolue**. Voici six exercices corrigés, dans l'ordre où ils se compliquent." },

      { type: "h2", text: "La loi en une minute" },
      { type: "p", text: "À température constante, le volume d'une quantité de gaz varie à l'inverse de la pression absolue. Si la pression double, le volume est divisé par deux." },
      { type: "calc", title: "Les deux formules à connaître", lines: ["P1 × V1 = P2 × V2", "P absolue (bar) = 1 + profondeur (m) / 10, en eau de mer", "Surface : 1 bar · 10 m : 2 bar · 20 m : 3 bar · 30 m : 4 bar"] },

      { type: "h2", text: "Exercices 1 et 2 : les volumes" },
      { type: "calc", title: "Exercice 1 : un ballon qui descend", lines: ["Un ballon contient 8 L d'air en surface. Quel est son volume à 30 m ?", "P1 = 1 bar, V1 = 8 L, P2 = 4 bar", "V2 = 8 × 1 / 4 = 2 L"] },
      { type: "calc", title: "Exercice 2 : les poumons à la remontée", lines: ["À 20 m, un plongeur a 6 L d'air dans les poumons et remonte en bloquant sa respiration.", "Quel volume cet air occuperait-il en surface ?", "P1 = 3 bar, V1 = 6 L, P2 = 1 bar", "V2 = 6 × 3 / 1 = 18 L, trois fois la capacité des poumons"] },
      { type: "p", text: "C'est le mécanisme de la **surpression pulmonaire**, et la raison de la première règle du plongeur : ne jamais bloquer sa respiration. Le danger est maximal près de la surface : entre 10 m et la surface, le volume double, alors qu'entre 30 m et 20 m il n'augmente que d'un tiers." },

      { type: "h2", text: "Exercices 3 et 4 : flottabilité et relevage" },
      { type: "calc", title: "Exercice 3 : un parachute qui remonte", lines: ["Un parachute contient 40 L d'air à 30 m. Quel volume à 10 m, si rien ne s'échappe ?", "P1 = 4 bar, V1 = 40 L, P2 = 2 bar", "V2 = 40 × 4 / 2 = 80 L"] },
      { type: "p", text: "Le volume a doublé, donc la poussée aussi : un parachute qui équilibrait une charge au fond l'emporte de plus en plus vite vers la surface. C'est pourquoi un parachute de relevage a une soupape ou une ouverture en bas, et pourquoi on purge son gilet à la remontée." },
      { type: "calc", title: "Exercice 4 : combien d'air pour relever une ancre", lines: ["Une ancre a un poids apparent de 60 kg à 20 m. On arrondit : 1 L d'air donne 1 kg de poussée.", "Combien de litres d'air, mesurés en surface, faut-il pour la rendre neutre ?", "Volume nécessaire au fond : 60 L", "P au fond = 3 bar, donc air pris sur le bloc : 60 × 3 = 180 L", "Sur un bloc de 12 L, cela représente 180 / 12 = 15 bar"] },

      { type: "h2", text: "Exercices 5 et 6 : consommation et cloche" },
      { type: "calc", title: "Exercice 5 : l'autonomie au fond", lines: ["Bloc de 15 L à 200 bar, réserve de 50 bar. Consommation en surface : 18 L/min.", "Quelle est l'autonomie à 25 m ?", "Air disponible : (200 − 50) × 15 = 2 250 L", "P à 25 m = 3,5 bar, donc consommation au fond : 18 × 3,5 = 63 L/min", "Autonomie : 2 250 / 63 = 35,7 min, soit 35 min"] },
      { type: "p", text: "On respire toujours le même volume à chaque inspiration, mais l'air est plus dense au fond : à 3,5 bar, chaque inspiration vide le bloc 3,5 fois plus vite qu'en surface. Et on arrondit une autonomie **vers le bas**." },
      { type: "calc", title: "Exercice 6 : la cloche", lines: ["Une cloche ouverte vers le bas contient 100 L d'air en surface. On la descend à 15 m.", "Quel volume d'eau est entré dans la cloche ?", "P1 = 1 bar, V1 = 100 L, P2 = 2,5 bar", "Volume d'air à 15 m : 100 × 1 / 2,5 = 40 L", "Eau entrée : 100 − 40 = 60 L"] },

      { type: "h2", text: "Les pièges classiques" },
      { type: "ul", items: [
        "**Oublier le bar atmosphérique** : à 30 m la pression est de 4 bar, pas 3. C'est l'erreur numéro un.",
        "**Raisonner sur les profondeurs** au lieu des pressions : de 10 m à 30 m, la pression double (2 à 4 bar), elle ne triple pas.",
        "**Répondre à côté** : la question demande-t-elle le volume d'air, le volume d'eau entré, ou la pression à retirer du bloc ?",
        "**Eau douce ou eau de mer** : la pression gagne 1 bar tous les 10 m en mer et tous les 10,3 m environ en eau douce ; l'énoncé précise l'hypothèse à prendre.",
        "**Arrondir du mauvais côté** : une autonomie s'arrondit vers le bas, un besoin en air vers le haut.",
      ] },
      { type: "tip", title: "Vérifie l'ordre de grandeur", text: "Avant de cocher, demande-toi si le résultat a du sens : un gaz qui descend doit occuper moins de place, un gaz qui remonte davantage. Une réponse qui va dans le mauvais sens signale une formule inversée." },
      { type: "cta", title: "À toi de calculer", text: "Les questions de calcul d'Okay Turtle détaillent le raisonnement à chaque réponse, en métrique ou en impérial." },
    ],
  },

  "air-consumption": {
    title: "Calculer sa consommation d'air en plongée et prévoir sa réserve",
    excerpt: "Consommation en surface, consommation au fond, autonomie, pression de demi-tour, réserve pour remonter à deux : la méthode pour mesurer sa consommation d'air en plongée et planifier son gaz, avec des exemples corrigés.",
    category: "Théorie",
    imageAlt: "Trois plongeurs en pleine eau pendant un palier de sécurité.",
    blocks: [
      { type: "p", text: "« Combien de temps puis-je rester à 30 mètres avec ce bloc ? » C'est une question d'examen, et c'est surtout la question qu'un guide de palanquée se pose avant chaque plongée, pour lui et pour ceux qu'il emmène. Y répondre demande un seul chiffre personnel, ta consommation, et une méthode." },

      { type: "h2", text: "Deux nombres à ne pas confondre" },
      { type: "ul", items: [
        "**La consommation en litres par minute**, ramenée à la surface : c'est le volume d'air que tu respires. Elle ne dépend pas du bloc, c'est donc elle qu'on utilise pour planifier.",
        "**La consommation en bar par minute** : c'est ce que tu lis sur le manomètre. Elle dépend de la taille du bloc : 10 bar sur un 15 L représentent plus d'air que 10 bar sur un 12 L.",
      ] },
      { type: "calc", title: "Passer de l'une à l'autre", lines: ["Volume d'air (L) = pression (bar) × volume du bloc (L)", "Consommation au fond = consommation en surface × pression absolue", "Pression absolue = 1 + profondeur / 10"] },

      { type: "h2", text: "Mesurer sa consommation" },
      { type: "ol", items: [
        "Stabilise-toi à une **profondeur constante** et note la pression du bloc.",
        "Palme tranquillement pendant **10 minutes** à cette profondeur.",
        "Note la nouvelle pression, puis fais le calcul en surface.",
      ] },
      { type: "calc", title: "Exemple de mesure", lines: ["10 minutes à 15 m avec un bloc de 12 L : le manomètre passe de 180 à 140 bar.", "Air consommé : (180 − 140) × 12 = 480 L", "Consommation au fond : 480 / 10 = 48 L/min", "P à 15 m = 2,5 bar", "Consommation en surface : 48 / 2,5 = 19,2 L/min"] },
      { type: "p", text: "Refais la mesure plusieurs fois, dans des conditions différentes : c'est une fourchette qu'il te faut, pas un record. Pour planifier, on arrondit toujours vers le haut." },

      { type: "h2", text: "Prévoir son autonomie" },
      { type: "calc", title: "Exemple d'autonomie", lines: ["Bloc de 15 L à 200 bar, réserve de 50 bar, plongée à 20 m, consommation de 20 L/min.", "Air disponible : (200 − 50) × 15 = 2 250 L", "P à 20 m = 3 bar, donc consommation au fond : 20 × 3 = 60 L/min", "Autonomie : 2 250 / 60 = 37,5 min, soit 37 min"] },
      { type: "p", text: "Cette durée comprend tout ce qui se passe au fond. Elle ne te dit pas encore si la réserve suffit pour remonter : c'est l'étape suivante." },

      { type: "h2", text: "Prévoir la réserve" },
      { type: "p", text: "Une réserve fixe de 50 bar est une habitude, pas un calcul : elle représente 600 L dans un 12 L et 750 L dans un 15 L, et elle ne tient compte ni de la profondeur ni du binôme. La bonne question est : **de combien d'air ai-je besoin pour remonter à deux sur un seul bloc, depuis le point le plus profond ?**" },
      { type: "calc", title: "Exemple : remonter à deux depuis 30 m", lines: ["Deux plongeurs stressés : 30 L/min chacun, soit 60 L/min en surface.", "1 minute au fond pour régler le problème (4 bar) : 60 × 4 × 1 = 240 L", "3 minutes de remontée à 10 m/min (2,5 bar en moyenne) : 60 × 2,5 × 3 = 450 L", "3 minutes de palier de sécurité à 5 m (1,5 bar) : 60 × 1,5 × 3 = 270 L", "Total : 960 L, soit 960 / 12 = 80 bar sur un bloc de 12 L"] },
      { type: "p", text: "À 30 mètres, il faut donc commencer la remontée bien avant 50 bar. Deux autres règles reviennent à l'examen : la **pression de demi-tour**, qui fixe le moment où la palanquée rebrousse chemin, et la **règle des tiers** (un tiers pour l'aller, un tiers pour le retour, un tiers en réserve), utilisée quand le retour direct en surface est impossible ou peu souhaitable." },

      { type: "h2", text: "Ce qui fait varier la consommation" },
      { type: "table", head: ["Situation", "Consommation en surface, ordre de grandeur"], rows: [
        ["Plongeur expérimenté, détendu, eau tempérée", "12 à 15 L/min"],
        ["Plongeur moyen, palmage tranquille", "15 à 20 L/min"],
        ["Effort, courant, froid ou stress", "25 à 40 L/min, parfois plus"],
      ] },
      { type: "ul", items: [
        "**La profondeur** multiplie tout : à 30 m, on vide son bloc quatre fois plus vite qu'en surface.",
        "**L'effort et le courant** : c'est le facteur le plus fort, et le plus sous-estimé.",
        "**Le froid et le stress**, qui accélèrent la respiration.",
        "**Le lestage et la stabilisation** : un plongeur trop lesté palme en permanence pour compenser.",
        "**L'expérience** : un débutant consomme souvent deux fois plus que son guide. C'est lui qui fixe la durée de la plongée.",
      ] },
      { type: "tip", title: "Pour un guide de palanquée", text: "Planifie sur le plus gros consommateur de la palanquée, pas sur toi. Et vérifie les manomètres tôt : un écart important à mi-parcours se voit dès les dix premières minutes." },

      { type: "h2", text: "Les pièges d'examen" },
      { type: "ul", items: [
        "**Oublier de retirer la réserve** avant de calculer l'autonomie.",
        "**Utiliser la pression relative** : à 20 m, on multiplie par 3, pas par 2.",
        "**Confondre litres et bar** : une consommation en bar par minute n'a de sens que pour un bloc donné.",
        "**Arrondir dans le mauvais sens** : une autonomie vers le bas, un besoin en air vers le haut.",
        "**Changer de bloc sans recalculer** : la même consommation fait baisser plus vite le manomètre d'un petit bloc.",
      ] },
      { type: "cta", title: "Entraîne tes calculs", text: "Autonomie, consommation, réserve : lance une séance et vois tout de suite où tu perds des points." },
    ],
  },
};
