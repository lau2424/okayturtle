import type { ArticleText } from "./types";

// Guide articles 6 to 10, in English. The worked examples were checked by hand.

export const enB: Record<"diving-physics" | "physiology-and-decompression" | "nitrox-explained" | "exam-calculations" | "exam-day", ArticleText> = {
  "diving-physics": {
    title: "Diving physics without the headache",
    excerpt: "Absolute pressure, Archimedes, Boyle, Dalton, Henry, Charles: the laws that come up in every exam, explained simply, with their real-world uses and worked examples.",
    category: "Theory",
    imageAlt: "Exhaled air bubbles rising above a diver.",
    blocks: [
      { type: "p", text: "Physics scares many candidates. Yet a handful of laws explain almost everything that happens underwater: why you equalise your ears, why you use more gas at depth, why you do stops, why nitrox has a depth limit. The secret fits in three words: **always absolute pressure**." },

      { type: "h2", text: "Pressure, the basis of everything" },
      { type: "p", text: "At the surface, the atmosphere exerts about **1 bar** (bar and atmosphere are often used interchangeably, the difference is negligible in diving). Underwater, the weight of the water adds **about 1 bar every 10 metres of sea water**. Fresh water is less dense, so it takes a little more than 10 m to add 1 bar, but exam calculations usually keep the same approximation unless stated otherwise." },
      { type: "calc", title: "Absolute pressure in sea water", lines: ["P absolute = atmospheric P + hydrostatic P", "P absolute = 1 + depth / 10", "At 10 m: 2 bar · at 20 m: 3 bar · at 30 m: 4 bar · at 40 m: 5 bar · at 60 m: 7 bar"] },
      { type: "p", text: "A cylinder pressure gauge and a mechanical depth gauge show **gauge pressure** (without the atmospheric bar). All gas laws are calculated in **absolute pressure**. Forgetting that +1 is the number one mistake in exams." },
      { type: "p", text: "Another consequence: relative changes are largest near the surface. From 0 to 10 m, pressure doubles (×2); from 30 to 40 m, it only rises by 25% (×1.25). That's why ears complain mostly in the first metres, and why the end of the ascent is the most delicate phase." },
      { type: "tip", title: "At altitude", text: "On a mountain lake, atmospheric pressure is below 1 bar. Relative changes are therefore larger at the same depth, and you need altitude tables or computer settings." },

      { type: "h2", text: "Archimedes: buoyancy" },
      { type: "p", text: "Any object immersed in a liquid is pushed **upward by a force equal to the weight of the liquid it displaces**. So two forces are compared: the object's actual weight, and this buoyant force." },
      { type: "calc", title: "Apparent weight", lines: ["Apparent weight = actual weight − buoyancy", "Fresh water: 1 L displaced ≈ 1 kg of lift", "Sea water: 1 L displaced ≈ 1.03 kg of lift"] },
      { type: "ul", items: [
        "**Positive** apparent weight: the object sinks (negative buoyancy).",
        "**Zero** apparent weight: it stays put (neutral buoyancy), the goal of a well-trimmed diver.",
        "**Negative** apparent weight: it rises (positive buoyancy).",
      ] },
      { type: "calc", title: "Example: weighting in the sea after the pool", lines: ["A diver with equipment: 100 kg for a volume of 100 L.", "Fresh water: buoyancy = 100 kg, apparent weight = 0, neutral.", "Sea water: buoyancy = 100 × 1.03 = 103 kg, apparent weight = −3 kg.", "They need about 3 kg of extra weight to be neutral in the sea."] },
      { type: "p", text: "Uses to know: weighting, the BCD, lifting objects with a lift bag, the effect of the wetsuit (neoprene compresses at depth and loses volume, hence buoyancy), and the cylinder emptying (a 12 L cylinder holds about 3 kg of air at 200 bar: it gets lighter during the dive)." },

      { type: "h2", text: "Boyle: pressure and volume" },
      { type: "p", text: "At constant temperature, the volume of a given amount of gas varies inversely with absolute pressure: **P × V = constant**, so **P1 × V1 = P2 × V2**. Double the pressure, halve the volume, and vice versa." },
      { type: "calc", title: "Example: a balloon going down", lines: ["6 L of air at the surface (1 bar).", "At 10 m (2 bar): 6 × 1 / 2 = 3 L", "At 30 m (4 bar): 6 × 1 / 4 = 1.5 L", "Brought up from 30 m to the surface, 1.5 L becomes 6 L again: it quadruples."] },
      { type: "p", text: "It's the most used law in diving. It explains:" },
      { type: "ul", items: [
        "**Barotrauma**: ears, sinuses, mask on the way down; lungs on the way up.",
        "**The BCD and wetsuit**: air in the BCD expands as you rise, so you vent; it compresses as you descend, so you add air.",
        "**Gas consumption**: at 30 m, each breath takes four times as many air molecules as at the surface, so the cylinder empties four times faster.",
        "**Gas supply and cylinder filling**: you reason in “surface litres”, P × V.",
      ] },
      { type: "tip", title: "Why you never hold your breath", text: "Full lungs at 10 m hold a volume of air that would double if it couldn't escape on the way to the surface. The alveoli tear: that's lung over-expansion injury, possible even in a 3 to 4 m pool." },

      { type: "h2", text: "Dalton: partial pressures" },
      { type: "p", text: "In a gas mix, each gas behaves as if it were alone. The pressure it exerts, its **partial pressure**, equals the absolute pressure times its fraction in the mix. The partial pressures add up to the absolute pressure." },
      { type: "calc", title: "Formula and example", lines: ["P gas = P absolute × fraction of the gas", "Air: 21% O2 (0.21) and 79% N2 (0.79)", "Air at 40 m (5 bar): PO2 = 5 × 0.21 = 1.05 bar; PN2 = 5 × 0.79 = 3.95 bar", "At 60 m (7 bar): PO2 = 1.47 bar; PN2 = 5.53 bar"] },
      { type: "p", text: "It's partial pressures, not percentages, that act on the body. Hence:" },
      { type: "ul", items: [
        "**Nitrogen narcosis**, which increases with PN2.",
        "**Oxygen toxicity** above about 1.6 bar PO2, and hypoxia below about 0.16 bar.",
        "**Contaminated gas**: 1% carbon monoxide in a cylinder is already dangerous at the surface, and five times more “potent” at 40 m.",
        "**Every nitrox and trimix calculation**: maximum depth, best mix, equivalent depth.",
      ] },

      { type: "h2", text: "Henry: gases dissolving" },
      { type: "p", text: "At a given temperature, the amount of gas dissolved in a liquid is **proportional to the partial pressure** of that gas in contact with the liquid. But dissolving isn't instant: it takes time, and the speed depends on the tissue." },
      { type: "ul", items: [
        "**On the way down and at depth**, the PN2 you breathe increases: nitrogen dissolves into the blood, then the tissues. That's **on-gassing**.",
        "**On the way up**, PN2 drops: tissues become **supersaturated** and release their nitrogen into the blood, which carries it to the lungs. That's **off-gassing**.",
        "**If pressure drops too fast**, supersaturation becomes too great and gas forms bubbles, like a soda bottle opened in one go. That's decompression sickness.",
      ] },
      { type: "p", text: "All of decompression theory (tables, computers, ascent rates, stops) comes from this law." },

      { type: "h2", text: "Charles (or Gay-Lussac): temperature" },
      { type: "p", text: "At constant volume, a gas's pressure is **proportional to its absolute temperature**, in kelvin (K = °C + 273). That's the case for a scuba cylinder, whose volume doesn't change." },
      { type: "calc", title: "Example: a cylinder filled too fast", lines: ["P1 / T1 = P2 / T2", "Cylinder filled to 200 bar at 40 °C (313 K), then put in 20 °C water (293 K).", "P2 = 200 × 293 / 313 ≈ 187 bar", "13 bar lost without taking a single breath."] },
      { type: "p", text: "Conversely, a full cylinder left in a hot car boot sees its pressure rise: that's why cylinder valves are protected by a burst disc or relief device, depending on the valve type." },

      { type: "h2", text: "Other topics that come up" },
      { type: "ul", items: [
        "**Light**: water absorbs red first (within the first metres), then orange and yellow; blue travels furthest. Refraction makes objects look about a third larger and a quarter closer through the mask.",
        "**Sound** travels about four times faster in water than in air: you hear it well, but can't tell where it comes from.",
        "**Heat**: water conducts heat about 25 times better than air. You cool down fast, even in water that feels pleasant.",
      ] },
      { type: "cta", title: "Check it has sunk in", text: "Start a physics session: every answer is marked and explained, and you see your score for the topic." },
    ],
  },

  "physiology-and-decompression": {
    title: "Physiology and decompression: what you need to master",
    excerpt: "Barotrauma, decompression sickness, Haldane and Bühlmann models, narcosis, oxygen toxicity, breathlessness, first response: diving accidents explained by their causes.",
    category: "Theory",
    imageAlt: "Divers doing a decompression stop along a line.",
    blocks: [
      { type: "p", text: "Learning the list of symptoms by heart isn't enough. What's expected of a professional is to **link each accident to its physical cause**: that's what lets you prevent it in a briefing, recognise it on the boat and respond correctly. Accidents are traditionally grouped into three families: mechanical, decompression and biochemical." },

      { type: "h2", text: "Mechanical accidents: barotrauma" },
      { type: "p", text: "They follow from **Boyle's law**: an air-filled space in the body doesn't equalise with ambient pressure. They happen mostly where the relative change in pressure is greatest, that is **near the surface**." },
      { type: "h3", text: "Ears" },
      { type: "p", text: "On descent, pressure pushes on the eardrum. Air must be let into the middle ear through the **Eustachian tube**: Valsalva (blowing gently against a pinched nose), Frenzel (pushing with the tongue), or voluntary tubal opening. Without equalisation: pain, then a possible ruptured eardrum, with vertigo if cold water enters. A forceful Valsalva, or one done on ascent, can also injure the inner ear: a serious accident." },
      { type: "h3", text: "Sinuses, teeth, mask, gut" },
      { type: "p", text: "Blocked sinuses (a cold): pain in the forehead or cheekbones. A faulty filling: toothache. A mask not equalised through the nose: mask squeeze, red eyes. Gut gas expanding on ascent: cramps. All follow the same logic." },
      { type: "h3", text: "Lung over-expansion" },
      { type: "p", text: "The most serious mechanical accident. On ascent, air in the lungs expands; if it can't get out (breath-holding, panic, rapid ascent, spasm, a poorly ventilated lung area), the alveoli tear. Possible consequences: air entering the blood vessels (**arterial gas embolism**, with sudden neurological signs), pneumothorax, emphysema. It can happen **from just 2 to 3 metres deep**." },
      { type: "ul", items: [
        "**Prevention**: exhale throughout any emergency ascent, never hold your breath, control your ascent rate, don't dive with a lung condition.",
      ] },

      { type: "h2", text: "Decompression sickness (DCS)" },
      { type: "p", text: "It follows from **Henry's law**. During the dive, nitrogen dissolves into the tissues depending on depth and time. On ascent, it has to leave through the blood and then the lungs. If pressure drops faster than the tissues can release their nitrogen, **bubbles** form in tissues and vessels. They block circulation, compress tissue and trigger an inflammatory reaction." },
      { type: "h3", text: "Forms" },
      { type: "ul", items: [
        "**Skin**: itching, marbled skin.",
        "**Joints**: deep pain in a joint (“the bends”), often the shoulder.",
        "**Neurological**: tingling, weakness or paralysis of a limb, bladder problems, vision or speech problems. The most serious.",
        "**Inner ear**: violent vertigo, nausea, hearing loss.",
        "**General signs**: unusual, intense fatigue after the dive, never to be ignored.",
      ] },
      { type: "p", text: "Signs usually appear within an hour of surfacing, but can occur up to 24 hours later, especially with air travel or a trip to altitude." },
      { type: "h3", text: "Decompression models" },
      { type: "p", text: "In the early 20th century, **John Scott Haldane** proposed representing the body as **compartments** (theoretical tissues) that take on and release nitrogen at different speeds. Each compartment has a **half-time**: the time it takes to become half saturated. Fast compartments (5 or 10 minutes) load and unload quickly; slow ones (hours) slowly. Each compartment tolerates a certain supersaturation, its **critical ratio** or M-value. When ascending would exceed that threshold, a stop is needed." },
      { type: "ul", items: [
        "**The MN90 tables** of the French Navy, used by FFESSM, rely on 12 compartments with half-times from 5 to 120 minutes.",
        "**The Bühlmann model (ZH-L16)**, with 16 compartments, underpins many computers; **gradient factors** are often added to set the level of conservatism.",
        "**Bubble models** (RGBM, VPM) also try to limit micro-bubble growth, and often produce deeper stops.",
      ] },
      { type: "h3", text: "Risk factors" },
      { type: "p", text: "Exertion during or after the dive, cold, fatigue, dehydration, age, excess weight, rapid ascent, yo-yo profiles, repetitive dives and multi-day diving, breath-hold diving after scuba, alcohol, and a **patent foramen ovale** (an opening between the two atria of the heart, present in a significant share of the population, which can let bubbles into the arterial circulation)." },
      { type: "h3", text: "Prevention" },
      { type: "ul", items: [
        "Respect the ascent rate (generally **around 10 m/min**, depending on tables, computer or agency, slower in the last metres).",
        "Do a 3-minute **safety stop** at 3 to 5 m, even when it's not required.",
        "Do the deepest dive first, and the deepest part at the start of the dive.",
        "Keep a margin from the limits, stay hydrated, avoid exertion and breath-hold diving after the dive.",
        "**Flying**: common guidelines (notably DAN's) are to wait at least **12 hours** after a single no-stop dive, **18 hours** after multiple dives or multiple days of diving, and longer after dives with required stops.",
      ] },
      { type: "h3", text: "First response" },
      { type: "ol", items: [
        "Have the casualty rest, lying down, and protect them from the cold.",
        "Give **100% oxygen at high flow** (high-concentration mask, 15 L/min) as early as possible, and don't stop even if signs fade.",
        "Give still water to drink if the casualty is conscious and not nauseous.",
        "Call emergency services (VHF channel 16 at sea, the local emergency number on land) and arrange evacuation to a **hyperbaric chamber**.",
        "Note the dive profile and when signs appeared, and keep an eye on the other divers in the group.",
      ] },

      { type: "h2", text: "Biochemical accidents" },
      { type: "p", text: "They follow from **Dalton's law**: a gas becomes troublesome or toxic above a certain partial pressure." },
      { type: "h3", text: "Nitrogen narcosis" },
      { type: "p", text: "Nitrogen under pressure has an effect close to drunkenness: euphoria or anxiety, slow thinking, memory problems, fixation on one idea, misreading instruments. Effects become noticeable **around 30 to 40 metres on air**, with large variation between people and days (fatigue, cold, stress, CO2, alcohol). They **go away when you ascend a few metres**. The danger is the bad decision you make without noticing. In tec diving, trimix reduces it." },
      { type: "h3", text: "Oxygen toxicity" },
      { type: "ul", items: [
        "**CNS toxicity (Paul Bert effect)**: above about **1.6 bar** PO2, risk of a **seizure** without warning, often fatal underwater through drowning. Possible early signs: vision problems, facial twitching, nausea, irritability, but they don't always occur.",
        "**Pulmonary toxicity (Lorrain Smith effect)**: long exposure to a PO2 above about 0.5 bar, mainly in tec diving or chamber treatment. Lung irritation, cough, breathing discomfort.",
        "Exposure is tracked with the “CNS clock” (percentage of the CNS limit) and **OTUs** for pulmonary toxicity.",
      ] },
      { type: "h3", text: "Breathlessness (hypercapnia)" },
      { type: "p", text: "CO2 produced by the body builds up when breathing becomes ineffective: exertion, cold, stress, a tight wetsuit, a poorly breathing regulator, and above all **denser gas at depth**. The diver breathes fast and shallow, which makes things worse: a vicious circle that can lead to panic. Response: stop, hold on to something, **exhale slowly and fully**, and ascend a few metres if needed. A dive leader should spot it from the bubble rate." },
      { type: "h3", text: "Carbon monoxide" },
      { type: "p", text: "A badly placed compressor (air intake near an exhaust) or a faulty one can contaminate cylinder air. CO binds to haemoglobin in place of oxygen. Signs: headache, nausea, feeling unwell, and the classic cherry-red colour, which isn't always present. Hence the importance of maintenance and air testing." },

      { type: "h2", text: "Other risks" },
      { type: "ul", items: [
        "**Hypothermia**: water cools you about 25 times faster than air. Shivering, clumsiness, confusion. Cold also promotes breathlessness and DCS.",
        "**Drowning** and blackout, particularly after losing consciousness underwater.",
        "**Marine life and environment**: stings, cuts, currents, and surface hazards (boats).",
      ] },
      { type: "tip", title: "Three questions for every accident", text: "Which law explains it? When does it happen (descent, bottom, ascent, after the dive)? What do you actually do to prevent it and respond? If you can answer all three, you're ready for the exam." },
      { type: "cta", title: "Practise physiology", text: "Physiology and decompression questions, with the mechanism explained every time." },
    ],
  },

  "nitrox-explained": {
    title: "Nitrox explained: PO2, maximum depth, equivalent air depth",
    excerpt: "Benefits, limits, maximum PO2, MOD, best mix, equivalent air depth, oxygen exposure, analysis and equipment: all of nitrox for your exam, with step-by-step examples.",
    category: "Theory",
    imageAlt: "A cylinder marked “Enriched Air Nitrox” on a dive boat.",
    blocks: [
      { type: "p", text: "Nitrox is a mix of oxygen and nitrogen richer in oxygen than air. In recreational diving, mixes between **22 and 40% oxygen** are most common, written EAN (Enriched Air Nitrox) followed by the percentage: EAN32 contains 32% O2 and 68% N2. The most common mixes are EAN32 and EAN36." },

      { type: "h2", text: "Why nitrox?" },
      { type: "ul", items: [
        "**Less nitrogen** breathed, so less nitrogen absorbed: **longer no-stop times**, or a bigger safety margin if you keep air limits.",
        "**Shorter surface intervals** between dives, useful for repetitive diving.",
        "Many divers feel less tired after the dive, though this is debated.",
      ] },
      { type: "p", text: "What nitrox **doesn't** do: it doesn't let you go deeper (quite the opposite), and it doesn't reliably reduce narcosis, since oxygen is also considered narcotic." },

      { type: "h2", text: "The basic formula" },
      { type: "calc", title: "Dalton's law applied to oxygen", lines: ["PO2 = P absolute × FO2", "FO2: fraction of oxygen (0.32 for EAN32)", "The three derived formulas:", "Max P absolute = max PO2 / FO2", "Ideal FO2 = max PO2 / P absolute", "PO2 = P absolute × FO2"] },
      { type: "p", text: "A trick to never get it wrong: the **Dalton triangle**. PO2 on top, P absolute and FO2 at the bottom. Cover what you're looking for: if the other two sit side by side, multiply; if one is above the other, divide." },
      { type: "p", text: "International agencies generally use a maximum PO2 of **1.4 bar** for the dive, and **1.6 bar** as an absolute limit, kept for contingencies or stops. FFESSM and French law use 1.6 bar as the limit. **Always check the value your agency uses**: that's what makes the right answer in the exam." },

      { type: "h2", text: "Maximum operating depth (MOD)" },
      { type: "calc", title: "EAN32 with a maximum PO2 of 1.4 bar", lines: ["Max P absolute = 1.4 / 0.32 = 4.375 bar", "Depth = (4.375 − 1) × 10 = 33.75 m", "Always round down: 33 m"] },
      { type: "calc", title: "EAN32 with a maximum PO2 of 1.6 bar", lines: ["Max P absolute = 1.6 / 0.32 = 5 bar, i.e. 40 m"] },
      { type: "calc", title: "EAN36 with a maximum PO2 of 1.4 bar", lines: ["Max P absolute = 1.4 / 0.36 ≈ 3.89 bar", "Depth = 28.9 m, rounded down to 28 m"] },
      { type: "table", head: ["Mix", "MOD at 1.4 bar", "MOD at 1.6 bar"], rows: [
        ["Air (21%)", "56 m", "66 m"],
        ["EAN28", "40 m", "47 m"],
        ["EAN32", "33 m", "40 m"],
        ["EAN36", "28 m", "34 m"],
        ["EAN40", "25 m", "30 m"],
      ] },
      { type: "p", text: "The MOD must be **written on the cylinder** and set in the computer. The dive leader repeats it in the briefing." },

      { type: "h2", text: "Best mix" },
      { type: "p", text: "For a planned maximum depth, you look for the richest mix that stays under the maximum PO2: it gives the greatest decompression benefit." },
      { type: "calc", title: "Dive planned to 30 m, max PO2 1.4 bar", lines: ["P absolute = 4 bar", "FO2 = 1.4 / 4 = 0.35", "Best mix: EAN35 (round down)"] },
      { type: "calc", title: "Dive planned to 25 m, max PO2 1.4 bar", lines: ["P absolute = 3.5 bar", "FO2 = 1.4 / 3.5 = 0.40", "Best mix: EAN40"] },

      { type: "h2", text: "Equivalent air depth (EAD)" },
      { type: "p", text: "To use **air tables** with nitrox, you work out the depth at which air would give the same nitrogen partial pressure. You then read the table at that depth: nitrox “behaves” like a shallower air dive." },
      { type: "calc", title: "EAN32 at 30 m", lines: ["Method: match the PN2", "Actual PN2 = 4 × 0.68 = 2.72 bar", "Equivalent absolute pressure on air = 2.72 / 0.79 ≈ 3.44 bar", "EAD ≈ 24.4 m → read the table at the next deeper depth: 25 m"] },
      { type: "calc", title: "The same in one formula", lines: ["EAD = [(1 − FO2) × (depth + 10) / 0.79] − 10", "EAD = [0.68 × 40 / 0.79] − 10 ≈ 24.4 m"] },
      { type: "tip", title: "Rounding, the number one source of errors", text: "MOD and best mix: round **down**, to stay on the safe side. EAD: read the table at the next **deeper** depth. On exam day, an answer that rounds the wrong way is often there to catch you out." },

      { type: "h2", text: "Oxygen exposure" },
      { type: "p", text: "The higher the PO2, the shorter the allowable exposure. The NOAA tables, used by most agencies, give for example:" },
      { type: "table", head: ["PO2", "Maximum exposure (single dive)"], rows: [
        ["1.6 bar", "45 min"],
        ["1.5 bar", "120 min"],
        ["1.4 bar", "150 min"],
        ["1.3 bar", "180 min"],
        ["1.2 bar", "210 min"],
        ["1.0 bar", "300 min"],
      ] },
      { type: "p", text: "Exposure is expressed as a **percentage of the CNS limit** (the “oxygen clock”): 30 minutes at 1.4 bar is 30/150 = 20%. Nitrox computers calculate it automatically. In recreational diving, you usually stay far from these limits; it's in tec diving, with rich deco gases, that they become decisive, along with pulmonary tracking in OTUs." },

      { type: "h2", text: "Analysis, labelling and equipment" },
      { type: "ul", items: [
        "**Every diver analyses their own mix** before the dive, with a calibrated analyser, and records the result, date and signature in a log or on a label.",
        "**The cylinder is identified** (nitrox label, often a green and yellow band) with the O2 percentage and the MOD.",
        "**Equipment must be oxygen compatible** above a certain fraction, according to your agency's and country's rules: cleaning, suitable lubricants and O-rings. In Europe, some countries require a specific connection (M26×2) for mixed-gas cylinders.",
        "**The computer is set** to the right percentage before every dive: a wrong setting skews all decompression and oxygen tracking.",
        "**Blending methods**: partial pressure blending (adding pure oxygen, then air), continuous blending, or membrane systems. These fall under specific gas blender qualifications.",
      ] },
      { type: "cta", title: "Calculate, check, repeat", text: "Okay Turtle's calculation questions have their values checked by a program, and each answer walks through the working." },
    ],
  },

  "exam-calculations": {
    title: "The calculations that come up in the exam, and how to stop missing them",
    excerpt: "Absolute pressure, consumption and gas supply, measuring your real consumption, buoyancy, lift bags, filling from a bank, temperature: a four-step method and worked examples.",
    category: "Theory",
    imageAlt: "A dive computer screen showing depth, time and a decompression stop.",
    blocks: [
      { type: "p", text: "Calculations are scary, but they're often the easiest questions to get right: once you have the method, there's no trick wording, just steps to follow. And they only come in a few forms. Here's the method, then the classics, worked step by step." },

      { type: "h2", text: "The four-step method" },
      { type: "ol", items: [
        "**Write down what you're looking for** and the expected unit (litres, bar, minutes, metres, kilos).",
        "**Convert every depth to absolute pressure.** It's the most common mistake.",
        "**Write the formula**, and only then the numbers. If you slip on the arithmetic, the reasoning still stands.",
        "**Check the order of magnitude**: three hours of gas at 40 metres, a BCD holding 200 L or a 30 kg diver are mistakes.",
      ] },

      { type: "h2", text: "1. Consumption and gas supply" },
      { type: "p", text: "Your surface consumption is multiplied by the absolute pressure: you breathe the same volume with each breath, but of a denser gas. Always reason in **surface litres** (measured at atmospheric pressure): cylinder volume × pressure." },
      { type: "calc", title: "12 L cylinder filled to 200 bar, 50 bar reserve, 20 L/min surface consumption, dive to 30 m", lines: ["Usable air: (200 − 50) × 12 = 1,800 L", "Consumption at 30 m: 20 × 4 = 80 L/min", "Time at depth: 1,800 / 80 = 22.5 min", "Not counting the ascent and stops, which use gas too."] },
      { type: "calc", title: "Variant: including the ascent", lines: ["Same dive, ascent at 10 m/min to 3 m, 3-minute stop at 3 m.", "Ascent from 30 to 3 m: 2.7 min at an average pressure of about 2.65 bar → 20 × 2.65 × 2.7 ≈ 143 L", "Stop at 3 m (1.3 bar): 20 × 1.3 × 3 = 78 L", "Air left for the bottom: 1,800 − 143 − 78 = 1,579 L, i.e. 1,579 / 80 ≈ 19.7 min"] },

      { type: "h2", text: "2. Measuring your real consumption" },
      { type: "p", text: "The reverse question comes up too: from a real dive, work out the surface consumption (SAC or RMV)." },
      { type: "calc", title: "15 L cylinder, from 200 to 90 bar in 40 min at an average 20 m", lines: ["Air used: (200 − 90) × 15 = 1,650 L", "Consumption at depth: 1,650 / 40 ≈ 41.3 L/min", "Absolute pressure at 20 m: 3 bar", "Surface consumption: 41.3 / 3 ≈ 13.8 L/min"] },

      { type: "h2", text: "3. Buoyancy and weighting" },
      { type: "calc", title: "A diver weighs 95 kg fully equipped, for a volume of 97 L, in sea water", lines: ["Buoyancy: 97 × 1.03 ≈ 99.9 kg", "Apparent weight: 95 − 99.9 ≈ −4.9 kg", "They float: they need about 5 kg of extra weight to be neutral."] },

      { type: "h2", text: "4. Lifting with a lift bag" },
      { type: "calc", title: "A 40 kg anchor with a volume of 25 L, in fresh water, at 20 m", lines: ["Buoyancy: 25 kg", "Apparent weight: 40 − 25 = 15 kg", "You need at least 15 L of air in the lift bag at depth.", "At 20 m (3 bar), those 15 L take 15 × 3 = 45 L of air from the cylinder (surface litres).", "From a 12 L cylinder, that drops its pressure by 45 / 12 ≈ 3.75 bar."] },
      { type: "p", text: "And the logical follow-up: as it rises, the air in the bag expands (Boyle). At 10 m (2 bar), the 15 L have become 22.5 L: the bag speeds up. You need to vent it, or use an open bag that spills the excess." },

      { type: "h2", text: "5. Filling from a storage bank" },
      { type: "p", text: "Think in amounts of gas: pressure × volume. And remember a bank can't drop below the pressure of the cylinder it's filling." },
      { type: "calc", title: "How many empty 12 L cylinders can you fill to 200 bar from a 50 L bank at 300 bar?", lines: ["Gas in the bank: 50 × 300 = 15,000 bar·L", "Cylinder 1: 15,000 − 12 × 200 = 12,600, i.e. 12,600 / 50 = 252 bar left in the bank", "Cylinder 2: 12,600 − 2,400 = 10,200, i.e. 204 bar left", "Cylinder 3: the bank equalises with it, 10,200 / (50 + 12) ≈ 164 bar. It never reaches 200 bar.", "Answer: 2 full cylinders."] },

      { type: "h2", text: "6. Temperature" },
      { type: "calc", title: "Cylinder filled to 230 bar at 35 °C, used in 15 °C water", lines: ["Absolute temperatures: 35 + 273 = 308 K; 15 + 273 = 288 K", "P2 = 230 × 288 / 308 ≈ 215 bar"] },

      { type: "h2", text: "7. Partial pressures" },
      { type: "calc", title: "At what depth does the PN2 of air reach 3.2 bar?", lines: ["P absolute = 3.2 / 0.79 ≈ 4.05 bar", "Depth ≈ 30.5 m"] },
      { type: "p", text: "For nitrox calculations (MOD, best mix, EAD), see our dedicated article." },

      { type: "tip", title: "Units, the other trap", text: "Bar or atmospheres, metres or feet (1 m ≈ 3.3 ft; 33 ft of sea water ≈ 1 bar), litres “at the surface” or “at depth”, gauge or absolute pressure: read the question carefully. A wrong option often matches the calculation done with the wrong unit." },
      { type: "h2", text: "The table to know by heart" },
      { type: "table", head: ["Depth", "P absolute", "Volume of a 10 L balloon", "Consumption of 20 L/min"], rows: [
        ["0 m", "1 bar", "10 L", "20 L/min"],
        ["10 m", "2 bar", "5 L", "40 L/min"],
        ["20 m", "3 bar", "3.3 L", "60 L/min"],
        ["30 m", "4 bar", "2.5 L", "80 L/min"],
        ["40 m", "5 bar", "2 L", "100 L/min"],
        ["60 m", "7 bar", "1.4 L", "140 L/min"],
      ] },
      { type: "p", text: "At Okay Turtle, the values in calculation questions are **computed by a program and checked automatically**, not typed by hand. When you get one wrong, the explanation walks through the working step by step, and the wrong options match the classic mistakes: gauge instead of absolute pressure, rounding the wrong way, wrong unit." },
      { type: "cta", title: "Train your calculations", text: "Start a 20-question session and see straight away where you lose points." },
    ],
  },

  "exam-day": {
    title: "Exam day: a study plan and the traps to avoid",
    excerpt: "A four-week plan, the traps of multiple-choice and written exams, the open-book standards exam, and a checklist to stay calm on the day.",
    category: "Exam",
    imageAlt: "A diver at the surface, mask on, ready to descend.",
    blocks: [
      { type: "p", text: "You've got the theory in your head. Now you need to deliver it at the right moment, within the time limit, without being caught out by wording or nerves. That takes preparation too, and it's often what separates a candidate just above the pass mark from one just below it." },

      { type: "h2", text: "A four-week plan" },
      { type: "table", head: ["Week", "Goal", "In practice"], rows: [
        ["1", "Take stock", "A full mock exam on day one to find your weak topics. Then 20 to 30 minutes a day, all topics mixed."],
        ["2", "Tackle the weak spots", "Targeted sessions on your two or three lowest topics. A mistake review every other day. Redo every type of calculation by hand."],
        ["3", "Consolidate", "A mock exam at the start and end of the week. Your agency's standards: key numbers, procedures, ratios."],
        ["4", "Get in exam mode", "Timed mock exams under real conditions. Mistake reviews. Rest for the last two days: nothing new."],
      ] },
      { type: "p", text: "On an intensive course (IDC, a Divemaster in a few weeks), time is shorter: do short sessions every day from the start, rather than waiting until the practical part is over." },

      { type: "h2", text: "Multiple-choice traps" },
      { type: "ul", items: [
        "**Negatives**: “which statement is **false**?”, “all **except**”, “is **not**”. Spot them before reading the options.",
        "**Absolutes**: “always”, “never”, “only” often make a statement false… but not every time. In diving, “never hold your breath” is true.",
        "**Almost-right answers**: the right number with the wrong unit, gauge instead of absolute pressure, rounding the wrong way. Question writers' favourite distractors.",
        "**The best answer**: when several options are true, you're asked for the most complete, the safest, or the first thing to do. Read the question twice.",
        "**Your first instinct** is often right: only change an answer if you have a real reason, like a misreading.",
        "**Leave nothing blank** if wrong answers don't cost points: check how the exam is marked beforehand.",
      ] },
      { type: "h2", text: "For a written exam" },
      { type: "p", text: "In agencies where theory is a written paper (such as FFESSM Level 4 or MF1), the reasoning counts as much as the result. A well-built answer earns points even with an arithmetic slip." },
      { type: "ul", items: [
        "**Write down the data** from the question, with units.",
        "**Write the formula** and the law used.",
        "**Show the steps**, one line per calculation.",
        "**Finish with a sentence** that answers the question, with the unit.",
        "**For a knowledge question**, structure your answer: definition, mechanism, consequences, prevention, response. A simple diagram is often worth a long paragraph.",
        "**Manage your time**: look at the marks, and start with the exercises you're confident about.",
      ] },
      { type: "h2", text: "For an open-book standards exam" },
      { type: "ul", items: [
        "Know **how your manual is organised**: where the general standards are, where each course's standards are, where the ratio and depth tables are.",
        "**Learn the recurring numbers by heart**: looking up every answer takes too long.",
        "Read the whole question: many are about an **exception** or a special condition (age, level, environment).",
      ] },

      { type: "h2", text: "The day before and the day itself" },
      { type: "ul", items: [
        "**Sleep.** An all-nighter loses more points than it wins: memory consolidates during sleep.",
        "**No new topics** the day before. Just reread your error log and your formulas.",
        "**Check what's allowed and bring it**: calculator (often non-programmable), dive tables, manual for the standards, ID, pens.",
        "**Eat beforehand**, and keep water with you. A multi-hour exam is also about energy.",
        "**First pass** on the questions you're sure of, flagging the others. **Second pass** on the flagged ones. Keep a few minutes to reread.",
        "**If stress builds**, use the diving rule: stop, breathe, think, act. Three long exhales are often enough.",
      ] },
      { type: "tip", title: "The right signal", text: "If your last three mock exams are above the pass mark with a margin (5 to 10 points), you're ready. If you're just at the line, one more week beats a fail, which often means retake fees and lost time." },
      { type: "h2", text: "And if it doesn't go your way?" },
      { type: "p", text: "It happens to good divers. Most agencies let you retake the failed theory exam without starting over. Ask for your paper or your results by topic, and work on exactly those topics: it's the fastest way to pass the second time." },
      { type: "cta", title: "Do you know if you're ready?", text: "Okay Turtle's readiness gauge is based on your last three mock exams. Start free." },
    ],
  },
};
