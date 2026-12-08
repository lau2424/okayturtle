// QUESTIONS DE DÉMONSTRATION.
// Rédigées pour remplir et tester le site. Elles ne proviennent d'aucun document source,
// n'ont pas été validées par le porteur du projet et ne doivent pas être mises en production.
// Convention : la première proposition de chaque liste est la bonne réponse.

export type MockText = { s: string; c: [string, string, string, string]; e: string };
export type MockVariant = { units: "any" | "metric" | "imperial"; en: MockText; fr: MockText };
export type MockQuestion = { domain: string; safety: boolean; calc: boolean; difficulty: 1 | 2 | 3; variants: MockVariant[] };

export const mockQuestions: MockQuestion[] = [
  // ---------- Physique ----------
  {
    domain: "physics", safety: true, calc: true, difficulty: 3,
    variants: [
      {
        units: "metric",
        en: { s: "What is the absolute pressure at 30 m in seawater?", c: ["4 bar", "3 bar", "5 bar", "30 bar"], e: "Seawater adds 1 bar every 10 m, so 30 m adds 3 bar. Add the 1 bar of atmospheric pressure at the surface: 4 bar absolute. Answering 3 bar forgets the atmosphere." },
        fr: { s: "Quelle est la pression absolue à 30 m en eau de mer ?", c: ["4 bar", "3 bar", "5 bar", "30 bar"], e: "L'eau de mer ajoute 1 bar tous les 10 m, donc 3 bar à 30 m. On ajoute 1 bar de pression atmosphérique en surface : 4 bar absolus. Répondre 3 bar, c'est oublier l'atmosphère." },
      },
      {
        units: "imperial",
        en: { s: "What is the absolute pressure at 99 ft in seawater?", c: ["4 ata", "3 ata", "5 ata", "99 ata"], e: "Seawater adds 1 atmosphere every 33 ft, so 99 ft adds 3 atmospheres. Add the 1 atmosphere at the surface: 4 ata. Answering 3 ata forgets the atmosphere." },
        fr: { s: "Quelle est la pression absolue à 99 ft en eau de mer ?", c: ["4 ata", "3 ata", "5 ata", "99 ata"], e: "L'eau de mer ajoute 1 atmosphère tous les 33 ft, donc 3 atmosphères à 99 ft. On ajoute 1 atmosphère en surface : 4 ata. Répondre 3 ata, c'est oublier l'atmosphère." },
      },
    ],
  },
  {
    domain: "physics", safety: true, calc: true, difficulty: 3,
    variants: [
      {
        units: "metric",
        en: { s: "A flexible container holds 6 L of air at the surface. What is its volume at 20 m in seawater?", c: ["2 L", "3 L", "1.5 L", "12 L"], e: "Absolute pressure at 20 m is 3 bar. At constant temperature, volume is divided by the pressure ratio: 6 L / 3 = 2 L. Answering 3 L uses 2 bar, the gauge pressure, instead of the absolute pressure." },
        fr: { s: "Un récipient souple contient 6 L d'air en surface. Quel est son volume à 20 m en eau de mer ?", c: ["2 L", "3 L", "1,5 L", "12 L"], e: "La pression absolue à 20 m est de 3 bar. À température constante, le volume est divisé par le rapport de pression : 6 L / 3 = 2 L. Répondre 3 L, c'est utiliser 2 bar, la pression relative, au lieu de la pression absolue." },
      },
      {
        units: "imperial",
        en: { s: "A flexible container holds 6 cu ft of air at the surface. What is its volume at 66 ft in seawater?", c: ["2 cu ft", "3 cu ft", "1.5 cu ft", "12 cu ft"], e: "Absolute pressure at 66 ft is 3 ata. At constant temperature, volume is divided by the pressure ratio: 6 / 3 = 2 cu ft. Answering 3 cu ft uses 2 atmospheres, the gauge pressure, instead of the absolute pressure." },
        fr: { s: "Un récipient souple contient 6 cu ft d'air en surface. Quel est son volume à 66 ft en eau de mer ?", c: ["2 cu ft", "3 cu ft", "1,5 cu ft", "12 cu ft"], e: "La pression absolue à 66 ft est de 3 ata. À température constante, le volume est divisé par le rapport de pression : 6 / 3 = 2 cu ft. Répondre 3 cu ft, c'est utiliser 2 atmosphères, la pression relative, au lieu de la pression absolue." },
      },
    ],
  },
  {
    domain: "physics", safety: true, calc: true, difficulty: 3,
    variants: [
      {
        units: "metric",
        en: { s: "A diver breathes 20 L per minute at the surface. With the same effort, how much gas do they use per minute at 30 m in seawater?", c: ["80 L per minute", "60 L per minute", "40 L per minute", "100 L per minute"], e: "Gas consumption rises with absolute pressure. At 30 m the pressure is 4 bar: 20 x 4 = 80 L per minute, measured at surface pressure. Answering 60 uses 3 bar and forgets the atmosphere." },
        fr: { s: "Un plongeur consomme 20 L par minute en surface. Au même effort, combien consomme-t-il par minute à 30 m en eau de mer ?", c: ["80 L par minute", "60 L par minute", "40 L par minute", "100 L par minute"], e: "La consommation augmente avec la pression absolue. À 30 m, la pression est de 4 bar : 20 x 4 = 80 L par minute, mesurés à la pression de surface. Répondre 60, c'est utiliser 3 bar et oublier l'atmosphère." },
      },
      {
        units: "imperial",
        en: { s: "A diver breathes 0.7 cu ft per minute at the surface. With the same effort, how much gas do they use per minute at 99 ft in seawater?", c: ["2.8 cu ft per minute", "2.1 cu ft per minute", "1.4 cu ft per minute", "3.5 cu ft per minute"], e: "Gas consumption rises with absolute pressure. At 99 ft the pressure is 4 ata: 0.7 x 4 = 2.8 cu ft per minute, measured at surface pressure. Answering 2.1 uses 3 atmospheres and forgets the surface atmosphere." },
        fr: { s: "Un plongeur consomme 0,7 cu ft par minute en surface. Au même effort, combien consomme-t-il par minute à 99 ft en eau de mer ?", c: ["2,8 cu ft par minute", "2,1 cu ft par minute", "1,4 cu ft par minute", "3,5 cu ft par minute"], e: "La consommation augmente avec la pression absolue. À 99 ft, la pression est de 4 ata : 0,7 x 4 = 2,8 cu ft par minute, mesurés à la pression de surface. Répondre 2,1, c'est utiliser 3 atmosphères et oublier celle de la surface." },
      },
    ],
  },
  {
    domain: "physics", safety: true, calc: true, difficulty: 3,
    variants: [
      {
        units: "metric",
        en: { s: "Breathing air (21% oxygen), what is the partial pressure of oxygen at 40 m in seawater?", c: ["1.05 bar", "0.84 bar", "0.21 bar", "1.6 bar"], e: "Absolute pressure at 40 m is 5 bar. Partial pressure is the fraction times the absolute pressure: 0.21 x 5 = 1.05 bar. Answering 0.84 bar uses 4 bar and forgets the atmosphere." },
        fr: { s: "En respirant de l'air (21 % d'oxygène), quelle est la pression partielle d'oxygène à 40 m en eau de mer ?", c: ["1,05 bar", "0,84 bar", "0,21 bar", "1,6 bar"], e: "La pression absolue à 40 m est de 5 bar. La pression partielle est la fraction multipliée par la pression absolue : 0,21 x 5 = 1,05 bar. Répondre 0,84 bar, c'est utiliser 4 bar et oublier l'atmosphère." },
      },
      {
        units: "imperial",
        en: { s: "Breathing air (21% oxygen), what is the partial pressure of oxygen at 132 ft in seawater?", c: ["1.05 ata", "0.84 ata", "0.21 ata", "1.6 ata"], e: "Absolute pressure at 132 ft is 5 ata. Partial pressure is the fraction times the absolute pressure: 0.21 x 5 = 1.05 ata. Answering 0.84 ata uses 4 atmospheres and forgets the surface atmosphere." },
        fr: { s: "En respirant de l'air (21 % d'oxygène), quelle est la pression partielle d'oxygène à 132 ft en eau de mer ?", c: ["1,05 ata", "0,84 ata", "0,21 ata", "1,6 ata"], e: "La pression absolue à 132 ft est de 5 ata. La pression partielle est la fraction multipliée par la pression absolue : 0,21 x 5 = 1,05 ata. Répondre 0,84 ata, c'est utiliser 4 atmosphères et oublier celle de la surface." },
      },
    ],
  },
  {
    domain: "physics", safety: false, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "How does sound behave underwater compared with in air?", c: ["It travels about four times faster, which makes its direction hard to judge", "It travels more slowly, which makes it sound closer", "It travels at the same speed but fades sooner", "It cannot travel through water at recreational depths"], e: "Water is much denser than air, so sound travels roughly four times faster. The brain can no longer use the tiny delay between the two ears, so divers hear a sound but struggle to tell where it comes from." },
      fr: { s: "Comment le son se comporte-t-il sous l'eau par rapport à l'air ?", c: ["Il se propage environ quatre fois plus vite, ce qui rend sa direction difficile à estimer", "Il se propage plus lentement, ce qui le fait paraître plus proche", "Il se propage à la même vitesse mais s'atténue plus tôt", "Il ne se propage pas dans l'eau aux profondeurs de la plongée loisir"], e: "L'eau est bien plus dense que l'air : le son s'y propage environ quatre fois plus vite. Le cerveau ne peut plus exploiter le petit décalage entre les deux oreilles. Le plongeur entend un son, mais peine à dire d'où il vient." },
    }],
  },
  {
    domain: "physics", safety: false, calc: false, difficulty: 2,
    variants: [{
      units: "any",
      en: { s: "When is an object neutrally buoyant in water?", c: ["When it weighs the same as the water it displaces", "When it weighs less than the water it displaces", "When it displaces no water at all", "When its volume equals the volume of water above it"], e: "An object is pushed up by a force equal to the weight of the water it displaces. If that force equals the object's weight, it neither sinks nor floats. If the object weighs less than the displaced water, it floats." },
      fr: { s: "Quand un objet est-il en flottabilité neutre dans l'eau ?", c: ["Quand il pèse autant que l'eau qu'il déplace", "Quand il pèse moins que l'eau qu'il déplace", "Quand il ne déplace pas d'eau", "Quand son volume est égal au volume d'eau situé au-dessus de lui"], e: "Un objet subit une poussée vers le haut égale au poids de l'eau qu'il déplace. Si cette poussée est égale à son poids, il ne coule ni ne remonte. S'il pèse moins que l'eau déplacée, il flotte." },
    }],
  },

  // ---------- Physiologie ----------
  {
    domain: "physiology", safety: true, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "What is the most common cause of a lung overexpansion injury in a scuba diver?", c: ["Holding the breath while ascending", "Breathing too fast at depth", "Descending too quickly", "Staying too long at depth"], e: "Air in the lungs expands as pressure falls on ascent. If the diver holds their breath, that air cannot escape and can tear lung tissue. This is why divers breathe continuously and never hold their breath." },
      fr: { s: "Quelle est la cause la plus fréquente d'une surpression pulmonaire chez un plongeur en scaphandre ?", c: ["Bloquer sa respiration pendant la remontée", "Respirer trop vite en profondeur", "Descendre trop rapidement", "Rester trop longtemps en profondeur"], e: "L'air contenu dans les poumons se dilate quand la pression diminue à la remontée. Si le plongeur bloque sa respiration, cet air ne peut pas s'échapper et peut déchirer le tissu pulmonaire. C'est pourquoi on respire en continu, sans jamais bloquer." },
    }],
  },
  {
    domain: "physiology", safety: true, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "A diver shows signs of nitrogen narcosis at depth. What is the appropriate response?", c: ["Ascend to a shallower depth until the symptoms ease", "Descend a little to let the body adapt", "Breathe faster to flush out the nitrogen", "End the dive with a direct ascent to the surface without stopping"], e: "Narcosis depends on the partial pressure of nitrogen, so it eases as soon as the diver moves shallower. Breathing faster does not help, and a rushed ascent adds a far more serious risk." },
      fr: { s: "Un plongeur présente des signes de narcose à l'azote en profondeur. Quelle est la bonne réaction ?", c: ["Remonter à une profondeur plus faible jusqu'à ce que les symptômes s'atténuent", "Descendre un peu pour laisser le corps s'adapter", "Respirer plus vite pour éliminer l'azote", "Arrêter la plongée par une remontée directe en surface, sans palier"], e: "La narcose dépend de la pression partielle d'azote : elle s'atténue dès que le plongeur remonte un peu. Respirer plus vite n'aide pas, et une remontée précipitée ajoute un risque bien plus grave." },
    }],
  },
  {
    domain: "physiology", safety: false, calc: false, difficulty: 2,
    variants: [{
      units: "any",
      en: { s: "What mainly triggers the urge to breathe?", c: ["A rising level of carbon dioxide in the blood", "A falling level of oxygen in the blood", "A rising level of nitrogen in the tissues", "A drop in body temperature"], e: "The body monitors carbon dioxide far more closely than oxygen. When carbon dioxide builds up, the urge to breathe rises. This is why hyperventilating before a breath-hold is dangerous: it delays the warning without adding oxygen." },
      fr: { s: "Qu'est-ce qui déclenche principalement l'envie de respirer ?", c: ["L'augmentation du taux de dioxyde de carbone dans le sang", "La baisse du taux d'oxygène dans le sang", "L'augmentation du taux d'azote dans les tissus", "La baisse de la température du corps"], e: "L'organisme surveille le dioxyde de carbone de bien plus près que l'oxygène. Quand il s'accumule, l'envie de respirer augmente. C'est pourquoi l'hyperventilation avant une apnée est dangereuse : elle retarde l'alerte sans apporter d'oxygène." },
    }],
  },
  {
    domain: "physiology", safety: true, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "On descent, a diver cannot equalise their ears. What should they do?", c: ["Stop, ascend slightly and try again gently", "Keep descending and equalise harder", "Hold their breath until the pain passes", "Descend faster to get past the painful depth"], e: "The middle ear must be equalised early and often. If it does not clear, going a little shallower reduces the pressure difference and lets the tube open. Forcing it, or carrying on down, can damage the eardrum or the inner ear." },
      fr: { s: "À la descente, un plongeur n'arrive pas à équilibrer ses oreilles. Que doit-il faire ?", c: ["S'arrêter, remonter légèrement et réessayer en douceur", "Continuer à descendre et forcer davantage", "Bloquer sa respiration jusqu'à ce que la douleur passe", "Descendre plus vite pour dépasser la profondeur douloureuse"], e: "L'oreille moyenne s'équilibre tôt et souvent. Si ça ne passe pas, remonter un peu réduit la différence de pression et permet à la trompe de s'ouvrir. Forcer ou continuer à descendre peut léser le tympan ou l'oreille interne." },
    }],
  },
  {
    domain: "physiology", safety: true, calc: false, difficulty: 2,
    variants: [{
      units: "any",
      en: { s: "A diver surfaces with joint pain and unusual fatigue. What is the priority first aid?", c: ["Give 100% oxygen and contact emergency medical services", "Take them back underwater to recompress", "Give a painkiller and watch them for an hour", "Have them walk around to restore circulation"], e: "Suspected decompression illness is treated with the highest possible concentration of oxygen and fast access to medical care. Recompressing in the water is dangerous and painkillers can hide worsening symptoms." },
      fr: { s: "Un plongeur fait surface avec des douleurs articulaires et une fatigue inhabituelle. Quel est le premier secours prioritaire ?", c: ["Donner de l'oxygène à 100 % et alerter les secours médicaux", "Le remettre à l'eau pour le recomprimer", "Lui donner un antidouleur et le surveiller une heure", "Le faire marcher pour relancer la circulation"], e: "Une suspicion d'accident de désaturation se traite par de l'oxygène à la plus forte concentration possible et un accès rapide aux soins. La recompression dans l'eau est dangereuse, et un antidouleur peut masquer une aggravation." },
    }],
  },
  {
    domain: "physiology", safety: true, calc: false, difficulty: 2,
    variants: [{
      units: "any",
      en: { s: "Why is a convulsion caused by oxygen toxicity so dangerous underwater?", c: ["The diver can lose their regulator and drown", "It permanently damages the lungs within seconds", "It always causes decompression sickness", "It makes the diver sink because the lungs empty"], e: "The convulsion itself is usually not harmful. Underwater, however, the diver loses consciousness and control of the airway, so the regulator can fall out and water can enter. Drowning is the real danger." },
      fr: { s: "Pourquoi une convulsion due à la toxicité de l'oxygène est-elle si dangereuse sous l'eau ?", c: ["Le plongeur peut perdre son détendeur et se noyer", "Elle lèse définitivement les poumons en quelques secondes", "Elle provoque toujours un accident de désaturation", "Elle fait couler le plongeur parce que ses poumons se vident"], e: "La convulsion elle-même est en général sans gravité. Sous l'eau, en revanche, le plongeur perd connaissance et le contrôle de ses voies aériennes : le détendeur peut tomber et l'eau entrer. Le vrai danger est la noyade." },
    }],
  },

  // ---------- Décompression ----------
  {
    domain: "decompression", safety: true, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "Which of these is generally considered to increase the risk of decompression sickness?", c: ["Dehydration", "Diving in warm water", "Breathing slowly during the dive", "A long surface interval before the dive"], e: "Dehydration reduces blood volume and slows the removal of dissolved gas. Cold, heavy exertion, fatigue and poor fitness are other commonly cited factors. A long surface interval lowers the risk rather than raising it." },
      fr: { s: "Lequel de ces éléments est généralement considéré comme augmentant le risque d'accident de désaturation ?", c: ["La déshydratation", "La plongée en eau chaude", "Une respiration lente pendant la plongée", "Un long intervalle de surface avant la plongée"], e: "La déshydratation réduit le volume sanguin et ralentit l'élimination du gaz dissous. Le froid, l'effort intense, la fatigue et une mauvaise condition physique sont d'autres facteurs souvent cités. Un long intervalle de surface diminue le risque." },
    }],
  },
  {
    domain: "decompression", safety: true, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "What is the purpose of a safety stop at the end of a no-stop dive?", c: ["To give the body extra time to release dissolved gas before surfacing", "To let the dive computer finish its calculation", "To replace a mandatory decompression stop that was missed", "To equalise the ears before reaching the surface"], e: "A safety stop is a precaution added to a dive that needs no mandatory stop. It slows the final part of the ascent, where the relative pressure change is greatest, and gives more time for gas to leave the tissues. It never replaces a required stop." },
      fr: { s: "À quoi sert un palier de sécurité à la fin d'une plongée sans palier obligatoire ?", c: ["À laisser au corps un temps supplémentaire pour éliminer le gaz dissous avant la surface", "À laisser l'ordinateur de plongée terminer son calcul", "À remplacer un palier de décompression obligatoire qui a été manqué", "À équilibrer les oreilles avant d'atteindre la surface"], e: "Le palier de sécurité est une précaution ajoutée à une plongée sans palier obligatoire. Il ralentit la dernière partie de la remontée, là où la variation relative de pression est la plus forte, et laisse plus de temps au gaz pour quitter les tissus. Il ne remplace jamais un palier obligatoire." },
    }],
  },
  {
    domain: "decompression", safety: true, calc: false, difficulty: 2,
    variants: [{
      units: "any",
      en: { s: "What does residual nitrogen mean for a second dive made a short time after the first?", c: ["The allowed no-stop time is shorter than for a first dive to the same depth", "The allowed no-stop time is longer, because the body has adapted", "It has no effect if the second dive is shallower", "It only matters if the first dive needed a decompression stop"], e: "After a dive, the tissues still hold more nitrogen than normal. A second dive starts from that higher level, so the limit is reached sooner. Tables and computers account for it by shortening the no-stop time." },
      fr: { s: "Que signifie l'azote résiduel pour une deuxième plongée faite peu de temps après la première ?", c: ["Le temps sans palier autorisé est plus court que pour une première plongée à la même profondeur", "Le temps sans palier autorisé est plus long, car le corps s'est adapté", "Il n'a aucun effet si la deuxième plongée est moins profonde", "Il ne compte que si la première plongée imposait un palier"], e: "Après une plongée, les tissus contiennent encore plus d'azote que la normale. La deuxième plongée part de ce niveau plus élevé : la limite est atteinte plus tôt. Les tables et les ordinateurs en tiennent compte en réduisant le temps sans palier." },
    }],
  },
  {
    domain: "decompression", safety: true, calc: false, difficulty: 2,
    variants: [{
      units: "any",
      en: { s: "Why should a diver wait before flying after diving?", c: ["The lower cabin pressure can cause dissolved nitrogen to form bubbles", "The dry cabin air damages lungs that have breathed compressed air", "The oxygen level in the cabin is too high after a dive", "The vibration of the aircraft disturbs the inner ear after diving"], e: "An aircraft cabin is kept at a pressure lower than sea level. Going to that lower pressure with extra nitrogen still in the tissues is like making a further ascent, and can trigger decompression sickness." },
      fr: { s: "Pourquoi un plongeur doit-il attendre avant de prendre l'avion après une plongée ?", c: ["La pression plus faible en cabine peut faire apparaître des bulles à partir de l'azote dissous", "L'air sec de la cabine abîme des poumons qui ont respiré de l'air comprimé", "Le taux d'oxygène en cabine est trop élevé après une plongée", "Les vibrations de l'avion perturbent l'oreille interne après la plongée"], e: "La cabine d'un avion est maintenue à une pression inférieure à celle du niveau de la mer. S'exposer à cette pression avec un excès d'azote dans les tissus revient à poursuivre la remontée, et peut déclencher un accident de désaturation." },
    }],
  },
  {
    domain: "decompression", safety: true, calc: false, difficulty: 2,
    variants: [{
      units: "any",
      en: { s: "In decompression models, what characterises a \"fast\" tissue compartment?", c: ["It absorbs and releases nitrogen quickly", "It absorbs nitrogen quickly but releases it slowly", "It is found only in fit divers", "It controls the limits of long, shallow dives"], e: "Models describe the body as compartments with different half-times. Fast compartments load and unload quickly and tend to control short, deep dives. Slow compartments matter more for long or repeated dives." },
      fr: { s: "Dans les modèles de décompression, qu'est-ce qui caractérise un compartiment tissulaire « rapide » ?", c: ["Il absorbe et élimine l'azote rapidement", "Il absorbe l'azote rapidement mais l'élimine lentement", "On ne le trouve que chez les plongeurs en bonne condition physique", "Il fixe les limites des plongées longues et peu profondes"], e: "Les modèles décrivent le corps comme des compartiments de périodes différentes. Les compartiments rapides se chargent et se déchargent vite et dirigent plutôt les plongées courtes et profondes. Les compartiments lents comptent davantage pour les plongées longues ou répétées." },
    }],
  },
  {
    domain: "decompression", safety: true, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "Why does a slow ascent rate matter?", c: ["It gives dissolved gas time to leave the body through the lungs without forming bubbles", "It keeps the diver warm during the ascent", "It reduces the amount of gas used during the ascent", "It stops the mask from squeezing the face"], e: "As pressure falls, dissolved nitrogen moves from the tissues to the blood and out through the lungs. A slow ascent keeps that process gradual. A fast ascent lowers the pressure faster than the gas can leave, which favours bubbles." },
      fr: { s: "Pourquoi une vitesse de remontée lente est-elle importante ?", c: ["Elle laisse au gaz dissous le temps de quitter le corps par les poumons sans former de bulles", "Elle garde le plongeur au chaud pendant la remontée", "Elle réduit la quantité de gaz consommée pendant la remontée", "Elle évite le placage du masque sur le visage"], e: "Quand la pression diminue, l'azote dissous passe des tissus au sang puis s'élimine par les poumons. Une remontée lente garde ce processus progressif. Une remontée rapide fait baisser la pression plus vite que le gaz ne peut partir, ce qui favorise les bulles." },
    }],
  },

  // ---------- Matériel ----------
  {
    domain: "equipment", safety: false, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "What does the first stage of a regulator do?", c: ["It reduces cylinder pressure to an intermediate pressure", "It reduces cylinder pressure directly to ambient pressure", "It measures the pressure left in the cylinder", "It filters moisture out of the breathing gas"], e: "The first stage lowers the high cylinder pressure to an intermediate pressure. The second stage then lowers it to ambient pressure when the diver inhales." },
      fr: { s: "À quoi sert le premier étage d'un détendeur ?", c: ["Il abaisse la pression du bloc à une moyenne pression", "Il abaisse la pression du bloc directement à la pression ambiante", "Il mesure la pression restante dans le bloc", "Il retire l'humidité du gaz respiré"], e: "Le premier étage abaisse la haute pression du bloc à une moyenne pression. Le deuxième étage l'abaisse ensuite à la pression ambiante quand le plongeur inspire." },
    }],
  },
  {
    domain: "equipment", safety: false, calc: false, difficulty: 2,
    variants: [{
      units: "any",
      en: { s: "What is the practical advantage of a balanced regulator?", c: ["Breathing effort stays nearly the same as cylinder pressure drops", "It needs no servicing", "It delivers more oxygen at depth", "It cannot free-flow"], e: "In a balanced design, the forces acting on the valve are largely independent of cylinder pressure. The diver feels similar breathing effort with a full cylinder and a nearly empty one." },
      fr: { s: "Quel est l'avantage pratique d'un détendeur compensé ?", c: ["L'effort respiratoire reste presque le même quand la pression du bloc baisse", "Il ne demande aucun entretien", "Il fournit plus d'oxygène en profondeur", "Il ne peut pas se mettre en débit continu"], e: "Dans une conception compensée, les forces qui agissent sur le clapet dépendent très peu de la pression du bloc. Le plongeur ressent un effort respiratoire comparable avec un bloc plein ou presque vide." },
    }],
  },
  {
    domain: "equipment", safety: false, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "What does a submersible pressure gauge show?", c: ["The pressure of the gas remaining in the cylinder", "The ambient pressure at the current depth", "The intermediate pressure of the regulator", "The time left before a decompression stop is required"], e: "The submersible pressure gauge is connected to the high-pressure port of the first stage and displays cylinder pressure. Depth and no-stop time come from the depth gauge or the dive computer." },
      fr: { s: "Qu'indique un manomètre immergeable ?", c: ["La pression du gaz restant dans le bloc", "La pression ambiante à la profondeur du moment", "La moyenne pression du détendeur", "Le temps restant avant un palier obligatoire"], e: "Le manomètre immergeable est branché sur la sortie haute pression du premier étage et affiche la pression du bloc. La profondeur et le temps sans palier viennent du profondimètre ou de l'ordinateur." },
    }],
  },
  {
    domain: "equipment", safety: true, calc: false, difficulty: 2,
    variants: [{
      units: "any",
      en: { s: "What is the purpose of the periodic hydrostatic test of a cylinder?", c: ["To check that the cylinder can still safely hold its pressure", "To check that the air inside is clean", "To measure how much gas the cylinder holds", "To check that the valve thread is the right standard"], e: "In a hydrostatic test, the cylinder is pressurised with water above its working pressure and its expansion is measured. It verifies the structural strength of the cylinder. Air quality depends on the compressor, not on this test." },
      fr: { s: "À quoi sert la réépreuve hydraulique périodique d'un bloc ?", c: ["À vérifier que le bloc peut encore contenir sa pression en sécurité", "À vérifier que l'air qu'il contient est propre", "À mesurer la quantité de gaz que contient le bloc", "À vérifier que le filetage de la robinetterie est à la bonne norme"], e: "Lors d'une épreuve hydraulique, le bloc est mis en pression avec de l'eau au-delà de sa pression de service, et sa dilatation est mesurée. Elle vérifie la résistance du bloc. La qualité de l'air dépend du compresseur, pas de cette épreuve." },
    }],
  },
  {
    domain: "equipment", safety: false, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "What is the role of the overpressure valve on a buoyancy compensator?", c: ["It releases excess gas so the bladder cannot burst", "It adds gas automatically when the diver sinks", "It stops water from entering the bladder", "It limits how fast the diver can ascend"], e: "Gas in the bladder expands on ascent, and the inflator can also stick open. The overpressure valve opens above a set pressure and vents the excess. It does not control ascent speed: that stays the diver's job." },
      fr: { s: "Quel est le rôle de la soupape de surpression d'un gilet stabilisateur ?", c: ["Elle évacue l'excès de gaz pour que l'enveloppe n'éclate pas", "Elle ajoute du gaz automatiquement quand le plongeur coule", "Elle empêche l'eau d'entrer dans l'enveloppe", "Elle limite la vitesse de remontée du plongeur"], e: "Le gaz de l'enveloppe se dilate à la remontée, et l'inflateur peut aussi rester bloqué ouvert. La soupape s'ouvre au-delà d'une pression fixée et évacue l'excès. Elle ne règle pas la vitesse de remontée : cela reste le travail du plongeur." },
    }],
  },
  {
    domain: "equipment", safety: false, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "What is the job of the O-ring between the cylinder valve and the regulator?", c: ["To make a gas-tight seal at the connection", "To hold the regulator mechanically in place", "To filter particles from the gas", "To reduce the pressure before the first stage"], e: "The O-ring is squeezed between the two metal faces and seals the connection. A damaged or missing O-ring causes a loud leak when the valve is opened, which is why it is checked before every dive." },
      fr: { s: "À quoi sert le joint torique entre la robinetterie du bloc et le détendeur ?", c: ["À assurer l'étanchéité du raccordement", "À maintenir mécaniquement le détendeur en place", "À filtrer les particules du gaz", "À abaisser la pression avant le premier étage"], e: "Le joint torique est écrasé entre les deux faces métalliques et rend le raccordement étanche. Un joint abîmé ou absent provoque une fuite bruyante à l'ouverture du robinet : c'est pourquoi on le contrôle avant chaque plongée." },
    }],
  },

  // ---------- Environnement ----------
  {
    domain: "environment", safety: false, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "What is a thermocline?", c: ["A layer where water temperature changes abruptly with depth", "A current that flows along the bottom", "A layer where visibility drops because of plankton", "The depth at which colours disappear"], e: "Water of different temperatures has different densities and tends to form layers. The thermocline is the boundary between a warmer upper layer and colder water below. Divers often feel it as a sudden chill." },
      fr: { s: "Qu'est-ce qu'une thermocline ?", c: ["Une couche où la température de l'eau change brusquement avec la profondeur", "Un courant qui longe le fond", "Une couche où la visibilité chute à cause du plancton", "La profondeur à laquelle les couleurs disparaissent"], e: "Des eaux de températures différentes ont des densités différentes et tendent à former des couches. La thermocline est la limite entre une couche supérieure plus chaude et une eau plus froide en dessous. Le plongeur la ressent souvent comme un froid soudain." },
    }],
  },
  {
    domain: "environment", safety: false, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "What mainly causes the tides?", c: ["The gravitational pull of the moon and, to a lesser extent, the sun", "The prevailing winds over the ocean", "Differences in water temperature between day and night", "The rotation of the earth alone"], e: "The moon's gravity pulls on the oceans and creates bulges of water that the earth rotates through. The sun adds a smaller effect. When the two line up, tides are larger; when they are at right angles, tides are smaller." },
      fr: { s: "Quelle est la cause principale des marées ?", c: ["L'attraction de la lune et, dans une moindre mesure, du soleil", "Les vents dominants sur l'océan", "Les écarts de température de l'eau entre le jour et la nuit", "La seule rotation de la terre"], e: "L'attraction de la lune agit sur les océans et crée des renflements d'eau que la terre traverse en tournant. Le soleil ajoute un effet plus faible. Quand les deux s'alignent, les marées sont plus fortes ; quand ils sont à angle droit, elles sont plus faibles." },
    }],
  },
  {
    domain: "environment", safety: true, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "A diver at the surface is caught in a rip current pulling away from the beach. What is the best way out?", c: ["Swim parallel to the shore until out of the current", "Swim straight back to the beach against the current", "Dive to the bottom and wait for it to stop", "Drop the weights and float without moving"], e: "A rip current is a narrow channel of water flowing seaward. Swimming straight against it is exhausting. Swimming across it, parallel to the shore, takes the diver out of the channel, after which the return to the beach is easy." },
      fr: { s: "Un plongeur en surface est pris dans un courant d'arrachement qui l'éloigne de la plage. Quelle est la meilleure façon d'en sortir ?", c: ["Nager parallèlement au rivage jusqu'à sortir du courant", "Nager droit vers la plage, contre le courant", "Descendre au fond et attendre qu'il s'arrête", "Larguer le lest et flotter sans bouger"], e: "Un courant d'arrachement est un couloir étroit d'eau qui part vers le large. Nager contre lui épuise. Nager en travers, parallèlement au rivage, fait sortir du couloir ; le retour vers la plage devient alors facile." },
    }],
  },
  {
    domain: "environment", safety: false, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "Which colour of light is absorbed first as depth increases?", c: ["Red", "Blue", "Green", "Yellow"], e: "Water absorbs the long wavelengths first. Red fades within the first few metres, then orange and yellow. Blue penetrates deepest, which is why deep water looks blue and a torch brings the colours back." },
      fr: { s: "Quelle couleur de la lumière est absorbée en premier quand la profondeur augmente ?", c: ["Le rouge", "Le bleu", "Le vert", "Le jaune"], e: "L'eau absorbe d'abord les grandes longueurs d'onde. Le rouge s'efface dès les premiers mètres, puis l'orange et le jaune. Le bleu pénètre le plus profondément : c'est pourquoi le fond paraît bleu et qu'une lampe fait revenir les couleurs." },
    }],
  },
  {
    domain: "environment", safety: false, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "Why should divers avoid touching coral?", c: ["Coral is made of living animals that are easily damaged", "Coral is a plant that stops growing when touched", "Touching coral changes the diver's buoyancy", "Coral releases gas that lowers visibility"], e: "A coral colony is built by tiny animals called polyps, covered by a thin living tissue. A touch or a fin kick can crush them and open the way to infection. Good buoyancy control is the best protection for the reef." },
      fr: { s: "Pourquoi les plongeurs doivent-ils éviter de toucher le corail ?", c: ["Le corail est formé d'animaux vivants, faciles à abîmer", "Le corail est une plante qui cesse de pousser quand on la touche", "Toucher le corail modifie la flottabilité du plongeur", "Le corail libère un gaz qui réduit la visibilité"], e: "Une colonie de corail est bâtie par de minuscules animaux, les polypes, recouverts d'un fin tissu vivant. Un contact ou un coup de palme peut les écraser et ouvrir la voie aux infections. Une bonne maîtrise de la flottabilité est la meilleure protection du récif." },
    }],
  },
  {
    domain: "environment", safety: false, calc: false, difficulty: 2,
    variants: [{
      units: "any",
      en: { s: "What is surge?", c: ["A back-and-forth movement of water caused by waves passing overhead", "A steady current flowing in one direction", "A sudden drop in water temperature", "A rise in water level caused by the tide"], e: "As waves pass over shallow water, the water below moves forward and back. Divers feel it as a rhythmic push and pull, strongest near the surface and close to rocks. A current, by contrast, flows steadily one way." },
      fr: { s: "Qu'est-ce que le ressac ressenti par un plongeur ?", c: ["Un mouvement de va-et-vient de l'eau causé par le passage des vagues", "Un courant régulier dans une seule direction", "Une chute soudaine de la température de l'eau", "Une montée du niveau de l'eau due à la marée"], e: "Quand les vagues passent au-dessus d'une eau peu profonde, l'eau en dessous avance et recule. Le plongeur le ressent comme une poussée rythmée, plus forte près de la surface et des rochers. Un courant, lui, s'écoule régulièrement dans un sens." },
    }],
  },

  // ---------- Techniques et organisation ----------
  {
    domain: "skills", safety: true, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "What is the main purpose of a pre-dive briefing?", c: ["To make sure every diver knows the plan, the limits and what to do if something goes wrong", "To check that every diver has paid for the dive", "To decide who is the most experienced diver in the group", "To show the dive leader's knowledge of the site"], e: "A briefing covers the site, entry and exit, depth and time limits, the route, signals, buddy teams and emergency procedures. Its goal is a shared plan, so that each diver can act correctly without having to ask underwater." },
      fr: { s: "Quel est le but principal d'un briefing avant la plongée ?", c: ["S'assurer que chaque plongeur connaît le plan, les limites et la conduite à tenir en cas de problème", "Vérifier que chaque plongeur a payé sa plongée", "Déterminer qui est le plongeur le plus expérimenté du groupe", "Montrer la connaissance du site par le guide"], e: "Un briefing présente le site, la mise à l'eau et la sortie, les limites de profondeur et de temps, le parcours, les signes, les binômes et les procédures d'urgence. Son but est un plan partagé : chacun peut agir correctement sans avoir à demander sous l'eau." },
    }],
  },
  {
    domain: "skills", safety: true, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "A diver runs out of gas at depth with their buddy within reach. What is the preferred response?", c: ["Breathe from the buddy's alternate air source and ascend together", "Make a buoyant emergency ascent by dropping the weights", "Share a single second stage, passing it back and forth", "Swim to the surface as fast as possible while exhaling"], e: "With a buddy close by, the alternate air source gives both divers a normal, controlled ascent. Independent emergency ascents are options only when no other gas supply can be reached." },
      fr: { s: "Un plongeur tombe en panne de gaz en profondeur, son binôme à portée de main. Quelle est la réponse à privilégier ?", c: ["Respirer sur le détendeur de secours du binôme et remonter ensemble", "Faire une remontée d'urgence en flottabilité positive en larguant le lest", "Partager un seul deuxième étage en se le passant", "Nager vers la surface le plus vite possible en expirant"], e: "Avec un binôme proche, le détendeur de secours permet aux deux plongeurs une remontée normale et contrôlée. Les remontées d'urgence en autonomie ne sont des options que si aucune autre source de gaz n'est accessible." },
    }],
  },
  {
    domain: "skills", safety: true, calc: false, difficulty: 2,
    variants: [{
      units: "any",
      en: { s: "After a dive, the roll call shows that one diver is missing. What should the dive leader do first?", c: ["Start the missing diver procedure straight away and alert the surface team", "Wait ten minutes in case the diver surfaces alone", "Finish helping the other divers out of their equipment", "Send all the divers back in the water to search"], e: "Time is the critical factor. The dive leader raises the alarm at once, gathers the last known position and time, organises lookouts and follows the emergency plan. Sending untrained divers back in adds risk." },
      fr: { s: "Après une plongée, l'appel montre qu'un plongeur manque. Que doit faire le guide en premier ?", c: ["Déclencher immédiatement la procédure de plongeur manquant et alerter l'équipe de surface", "Attendre dix minutes au cas où le plongeur ferait surface seul", "Finir d'aider les autres plongeurs à se déséquiper", "Renvoyer tous les plongeurs à l'eau pour chercher"], e: "Le temps est le facteur décisif. Le guide donne l'alerte tout de suite, recueille la dernière position et l'heure connues, organise la veille en surface et applique le plan d'urgence. Renvoyer à l'eau des plongeurs non formés ajoute du risque." },
    }],
  },
  {
    domain: "skills", safety: true, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "What is the purpose of the buddy check before entering the water?", c: ["To confirm that both divers' equipment works and that each knows the other's setup", "To compare the two divers' certification levels", "To decide which diver will lead the dive", "To agree on how much gas to keep in reserve"], e: "The buddy check confirms buoyancy device, weights, releases, gas supply and a final overall look. It also shows each diver where the other's alternate air source and releases are, which matters in an emergency." },
      fr: { s: "À quoi sert la vérification mutuelle du binôme avant la mise à l'eau ?", c: ["À confirmer que le matériel des deux plongeurs fonctionne et que chacun connaît la configuration de l'autre", "À comparer les niveaux de certification des deux plongeurs", "À décider quel plongeur dirigera la plongée", "À convenir de la réserve de gaz à garder"], e: "La vérification mutuelle porte sur le gilet, le lest, les attaches, l'alimentation en gaz, puis un dernier contrôle d'ensemble. Elle montre aussi à chacun où se trouvent le détendeur de secours et les attaches de l'autre, ce qui compte en cas d'urgence." },
    }],
  },
  {
    domain: "skills", safety: true, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "You reach a tired, anxious diver at the surface. What do you do first?", c: ["Make sure the diver is positively buoyant", "Remove the diver's mask so they can breathe more easily", "Tow the diver quickly towards the boat", "Ask the diver to explain what happened"], e: "Positive buoyancy removes the effort of staying afloat and most of the anxiety with it. Inflate the diver's buoyancy device or drop their weights if needed. Talking, resting and towing come afterwards." },
      fr: { s: "Tu rejoins en surface un plongeur fatigué et anxieux. Que fais-tu en premier ?", c: ["T'assurer que le plongeur est en flottabilité positive", "Lui retirer son masque pour qu'il respire plus facilement", "Le remorquer rapidement vers le bateau", "Lui demander d'expliquer ce qui s'est passé"], e: "La flottabilité positive supprime l'effort pour rester en surface, et avec lui l'essentiel de l'anxiété. On gonfle son gilet ou on largue son lest si besoin. Parler, se reposer et remorquer viennent ensuite." },
    }],
  },
  {
    domain: "skills", safety: true, calc: false, difficulty: 2,
    variants: [{
      units: "any",
      en: { s: "When planning a dive on a site with a mild current, in which direction should the dive normally begin?", c: ["Against the current, so that it helps the divers on the way back", "With the current, to save gas at the start", "Across the current, to stay at the same depth", "The direction does not matter if the current is mild"], e: "Starting against the current puts the hard work at the beginning, when divers are fresh and have the most gas. On the return, the current carries them back towards the exit point." },
      fr: { s: "Pour une plongée sur un site avec un courant faible, dans quel sens la plongée doit-elle normalement commencer ?", c: ["Contre le courant, pour qu'il aide les plongeurs au retour", "Dans le sens du courant, pour économiser du gaz au début", "En travers du courant, pour rester à la même profondeur", "Le sens n'a pas d'importance si le courant est faible"], e: "Commencer contre le courant place l'effort au début, quand les plongeurs sont frais et ont le plus de gaz. Au retour, le courant les ramène vers le point de sortie." },
    }],
  },
];
