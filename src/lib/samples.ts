// Dix questions d'exemple, visibles sans compte sur /sample-questions.
// Copies figées de dix questions de la banque (variante métrique), une au moins par domaine de théorie.
// Sans « server-only », pour être testé directement (tests/unit.test.ts).

export type SampleDomain = "physics" | "physiology" | "decompression" | "equipment" | "environment" | "skills";
export type SampleText = { stem: string; choices: [string, string, string, string]; explanation: string };
/** `answer` : position de la bonne réponse dans `choices` (0 = A), la même dans les deux langues. */
export type Sample = { domain: SampleDomain; answer: 0 | 1 | 2 | 3; fr: SampleText; en: SampleText };

export const SAMPLES: Sample[] = [
  {
    "domain": "physics",
    "answer": 1,
    "fr": {
      "stem": "Dans quelle partie d'une remontée un volume de gaz donné se dilate-t-il le plus, en proportion ?",
      "choices": [
        "Dans la partie la plus profonde, juste après avoir quitté le fond",
        "Dans la partie la moins profonde, près de la surface",
        "À mi-hauteur, quelle que soit la profondeur",
        "Il se dilate dans la même proportion partout"
      ],
      "explanation": "Le volume dépend du rapport des pressions absolues. Près de la surface, une petite variation de profondeur représente une grande part de la pression totale : la pression est divisée par deux, et le volume doublé, sur la dernière atmosphère d'eau. Plus bas, la même variation pèse beaucoup moins. C'est pourquoi le contrôle compte le plus près de la surface."
    },
    "en": {
      "stem": "In which part of an ascent does a given volume of gas expand the most, in proportion?",
      "choices": [
        "In the deepest part, just after leaving the bottom",
        "In the shallowest part, close to the surface",
        "Halfway up, whatever the depth",
        "It expands by the same proportion everywhere"
      ],
      "explanation": "Volume depends on the ratio of absolute pressures. Near the surface a small change of depth is a large fraction of the total pressure: the pressure halves, and the volume doubles, over the last atmosphere of water. Lower down the same change of depth is a much smaller fraction. This is why control matters most near the surface."
    }
  },
  {
    "domain": "physics",
    "answer": 2,
    "fr": {
      "stem": "À rythme respiratoire constant, la réserve d'air d'un plongeur durerait 40 min à 10 m en eau de mer. Combien de temps la même réserve durerait-elle à 30 m ?",
      "choices": [
        "13 min",
        "10 min",
        "20 min",
        "30 min"
      ],
      "explanation": "L'air est consommé en proportion de la pression absolue : 2 bar à 10 m et 4 bar à 30 m. La pression double, la réserve dure donc deux fois moins longtemps, soit 20 min. Diviser par trois parce que la profondeur est triplée est l'erreur classique : il faut comparer les pressions absolues, pas les profondeurs."
    },
    "en": {
      "stem": "With a steady breathing rate, a diver's air supply would last 40 min at 10 m in sea water. How long would the same supply last at 30 m?",
      "choices": [
        "13 min",
        "10 min",
        "20 min",
        "30 min"
      ],
      "explanation": "Air is used in proportion to absolute pressure: 2 bar at 10 m and 4 bar at 30 m. The pressure doubles, so the supply lasts half as long, 20 min. Dividing by three because the depth is three times greater is the classic mistake: the comparison must use absolute pressures, not depths."
    }
  },
  {
    "domain": "physics",
    "answer": 0,
    "fr": {
      "stem": "Un objet pèse 200 kg et déplace 100 L d'eau de mer. L'eau de mer pèse 1,03 kg par litre. De combien l'objet est-il en flottabilité négative ?",
      "choices": [
        "97 kg",
        "100 kg",
        "103 kg",
        "200 kg"
      ],
      "explanation": "La poussée vers le haut est égale au poids de l'eau déplacée : 100 × 1,03 = 103 kg. L'objet pèse 200 kg : il est donc négatif de 200 − 103 = 97 kg. C'est la poussée qu'un parachute doit fournir pour le rendre neutre."
    },
    "en": {
      "stem": "An object weighs 200 kg and displaces 100 L of sea water. Sea water weighs 1.03 kg per litre. By how much is the object negatively buoyant?",
      "choices": [
        "97 kg",
        "100 kg",
        "103 kg",
        "200 kg"
      ],
      "explanation": "The upward force equals the weight of the water displaced: 100 × 1.03 = 103 kg. The object weighs 200 kg, so it is negative by 200 − 103 = 97 kg. That is the lift a bag must provide to make it neutral."
    }
  },
  {
    "domain": "physiology",
    "answer": 3,
    "fr": {
      "stem": "En quoi respirer de l'oxygène aide-t-il un plongeur qui a des bulles de gaz dans l'organisme après une plongée ?",
      "choices": [
        "Cela recomprime les bulles à la taille qu'elles avaient au point le plus profond de la plongée",
        "Cela fluidifie le sang, ce qui permet aux bulles de franchir les plus petits vaisseaux",
        "Cela ralentit le cœur, ce qui empêche les bulles de continuer à migrer vers le cerveau",
        "Cela accélère l'élimination de l'azote et améliore l'apport d'oxygène aux tissus qui en manquent"
      ],
      "explanation": "Avec de l'oxygène, il n'y a presque plus d'azote dans les alvéoles : l'écart de pression d'azote entre le sang et les poumons augmente et l'organisme se décharge plus vite. Les bulles bloquent aussi la circulation et privent les tissus d'oxygène ; un sang plus riche limite ces dégâts. L'oxygène en surface ne recomprime pas les bulles : seul un caisson peut le faire."
    },
    "en": {
      "stem": "How does breathing oxygen help a diver who has gas bubbles in the body after a dive?",
      "choices": [
        "It compresses the bubbles back to the size they had at the deepest point of the dive",
        "It thins the blood so that the bubbles can pass through the smallest vessels",
        "It slows the heart so that the bubbles stop travelling towards the brain",
        "It speeds up nitrogen elimination and improves the oxygen supply to starved tissues"
      ],
      "explanation": "With oxygen there is almost no nitrogen in the alveoli, so the difference in nitrogen pressure between the blood and the lungs increases and the body unloads nitrogen faster. Bubbles also block the circulation and deprive tissues of oxygen; richer blood limits that damage. Oxygen at the surface does not recompress bubbles: only a chamber can do that."
    }
  },
  {
    "domain": "physiology",
    "answer": 1,
    "fr": {
      "stem": "Un plongeur a pris un comprimé contre le mal de mer sur le bateau. Quel effet cela peut-il avoir sur la narcose à l'azote pendant la plongée ?",
      "choices": [
        "La narcose est retardée, car le comprimé stimule le système nerveux du plongeur",
        "La narcose peut être plus forte et apparaître à une profondeur plus faible que d'habitude",
        "La narcose est inchangée, car le comprimé n'agit que sur l'estomac du plongeur",
        "La narcose disparaît, car le comprimé bloque l'effet de l'azote sur le cerveau"
      ],
      "explanation": "Beaucoup de médicaments contre le mal des transports, le rhume des foins ou la diarrhée ont une action sédative, même si elle passe inaperçue en surface. Sous pression, cette action s'ajoute à celle du gaz respiré, exactement comme le font l'alcool ou les tranquillisants, et des narcoses marquées ont été rapportées à des profondeurs modérées. Mieux vaut essayer un tel médicament à terre, puis rester peu profond quand on plonge après l'avoir pris."
    },
    "en": {
      "stem": "A diver took a seasickness tablet on the boat. How can this affect nitrogen narcosis during the dive?",
      "choices": [
        "Narcosis is delayed, because the tablet stimulates the nervous system",
        "Narcosis may be stronger and appear at a shallower depth than usual",
        "Narcosis is unchanged, because the tablet only acts on the stomach",
        "Narcosis disappears, because the tablet blocks the effect of nitrogen"
      ],
      "explanation": "Many medicines against motion sickness, hay fever or diarrhoea have a sedative action, even when it goes unnoticed at the surface. Under pressure this action adds to that of the breathing gas, exactly as alcohol or tranquillisers do, and marked narcosis has been reported at moderate depths. A diver should try such a medicine on land first, then stay shallow when diving with it."
    }
  },
  {
    "domain": "decompression",
    "answer": 0,
    "fr": {
      "stem": "Un plongeur utilise un nitrox à 40 % d'oxygène et planifie avec une pression partielle d'oxygène maximale de 1,4 bar. Quelle est la profondeur maximale d'utilisation de ce mélange en eau de mer ?",
      "choices": [
        "25 m",
        "35 m",
        "30 m",
        "40 m"
      ],
      "explanation": "La pression ambiante limite est la pression partielle d'oxygène divisée par la fraction d'oxygène : 1,4 / 0,40 = 3,5 bar. En retirant 1 bar de pression atmosphérique, il reste 2,5 bar d'eau, soit 25 m. Lire directement 3,5 bar comme 35 m revient à oublier l'atmosphère, et 30 m correspond à 1,6 bar et non à 1,4 bar."
    },
    "en": {
      "stem": "A diver uses nitrox with 40% oxygen and plans with a maximum oxygen partial pressure of 1.4 bar. What is the maximum depth for this mix in sea water?",
      "choices": [
        "25 m",
        "35 m",
        "30 m",
        "40 m"
      ],
      "explanation": "The limiting ambient pressure is the oxygen partial pressure divided by the oxygen fraction: 1.4 / 0.40 = 3.5 bar. Removing the 1 bar of atmospheric pressure leaves 2.5 bar of water, that is 25 m. Reading 3.5 bar directly as 35 m forgets the atmosphere, and 30 m corresponds to 1.6 bar, not 1.4 bar."
    }
  },
  {
    "domain": "decompression",
    "answer": 2,
    "fr": {
      "stem": "Après une remontée incontrôlée, un plongeur fait surface en ayant manqué un palier de décompression obligatoire. Il se sent parfaitement bien. Comment faut-il considérer la situation ?",
      "choices": [
        "Comme un incident sans gravité : l'absence de symptôme montre que le palier était inutile",
        "Comme un problème seulement si des symptômes apparaissent avant la sortie de l'eau",
        "Comme un problème à traiter tout de suite, même en l'absence de tout symptôme",
        "Comme un incident mineur, qui se règle en raccourcissant l'intervalle de surface suivant"
      ],
      "explanation": "Un palier obligatoire manqué signifie que le plongeur est sorti avec plus d'azote que le modèle ne l'accepte, et des symptômes peuvent apparaître plus tard. Se sentir bien en surface ne prouve rien : il faut traiter l'omission immédiatement, selon la procédure d'urgence de la table ou de l'ordinateur utilisé, avec un plongeur sorti de l'eau, gardé sous surveillance et qui ne replonge pas."
    },
    "en": {
      "stem": "After an uncontrolled ascent, a diver surfaces having missed a required decompression stop. The diver feels perfectly well. How should the situation be regarded?",
      "choices": [
        "As a harmless event, since the absence of symptoms shows the stop was unnecessary",
        "As a problem only if symptoms appear before the diver has left the water",
        "As a problem to be managed at once, even though no symptom is present",
        "As a minor event that is settled by shortening the next surface interval"
      ],
      "explanation": "A missed mandatory stop means the diver has surfaced with more nitrogen than the model accepts, and symptoms may appear later. Feeling well at the surface proves nothing, so the omission has to be dealt with straight away, following the emergency procedure of the table or computer in use, with the diver out of the water, kept under observation and not diving again."
    }
  },
  {
    "domain": "equipment",
    "answer": 3,
    "fr": {
      "stem": "Un bloc nitrox compatible oxygène est gonflé à l'air dans une station de gonflage classique. Quelle en est la conséquence pour ce bloc ?",
      "choices": [
        "Il reste compatible oxygène, puisque l'air contient moins d'oxygène que le nitrox",
        "Il doit passer une nouvelle réépreuve hydrostatique avant tout autre gonflage",
        "Il doit recevoir un disque de rupture et un robinet neufs avant le prochain nitrox",
        "Il peut ne plus convenir à l'usage oxygène tant qu'il n'a pas été entretenu de nouveau"
      ],
      "explanation": "L'air d'un système de gonflage classique n'est pas soumis au niveau de propreté exigé pour l'usage oxygène et peut laisser des contaminants dans le bloc et le robinet. Le bloc reste utilisable à l'air, mais il ne doit plus recevoir d'oxygène pur avant d'avoir été nettoyé et identifié de nouveau. La même logique vaut pour un détendeur dédié au nitrox utilisé sur un bloc d'air ordinaire."
    },
    "en": {
      "stem": "An oxygen-clean nitrox cylinder is filled with air at an ordinary air fill station. What is the consequence for this cylinder?",
      "choices": [
        "It remains fit for oxygen service, because air holds less oxygen than nitrox",
        "It must pass a new hydrostatic test before it can be filled with any gas",
        "It must have its burst disc and valve replaced before the next nitrox fill",
        "It may no longer be fit for oxygen service until it has been serviced again"
      ],
      "explanation": "Air from a standard fill system is not held to the cleanliness required for oxygen service and may leave contaminants inside the cylinder and valve. The cylinder can still be used with air, but it should not receive pure oxygen again until it has been cleaned and re-labelled. The same logic applies to a regulator dedicated to enriched air that is used on an ordinary air cylinder."
    }
  },
  {
    "domain": "environment",
    "answer": 1,
    "fr": {
      "stem": "L'annuaire des marées d'un site indique chaque jour deux pleines mers et deux basses mers, mais de hauteurs nettement inégales. De quel régime de marée s'agit-il ?",
      "choices": [
        "Une marée diurne",
        "Une marée mixte",
        "Une marée semi-diurne",
        "Une marée de morte-eau"
      ],
      "explanation": "Une marée mixte comporte deux pleines mers et deux basses mers par jour, de hauteurs nettement différentes. Dans une marée semi-diurne, les deux cycles sont à peu près égaux, et une marée diurne n'a qu'un cycle par jour. La morte-eau n'est pas un régime quotidien : c'est la période du mois lunaire où le marnage est le plus faible."
    },
    "en": {
      "stem": "The tide table for a site shows two high waters and two low waters each day, but their heights are clearly unequal. Which tidal pattern is this?",
      "choices": [
        "A diurnal tide",
        "A mixed tide",
        "A semidiurnal tide",
        "A neap tide"
      ],
      "explanation": "A mixed tide has two highs and two lows a day whose heights differ markedly. In a semidiurnal tide the two cycles are roughly equal, and a diurnal tide has only one cycle a day. A neap tide is not a daily pattern at all: it is the period of the lunar month when the range is smallest."
    }
  },
  {
    "domain": "skills",
    "answer": 2,
    "fr": {
      "stem": "Dans son briefing, un guide de palanquée conseille une profondeur maximale, une durée maximale, une pression de demi-tour et un palier de sécurité. Quel élément doit-il fixer comme une consigne ferme plutôt que comme un conseil ?",
      "choices": [
        "Le trajet exact que chaque binôme doit suivre sous l'eau",
        "Le binôme qui se met à l'eau en premier et en dernier",
        "L'heure à laquelle chaque plongeur doit être sorti de l'eau",
        "La vitesse à laquelle chaque binôme doit palmer au fond"
      ],
      "explanation": "La profondeur, la durée, la gestion du gaz et les paliers de sécurité sont des recommandations faites à des plongeurs certifiés. L'heure à laquelle tout le monde doit être sorti de l'eau est, elle, imposée par le guide : c'est la référence qui permet de remarquer l'absence d'un binôme et de faire l'appel."
    },
    "en": {
      "stem": "In the briefing, a dive leader suggests a maximum depth, a maximum time, a turn pressure and a safety stop. Which element must the leader fix as a firm instruction rather than a suggestion?",
      "choices": [
        "The exact route each buddy team must follow under water",
        "The buddy team that enters the water first and last",
        "The time by which every diver must be out of the water",
        "The speed at which each team must swim on the bottom"
      ],
      "explanation": "Depth, time, gas management and safety stops are recommendations made to certified divers. The time by which everyone must be out of the water is specified by the leader, because it is the reference against which a missing team is noticed and the roll call is made."
    }
  }
];
