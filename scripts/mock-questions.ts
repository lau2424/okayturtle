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
  // ---------- Complément : six questions de plus par thème, pour tester les séances courtes ----------
  {
    domain: "physics", safety: false, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "Why do objects look larger and closer through a dive mask?", c: ["Light bends as it passes from the water into the air inside the mask", "Water absorbs red light first", "Pressure flattens the lens of the eye", "The glass of the mask is curved"], e: "Light changes speed between water and air, so it bends at the mask glass. This refraction makes objects look about a third larger and a quarter closer. Colour absorption changes what you see, but not the apparent size." },
      fr: { s: "Pourquoi les objets paraissent-ils plus gros et plus proches à travers un masque ?", c: ["La lumière est déviée en passant de l'eau à l'air du masque", "L'eau absorbe d'abord le rouge", "La pression aplatit le cristallin de l'œil", "La vitre du masque est bombée"], e: "La lumière change de vitesse entre l'eau et l'air, elle est donc déviée au niveau de la vitre. Cette réfraction fait paraître les objets environ un tiers plus gros et un quart plus proches. L'absorption des couleurs change ce que l'on voit, pas la taille apparente." },
    }],
  },
  {
    domain: "physics", safety: true, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "Compared with air at the same temperature, how quickly does water draw heat from the body?", c: ["About 20 times faster", "About twice as fast", "At the same rate", "More slowly"], e: "Water conducts heat far better than air, roughly 20 times faster. This is why a diver gets cold even in water that would feel warm as air, and why thermal protection matters." },
      fr: { s: "Par rapport à l'air à la même température, à quelle vitesse l'eau retire-t-elle la chaleur du corps ?", c: ["Environ 20 fois plus vite", "Environ deux fois plus vite", "À la même vitesse", "Plus lentement"], e: "L'eau conduit la chaleur bien mieux que l'air, environ 20 fois plus vite. C'est pourquoi un plongeur se refroidit même dans une eau qui semblerait chaude si c'était de l'air, et pourquoi la protection thermique compte." },
    }],
  },
  {
    domain: "physics", safety: false, calc: false, difficulty: 2,
    variants: [{
      units: "any",
      en: { s: "A diver correctly weighted for the sea dives in fresh water with the same equipment. What changes?", c: ["They are less buoyant and need less weight", "They are more buoyant and need more weight", "Nothing changes", "Buoyancy now depends only on depth"], e: "Fresh water is less dense than seawater, so the same volume of displaced water weighs less and pushes up less. The diver sinks more easily and should remove some weight." },
      fr: { s: "Un plongeur correctement lesté en mer plonge en eau douce avec le même équipement. Qu'est-ce qui change ?", c: ["Il flotte moins et a besoin de moins de lest", "Il flotte plus et a besoin de plus de lest", "Rien ne change", "La flottabilité ne dépend plus que de la profondeur"], e: "L'eau douce est moins dense que l'eau de mer : le même volume d'eau déplacé pèse moins et pousse moins vers le haut. Le plongeur coule plus facilement et doit retirer du lest." },
    }],
  },
  {
    domain: "physics", safety: true, calc: false, difficulty: 2,
    variants: [{
      units: "any",
      en: { s: "A full cylinder is left in the hot sun. What happens to the pressure inside?", c: ["It rises, because the gas warms up in a fixed volume", "It falls, because the gas expands", "It stays exactly the same", "It drops to ambient pressure"], e: "In a rigid cylinder the volume cannot change, so warming the gas raises its pressure. The opposite also happens: a cylinder filled warm shows a lower pressure once it cools in the water." },
      fr: { s: "Une bouteille pleine est laissée en plein soleil. Que devient la pression à l'intérieur ?", c: ["Elle augmente, car le gaz se réchauffe dans un volume fixe", "Elle baisse, car le gaz se dilate", "Elle reste exactement la même", "Elle tombe à la pression ambiante"], e: "Dans une bouteille rigide, le volume ne peut pas changer : réchauffer le gaz fait monter sa pression. L'inverse est vrai aussi : une bouteille gonflée chaude affiche une pression plus basse une fois refroidie dans l'eau." },
    }],
  },
  {
    domain: "physics", safety: true, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "Why does a diver use gas faster at depth than at the surface?", c: ["Each breath contains denser gas because of the surrounding pressure", "The lungs become larger at depth", "The cylinder shrinks under pressure", "The regulator always leaks a little more"], e: "The regulator delivers gas at the surrounding pressure. The deeper the diver, the denser the gas, so each breath takes more gas out of the cylinder even though the lung volume is the same." },
      fr: { s: "Pourquoi un plongeur consomme-t-il plus vite son gaz en profondeur qu'en surface ?", c: ["Chaque inspiration contient un gaz plus dense à cause de la pression ambiante", "Les poumons deviennent plus grands en profondeur", "La bouteille rétrécit sous la pression", "Le détendeur fuit toujours un peu plus"], e: "Le détendeur délivre le gaz à la pression ambiante. Plus le plongeur est profond, plus le gaz est dense : chaque inspiration prélève davantage de gaz dans la bouteille, alors que le volume des poumons reste le même." },
    }],
  },
  {
    domain: "physics", safety: false, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "What is the approximate composition of air?", c: ["About 21% oxygen and 79% nitrogen", "About 50% oxygen and 50% nitrogen", "About 21% nitrogen and 79% oxygen", "About 79% oxygen and 21% carbon dioxide"], e: "Air is roughly 21% oxygen and 78% nitrogen, with about 1% of other gases usually counted with the nitrogen for diving calculations." },
      fr: { s: "Quelle est la composition approximative de l'air ?", c: ["Environ 21 % d'oxygène et 79 % d'azote", "Environ 50 % d'oxygène et 50 % d'azote", "Environ 21 % d'azote et 79 % d'oxygène", "Environ 79 % d'oxygène et 21 % de dioxyde de carbone"], e: "L'air contient environ 21 % d'oxygène et 78 % d'azote, plus environ 1 % d'autres gaz que l'on compte généralement avec l'azote dans les calculs de plongée." },
    }],
  },
  {
    domain: "physiology", safety: true, calc: false, difficulty: 2,
    variants: [{
      units: "any",
      en: { s: "Why is carbon monoxide in the breathing gas dangerous?", c: ["It binds to haemoglobin far more readily than oxygen and blocks oxygen transport", "It makes the gas too dense to breathe", "It forms bubbles in the blood on ascent", "It causes narcosis from the first metres"], e: "Carbon monoxide takes the place of oxygen on haemoglobin, so the blood carries less oxygen to the tissues. The effect grows with depth because the partial pressure of the contaminant rises." },
      fr: { s: "Pourquoi le monoxyde de carbone dans le gaz respiré est-il dangereux ?", c: ["Il se fixe sur l'hémoglobine bien plus facilement que l'oxygène et bloque son transport", "Il rend le gaz trop dense pour être respiré", "Il forme des bulles dans le sang à la remontée", "Il provoque une narcose dès les premiers mètres"], e: "Le monoxyde de carbone prend la place de l'oxygène sur l'hémoglobine : le sang apporte moins d'oxygène aux tissus. L'effet augmente avec la profondeur, car la pression partielle du contaminant augmente." },
    }],
  },
  {
    domain: "physiology", safety: true, calc: false, difficulty: 2,
    variants: [{
      units: "any",
      en: { s: "When does a reverse block occur?", c: ["On ascent, when expanding air cannot escape from an air space", "On descent, when the diver equalises too hard", "At the bottom, after a long time without moving", "At the surface, before the dive"], e: "A reverse block happens on ascent: the air in the middle ear or a sinus expands and cannot get out, often because of congestion. The diver should slow down or descend slightly and let it clear." },
      fr: { s: "Quand survient un barotraumatisme à la remontée (blocage inverse) ?", c: ["À la remontée, quand l'air qui se dilate ne peut pas sortir d'une cavité", "À la descente, quand le plongeur équilibre trop fort", "Au fond, après un long moment sans bouger", "En surface, avant la plongée"], e: "Le blocage inverse survient à la remontée : l'air de l'oreille moyenne ou d'un sinus se dilate et ne peut pas s'échapper, souvent à cause d'une congestion. Le plongeur doit ralentir ou redescendre un peu pour le laisser se résorber." },
    }],
  },
  {
    domain: "physiology", safety: false, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "How does a diver prevent mask squeeze during descent?", c: ["By exhaling gently through the nose into the mask", "By tightening the mask strap", "By holding their breath", "By swallowing repeatedly"], e: "The air space in the mask is compressed on descent. Breathing out a little through the nose adds air and equalises it. A tighter strap makes the squeeze worse, not better." },
      fr: { s: "Comment un plongeur évite-t-il le placage de masque à la descente ?", c: ["En soufflant doucement par le nez dans le masque", "En serrant la sangle du masque", "En retenant sa respiration", "En avalant plusieurs fois"], e: "Le volume d'air du masque est comprimé à la descente. Souffler un peu par le nez ajoute de l'air et l'équilibre. Serrer la sangle aggrave le placage au lieu de l'éviter." },
    }],
  },
  {
    domain: "physiology", safety: true, calc: false, difficulty: 2,
    variants: [{
      units: "any",
      en: { s: "A diver working hard at depth breathes fast and shallow. What is the main risk?", c: ["A build-up of carbon dioxide leading to breathlessness and panic", "A lack of nitrogen in the tissues", "An immediate oxygen convulsion", "A blocked sinus"], e: "Fast, shallow breathing does not clear carbon dioxide well. The level rises, the diver feels out of breath and anxious, and the situation can turn into panic. The response is to stop, hold on to something and breathe slowly and deeply." },
      fr: { s: "Un plongeur en plein effort en profondeur respire vite et superficiellement. Quel est le risque principal ?", c: ["Une accumulation de dioxyde de carbone menant à l'essoufflement et à la panique", "Un manque d'azote dans les tissus", "Une convulsion immédiate due à l'oxygène", "Un sinus bloqué"], e: "Une respiration rapide et superficielle élimine mal le dioxyde de carbone. Son taux monte, le plongeur se sent essoufflé et anxieux, et la situation peut tourner à la panique. Il faut s'arrêter, se tenir à quelque chose et respirer lentement et profondément." },
    }],
  },
  {
    domain: "physiology", safety: true, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "Which of these is an early sign of hypothermia in a diver?", c: ["Uncontrollable shivering and clumsy hands", "Joint pain an hour after the dive", "Twitching lips and tunnel vision", "An itchy red rash on the shoulders"], e: "Shivering that will not stop and a loss of dexterity show that the body is losing heat faster than it produces it. The dive should end before the diver stops shivering, which is a sign of a more serious stage." },
      fr: { s: "Lequel de ces signes annonce un début d'hypothermie chez un plongeur ?", c: ["Des frissons incontrôlables et des mains maladroites", "Une douleur articulaire une heure après la plongée", "Des lèvres qui tremblent et une vision en tunnel", "Une éruption rouge qui démange sur les épaules"], e: "Des frissons qui ne s'arrêtent pas et une perte de dextérité montrent que le corps perd plus de chaleur qu'il n'en produit. La plongée doit s'arrêter avant que le plongeur ne cesse de frissonner, signe d'un stade plus grave." },
    }],
  },
  {
    domain: "physiology", safety: true, calc: false, difficulty: 2,
    variants: [{
      units: "any",
      en: { s: "Why is heavy hyperventilation before a breath-hold dive dangerous?", c: ["It lowers carbon dioxide and delays the urge to breathe, so the diver can black out", "It fills the lungs with too much nitrogen", "It doubles the oxygen stored in the blood", "It causes decompression sickness"], e: "The urge to breathe comes mainly from carbon dioxide. Hyperventilating lowers it without adding much oxygen, so the diver can run out of oxygen and lose consciousness before feeling the need to surface." },
      fr: { s: "Pourquoi une forte hyperventilation avant une apnée est-elle dangereuse ?", c: ["Elle abaisse le dioxyde de carbone et retarde l'envie de respirer : l'apnéiste peut perdre connaissance", "Elle remplit les poumons de trop d'azote", "Elle double l'oxygène stocké dans le sang", "Elle provoque un accident de décompression"], e: "L'envie de respirer vient surtout du dioxyde de carbone. L'hyperventilation le fait baisser sans ajouter beaucoup d'oxygène : l'apnéiste peut manquer d'oxygène et perdre connaissance avant de ressentir le besoin de remonter." },
    }],
  },
  {
    domain: "decompression", safety: true, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "Two buddies' dive computers show different remaining no-stop times. Which one do they follow?", c: ["The more conservative one", "The more recent model", "The average of the two", "The one worn by the more experienced diver"], e: "The buddy pair stays together, so the dive is limited by the computer that allows the least time. Following the more generous one would take the other diver past their own limit." },
      fr: { s: "Les ordinateurs de deux binômes affichent des temps sans palier différents. Lequel suivent-ils ?", c: ["Le plus conservateur", "Le modèle le plus récent", "La moyenne des deux", "Celui du plongeur le plus expérimenté"], e: "Le binôme reste ensemble : la plongée est donc limitée par l'ordinateur qui laisse le moins de temps. Suivre le plus généreux ferait dépasser sa propre limite à l'autre plongeur." },
    }],
  },
  {
    domain: "decompression", safety: true, calc: false, difficulty: 2,
    variants: [{
      units: "any",
      en: { s: "A diver's only computer stops working during a dive. What should they do?", c: ["End the dive with a slow ascent and a safety stop", "Finish the planned dive using the buddy's computer", "Ascend as fast as possible", "Stay at the same depth until it restarts"], e: "Without a record of depth and time the diver can no longer track their nitrogen loading. The dive ends: slow ascent with the buddy, safety stop if gas allows, and no further dive until the situation is clear." },
      fr: { s: "Le seul ordinateur d'un plongeur tombe en panne pendant la plongée. Que doit-il faire ?", c: ["Mettre fin à la plongée par une remontée lente et un palier de sécurité", "Terminer la plongée prévue avec l'ordinateur du binôme", "Remonter le plus vite possible", "Rester à la même profondeur jusqu'à ce qu'il redémarre"], e: "Sans suivi de la profondeur et du temps, le plongeur ne peut plus connaître sa charge en azote. La plongée s'arrête : remontée lente avec le binôme, palier de sécurité si le gaz le permet, et pas d'autre plongée tant que la situation n'est pas claire." },
    }],
  },
  {
    domain: "decompression", safety: true, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "When several dives are planned in one day, which should normally be the deepest?", c: ["The first", "The last", "The second", "It makes no difference"], e: "Starting with the deepest dive and going shallower afterwards is the usual conservative practice. It avoids adding a heavy nitrogen load on top of what remains from the earlier dives." },
      fr: { s: "Quand plusieurs plongées sont prévues dans la journée, laquelle doit normalement être la plus profonde ?", c: ["La première", "La dernière", "La deuxième", "Cela n'a aucune importance"], e: "Commencer par la plongée la plus profonde et remonter ensuite est la pratique prudente habituelle. On évite ainsi d'ajouter une forte charge d'azote à celle qui reste des plongées précédentes." },
    }],
  },
  {
    domain: "decompression", safety: true, calc: false, difficulty: 2,
    variants: [{
      units: "any",
      en: { s: "When do the symptoms of decompression sickness usually appear?", c: ["Within minutes to a few hours after surfacing", "Only during the ascent", "Never less than 48 hours after the dive", "Only while the diver is still at depth"], e: "Most cases show up shortly after the dive, typically within the first hours, though some are delayed. Any unusual symptom after diving should be treated as a possible case until proven otherwise." },
      fr: { s: "Quand les symptômes d'un accident de décompression apparaissent-ils le plus souvent ?", c: ["Dans les minutes ou les quelques heures qui suivent la sortie de l'eau", "Uniquement pendant la remontée", "Jamais moins de 48 heures après la plongée", "Uniquement tant que le plongeur est au fond"], e: "La plupart des cas se déclarent peu après la plongée, en général dans les premières heures, même si certains sont plus tardifs. Tout symptôme inhabituel après une plongée doit être traité comme un cas possible jusqu'à preuve du contraire." },
    }],
  },
  {
    domain: "decompression", safety: true, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "What is a no-stop limit?", c: ["The longest time at a depth that still allows a direct ascent to the surface", "The deepest depth a diver is certified for", "The time needed between two dives", "The length of the safety stop"], e: "Within the no-stop limit the diver can ascend directly at the proper rate, without mandatory decompression stops. Beyond it, stops become compulsory." },
      fr: { s: "Qu'est-ce qu'une limite sans palier ?", c: ["Le temps maximal à une profondeur qui permet encore une remontée directe en surface", "La profondeur maximale pour laquelle un plongeur est certifié", "Le temps nécessaire entre deux plongées", "La durée du palier de sécurité"], e: "Dans la limite sans palier, le plongeur peut remonter directement à la bonne vitesse, sans palier de décompression obligatoire. Au-delà, des paliers deviennent obligatoires." },
    }],
  },
  {
    domain: "decompression", safety: true, calc: false, difficulty: 2,
    variants: [{
      units: "any",
      en: { s: "A diver exceeds the no-stop limit by mistake and the computer shows a mandatory stop. What should they do?", c: ["Carry out the stop shown before surfacing, gas permitting", "Surface at once to save gas", "Go back down to the maximum depth", "Ignore it if they feel fine"], e: "A mandatory stop is not optional: skipping it sharply raises the risk of decompression sickness. The diver ascends to the stop depth, completes it while watching their gas, then surfaces and stops diving for the day." },
      fr: { s: "Un plongeur dépasse par erreur la limite sans palier et l'ordinateur affiche un palier obligatoire. Que doit-il faire ?", c: ["Effectuer le palier indiqué avant de faire surface, si le gaz le permet", "Faire surface tout de suite pour économiser le gaz", "Redescendre à la profondeur maximale", "L'ignorer s'il se sent bien"], e: "Un palier obligatoire n'est pas facultatif : le sauter augmente nettement le risque d'accident de décompression. Le plongeur remonte à la profondeur du palier, l'effectue en surveillant son gaz, puis fait surface et arrête de plonger pour la journée." },
    }],
  },
  {
    domain: "equipment", safety: true, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "Why should a cylinder valve be opened slowly?", c: ["To avoid a sudden pressure surge in the regulator and gauge", "To save gas", "To let the cylinder cool down", "To check the buoyancy compensator"], e: "Opening the valve slowly lets the pressure build gradually in the first stage, the hoses and the pressure gauge, which protects them from a shock." },
      fr: { s: "Pourquoi faut-il ouvrir lentement le robinet d'une bouteille ?", c: ["Pour éviter un coup de pression brutal dans le détendeur et le manomètre", "Pour économiser le gaz", "Pour laisser la bouteille refroidir", "Pour vérifier le gilet stabilisateur"], e: "Ouvrir lentement laisse la pression monter progressivement dans le premier étage, les flexibles et le manomètre, ce qui les protège d'un choc." },
    }],
  },
  {
    domain: "equipment", safety: false, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "What does the second stage of a regulator do?", c: ["It delivers gas at the surrounding pressure when the diver inhales", "It reduces cylinder pressure to an intermediate pressure", "It measures the gas left in the cylinder", "It inflates the buoyancy compensator"], e: "The first stage lowers cylinder pressure to an intermediate pressure. The second stage, in the mouth, brings it down to the surrounding pressure and supplies it on demand." },
      fr: { s: "Que fait le deuxième étage d'un détendeur ?", c: ["Il délivre le gaz à la pression ambiante quand le plongeur inspire", "Il réduit la pression de la bouteille à une pression intermédiaire", "Il mesure le gaz restant dans la bouteille", "Il gonfle le gilet stabilisateur"], e: "Le premier étage abaisse la pression de la bouteille à une pression intermédiaire. Le deuxième étage, en bouche, la ramène à la pression ambiante et la fournit à la demande." },
    }],
  },
  {
    domain: "equipment", safety: true, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "What is the alternate air source for?", c: ["To supply gas to a diver who has run out", "To inflate a lifting bag", "To breathe a different gas mix", "To replace the pressure gauge"], e: "The alternate second stage lets a diver share gas with a buddy who is out of gas while both ascend. It must be easy to find and to hand over." },
      fr: { s: "À quoi sert la source d'air de secours (octopus) ?", c: ["À fournir du gaz à un plongeur qui n'en a plus", "À gonfler un parachute de relevage", "À respirer un autre mélange", "À remplacer le manomètre"], e: "Le deuxième étage de secours permet de partager son gaz avec un binôme en panne pendant que les deux remontent. Il doit être facile à trouver et à donner." },
    }],
  },
  {
    domain: "equipment", safety: false, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "Why is equipment rinsed in fresh water after a sea dive?", c: ["To remove salt and sand that corrode and wear it", "To cool it down", "To recalibrate the pressure gauge", "To remove nitrogen from the hoses"], e: "Salt crystals and sand damage valves, zips and moving parts as they dry. Rinsing soon after the dive, then drying in the shade, makes the equipment last and keeps it reliable." },
      fr: { s: "Pourquoi rince-t-on le matériel à l'eau douce après une plongée en mer ?", c: ["Pour enlever le sel et le sable qui le corrodent et l'usent", "Pour le refroidir", "Pour réétalonner le manomètre", "Pour enlever l'azote des flexibles"], e: "Les cristaux de sel et le sable abîment les soupapes, les fermetures et les pièces mobiles en séchant. Rincer rapidement après la plongée, puis sécher à l'ombre, prolonge la vie du matériel et le garde fiable." },
    }],
  },
  {
    domain: "equipment", safety: false, calc: false, difficulty: 2,
    variants: [{
      units: "any",
      en: { s: "What does a dive computer track to estimate nitrogen loading?", c: ["Depth and time throughout the dive", "The diver's heart rate only", "The water temperature only", "The pressure left in the cylinder only"], e: "The computer samples depth continuously and applies a decompression model over time. It follows the real profile rather than assuming the whole dive was spent at the maximum depth." },
      fr: { s: "Que suit un ordinateur de plongée pour estimer la charge en azote ?", c: ["La profondeur et le temps tout au long de la plongée", "Uniquement le rythme cardiaque du plongeur", "Uniquement la température de l'eau", "Uniquement la pression restante dans la bouteille"], e: "L'ordinateur mesure la profondeur en continu et applique un modèle de décompression dans le temps. Il suit le profil réel au lieu de supposer que toute la plongée s'est déroulée à la profondeur maximale." },
    }],
  },
  {
    domain: "equipment", safety: false, calc: false, difficulty: 2,
    variants: [{
      units: "any",
      en: { s: "Why should a cylinder never be emptied completely?", c: ["So that water and contaminants cannot get inside", "Because it would float away", "Because the valve would lock shut", "Because the next fill would cost more"], e: "A little pressure left inside keeps water out through the valve. Moisture in a cylinder causes corrosion and can contaminate the breathing gas." },
      fr: { s: "Pourquoi ne faut-il jamais vider complètement une bouteille ?", c: ["Pour que l'eau et les contaminants ne puissent pas y entrer", "Parce qu'elle s'envolerait", "Parce que le robinet se bloquerait", "Parce que le gonflage suivant coûterait plus cher"], e: "Un peu de pression à l'intérieur empêche l'eau d'entrer par le robinet. L'humidité dans une bouteille provoque de la corrosion et peut contaminer le gaz respiré." },
    }],
  },
  {
    domain: "environment", safety: false, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "What is the main effect of a plankton bloom on a dive?", c: ["Reduced visibility", "A stronger current", "Colder water at the surface", "Higher waves"], e: "A plankton bloom fills the water with tiny organisms that scatter light. Visibility drops, sometimes only in the upper layer, and buddy contact needs more attention." },
      fr: { s: "Quel est le principal effet d'une prolifération de plancton sur une plongée ?", c: ["Une visibilité réduite", "Un courant plus fort", "Une eau plus froide en surface", "Des vagues plus hautes"], e: "Une prolifération de plancton remplit l'eau de minuscules organismes qui diffusent la lumière. La visibilité baisse, parfois seulement dans la couche supérieure, et le contact avec le binôme demande plus d'attention." },
    }],
  },
  {
    domain: "environment", safety: true, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "What is the best preparation before diving an unfamiliar site?", c: ["Getting an orientation from someone who knows the site", "Diving deeper than usual to see more", "Going in alone first to look around", "Using less weight than usual"], e: "Local knowledge covers what a map does not show: currents, entry and exit points, hazards and the best time to dive. A local orientation is the standard precaution for a new site." },
      fr: { s: "Quelle est la meilleure préparation avant de plonger sur un site inconnu ?", c: ["Se faire présenter le site par quelqu'un qui le connaît", "Plonger plus profond que d'habitude pour en voir plus", "Y aller d'abord seul pour repérer", "Prendre moins de lest que d'habitude"], e: "La connaissance locale couvre ce qu'une carte ne montre pas : courants, points de mise à l'eau et de sortie, dangers et meilleur moment pour plonger. Une présentation locale est la précaution habituelle sur un nouveau site." },
    }],
  },
  {
    domain: "environment", safety: false, calc: false, difficulty: 2,
    variants: [{
      units: "any",
      en: { s: "What is slack water?", c: ["The short period around high or low tide when the tidal current is weakest", "The calm layer below a thermocline", "The area sheltered behind a reef", "Water with no waves at the surface"], e: "As the tide turns, the tidal current slows, stops and reverses. This short window is often the safest time to dive a site exposed to tidal currents." },
      fr: { s: "Qu'est-ce que l'étale ?", c: ["Le court moment autour de la pleine ou de la basse mer où le courant de marée est le plus faible", "La couche calme sous une thermocline", "La zone abritée derrière un récif", "Une eau sans vagues en surface"], e: "Quand la marée s'inverse, le courant ralentit, s'arrête puis repart dans l'autre sens. Ce court créneau est souvent le moment le plus sûr pour plonger sur un site exposé aux courants de marée." },
    }],
  },
  {
    domain: "environment", safety: false, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "What creates most waves at sea?", c: ["Wind blowing over the surface", "The pull of the moon", "Differences in water temperature", "Boat traffic"], e: "Waves are mostly made by wind. Their size depends on the wind's strength, how long it blows and the distance over which it blows. Tides are caused by the moon and the sun, which is a different phenomenon." },
      fr: { s: "Qu'est-ce qui crée la plupart des vagues en mer ?", c: ["Le vent qui souffle sur la surface", "L'attraction de la lune", "Les différences de température de l'eau", "Le passage des bateaux"], e: "Les vagues sont surtout dues au vent. Leur taille dépend de sa force, de sa durée et de la distance sur laquelle il souffle. Les marées, elles, sont dues à la lune et au soleil : c'est un autre phénomène." },
    }],
  },
  {
    domain: "environment", safety: true, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "How are most injuries from marine life avoided?", c: ["By not touching anything and watching where hands and knees go", "By swimming quickly past every animal", "By feeding the animals to calm them", "By diving only at night"], e: "Almost all marine life injuries are defensive: the animal was touched, cornered or stepped on. Good buoyancy, hands kept to oneself and attention to the surroundings prevent most of them." },
      fr: { s: "Comment évite-t-on la plupart des blessures dues à la faune marine ?", c: ["En ne touchant à rien et en regardant où l'on pose les mains et les genoux", "En nageant vite devant chaque animal", "En nourrissant les animaux pour les calmer", "En ne plongeant que de nuit"], e: "Presque toutes les blessures dues à la faune sont défensives : l'animal a été touché, coincé ou piétiné. Une bonne flottabilité, des mains qui ne touchent à rien et de l'attention à l'environnement en évitent la plupart." },
    }],
  },
  {
    domain: "environment", safety: true, calc: false, difficulty: 2,
    variants: [{
      units: "any",
      en: { s: "Why is an overhead environment such as a cave or the inside of a wreck more hazardous?", c: ["A direct ascent to the surface is not possible", "The water is always colder", "The pressure is higher than at the same depth outside", "Narcosis starts shallower"], e: "In open water the surface is always directly above. Under a ceiling the diver must first find the way out, which makes any gas problem, loss of visibility or disorientation far more serious. It requires specific training and equipment." },
      fr: { s: "Pourquoi un milieu sous plafond, comme une grotte ou l'intérieur d'une épave, est-il plus dangereux ?", c: ["La remontée directe vers la surface n'est pas possible", "L'eau y est toujours plus froide", "La pression y est plus forte qu'à la même profondeur dehors", "La narcose commence moins profond"], e: "En pleine eau, la surface est toujours juste au-dessus. Sous un plafond, le plongeur doit d'abord trouver la sortie : tout problème de gaz, de visibilité ou d'orientation devient bien plus grave. Cela demande une formation et un équipement spécifiques." },
    }],
  },
  {
    domain: "skills", safety: true, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "A diver loses sight of their buddy underwater. What is the usual procedure?", c: ["Look around for about a minute, then ascend safely and reunite at the surface", "Continue the dive alone as planned", "Wait on the bottom until the buddy comes back", "Descend deeper to get a wider view"], e: "A short search, including looking up and for bubbles, is followed by a normal ascent. If both divers do the same, they meet at the surface within minutes." },
      fr: { s: "Un plongeur perd son binôme de vue sous l'eau. Quelle est la procédure habituelle ?", c: ["Chercher autour de soi environ une minute, puis remonter normalement et se retrouver en surface", "Continuer seul la plongée prévue", "Attendre au fond que le binôme revienne", "Descendre plus profond pour avoir une vue plus large"], e: "Une courte recherche, en regardant aussi vers le haut et en cherchant les bulles, est suivie d'une remontée normale. Si les deux plongeurs font de même, ils se retrouvent en surface en quelques minutes." },
    }],
  },
  {
    domain: "skills", safety: true, calc: false, difficulty: 2,
    variants: [{
      units: "any",
      en: { s: "Which behaviour suggests a diver at the surface is panicking rather than simply tired?", c: ["They push off their mask and regulator, struggle high in the water and do not respond", "They float on their back and wave slowly", "They hold the line and breathe through the snorkel", "They ask for help with their fins"], e: "A tired diver can still talk, follow instructions and help themselves. A panicking diver rejects their equipment, fights to get out of the water and does not listen, which makes them dangerous to approach." },
      fr: { s: "Quel comportement indique qu'un plongeur en surface panique plutôt qu'il n'est simplement fatigué ?", c: ["Il arrache son masque et son détendeur, se débat pour sortir de l'eau et ne répond pas", "Il flotte sur le dos et fait signe lentement", "Il tient le bout et respire au tuba", "Il demande de l'aide pour ses palmes"], e: "Un plongeur fatigué peut encore parler, suivre des consignes et s'aider lui-même. Un plongeur paniqué rejette son équipement, lutte pour sortir de l'eau et n'écoute pas, ce qui le rend dangereux à approcher." },
    }],
  },
  {
    domain: "skills", safety: true, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "When leading a group underwater, where should the least experienced divers be?", c: ["Close to the leader", "At the back of the group", "On their own to one side", "Above the group"], e: "Keeping the divers most likely to need help within reach lets the leader see a problem early and act at once." },
      fr: { s: "Quand on guide une palanquée, où doivent se trouver les plongeurs les moins expérimentés ?", c: ["Près du guide", "À l'arrière du groupe", "Seuls sur le côté", "Au-dessus du groupe"], e: "Garder à portée de main les plongeurs les plus susceptibles d'avoir besoin d'aide permet au guide de voir un problème tôt et d'agir aussitôt." },
    }],
  },
  {
    domain: "skills", safety: true, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "Why is a turn-around pressure agreed before the dive?", c: ["To keep enough gas for the return, the ascent, the safety stop and a reserve", "To make every dive last the same time", "To avoid having to check the gauge during the dive", "To use up the cylinder completely"], e: "Turning the dive at an agreed pressure means the way back and the ascent are covered with a margin, including for a buddy who may need to share gas." },
      fr: { s: "Pourquoi convient-on d'une pression de demi-tour avant la plongée ?", c: ["Pour garder assez de gaz pour le retour, la remontée, le palier de sécurité et une réserve", "Pour que toutes les plongées durent le même temps", "Pour ne pas avoir à regarder le manomètre pendant la plongée", "Pour vider complètement la bouteille"], e: "Faire demi-tour à une pression convenue garantit que le retour et la remontée sont couverts avec une marge, y compris pour un binôme qui aurait besoin de partager le gaz." },
    }],
  },
  {
    domain: "skills", safety: true, calc: false, difficulty: 2,
    variants: [{
      units: "any",
      en: { s: "You bring an unresponsive diver to the surface. What do you do first?", c: ["Make both of you positively buoyant and call for help", "Remove all their equipment before anything else", "Swim them to shore without stopping", "Take them back down for a safety stop"], e: "At the surface the priority is to keep the diver's airway out of the water and get help coming. Positive buoyancy for both comes first, then checking for breathing and starting rescue breaths if trained to do so." },
      fr: { s: "Vous ramenez en surface un plongeur inconscient. Que faites-vous en premier ?", c: ["Assurer une flottabilité positive pour vous deux et appeler à l'aide", "Lui retirer tout son équipement avant tout", "Le remorquer jusqu'à la côte sans s'arrêter", "Le redescendre pour un palier de sécurité"], e: "En surface, la priorité est de garder les voies aériennes du plongeur hors de l'eau et de faire venir de l'aide. On assure d'abord la flottabilité des deux, puis on vérifie la respiration et on commence les insufflations si l'on y est formé." },
    }],
  },
  {
    domain: "skills", safety: false, calc: false, difficulty: 1,
    variants: [{
      units: "any",
      en: { s: "What is the main purpose of a debriefing after a dive?", c: ["To review what went well, what did not, and what to do differently", "To decide who was at fault", "To fill in the logbooks faster", "To plan the next day's lunch"], e: "A short debriefing turns the dive into experience: the group shares what they saw, problems are discussed while they are fresh, and the leader gives constructive feedback." },
      fr: { s: "Quel est le but principal d'un débriefing après une plongée ?", c: ["Revenir sur ce qui s'est bien passé, ce qui a moins bien marché et ce qu'il faut changer", "Décider qui est en faute", "Remplir plus vite les carnets", "Organiser le repas du lendemain"], e: "Un court débriefing transforme la plongée en expérience : le groupe partage ce qu'il a vu, les problèmes sont discutés à chaud et le guide donne un retour constructif." },
    }],
  },
];
