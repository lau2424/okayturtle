import type { ArticleText } from "./types";

// Guide articles 11 to 14, in English. General content: the figures quoted are commonly published
// values, and the text always points back to each agency's current documents.

export const enC: Record<"decompression-sickness" | "dive-tables-and-computers" | "boyles-law-exercises" | "air-consumption", ArticleText> = {
  "decompression-sickness": {
    title: "Decompression sickness: causes, symptoms and what to do",
    excerpt: "Where the bubbles come from, how to recognise decompression sickness, what makes it more likely and what to do in the first minutes: what a Divemaster or instructor must know, and what comes up in the exam.",
    category: "Theory",
    imageAlt: "Divers doing a decompression stop along a line.",
    blocks: [
      { type: "p", text: "Decompression sickness (DCS) is the physiology topic that comes up most in pro-level diving exams. That makes sense: a dive leader has to prevent it, recognise it and react without hesitating. The good news is that everything follows from a single mechanism." },

      { type: "h2", text: "Where the bubbles come from" },
      { type: "p", text: "Under pressure, the nitrogen in the air you breathe dissolves into the blood and then into the tissues: that is **Henry's law**. The deeper and longer the dive, the more nitrogen the tissues take up. On ascent the pressure drops and the nitrogen has to travel back, from the tissues to the blood, then to the lungs." },
      { type: "p", text: "If the ascent is too fast for that load, the tissues become excessively **supersaturated** and nitrogen comes out of solution as **bubbles**, in the tissues or in the venous blood. A few circulating bubbles are common after a normal dive: the lungs filter them out and nothing happens. Sickness occurs when there are too many, when they are too large or when they are in the wrong place." },

      { type: "h2", text: "The forms it takes" },
      { type: "p", text: "DCS is traditionally divided into two types, by severity." },
      { type: "table", head: ["Type", "What is affected", "Typical signs"], rows: [
        ["Type I (mild)", "Skin", "Itching, red or marbled patches"],
        ["Type I (mild)", "Joints and muscles", "A dull ache in a shoulder, elbow or knee (the “bends”)"],
        ["Type II (serious)", "Spinal cord and brain", "Tingling, numbness, weakness or paralysis of the legs, disturbed vision or speech, unusual fatigue"],
        ["Type II (serious)", "Inner ear", "Vertigo, nausea, hearing loss"],
        ["Type II (serious)", "Lungs and circulation", "Breathing difficulty, coughing, chest pain, shock"],
      ] },
      { type: "p", text: "Signs appear **most often within the hour** after surfacing, and almost always within 24 hours. A case that starts mild can get worse: no pain or unusual sensation after a dive should be taken lightly." },

      { type: "h2", text: "DCS or lung overexpansion?" },
      { type: "p", text: "Exams like to make you separate decompression sickness from the gas embolism caused by a lung overexpansion injury. The causes differ, but the first aid is the same." },
      { type: "table", head: ["", "Decompression sickness", "Arterial gas embolism"], rows: [
        ["Gas law", "Henry (dissolved gas)", "Boyle (volume)"],
        ["Cause", "Too much dissolved nitrogen for the ascent rate", "Air trapped in the lungs during the ascent"],
        ["Onset", "From a few minutes to several hours", "Immediate, within minutes of surfacing"],
        ["Possible after", "A fairly deep and long dive", "Only a few metres, even a single breath"],
        ["Prevention", "Respect the profile, the ascent rate and the stops", "Never hold your breath"],
      ] },

      { type: "h2", text: "What makes it more likely" },
      { type: "ul", items: [
        "**The profile**: great depth and long time, fast ascent, sawtooth profiles, repetitive dives close together, a shortened stop.",
        "**Exertion** during or just after the dive, and **cold** at the end of the dive, which slows elimination.",
        "**Dehydration** and **fatigue**, both common on a course or a trip.",
        "**Age, excess body fat** and poor physical fitness.",
        "**Altitude after diving**: a flight or a mountain pass, where the lower pressure increases supersaturation.",
        "**A patent foramen ovale (PFO)**, which lets bubbles cross from the venous side to the arterial side.",
      ] },
      { type: "tip", title: "The model does not know you", text: "A table or computer calculates a theoretical diver. It does not know that you slept badly, drank little or finned against a current. Staying within the limits lowers the risk without ever bringing it to zero: cases also happen with no procedural error at all." },

      { type: "h2", text: "What to do" },
      { type: "ol", items: [
        "**Stop all activity**: the diver leaves the water, lies down, makes no further effort and does not dive again.",
        "**Call the emergency services** without delay, following the local procedure (at sea: VHF channel 16).",
        "**Give pure oxygen** at the highest flow (15 L/min through a non-rebreather mask), continuously until medical care takes over.",
        "**Give water to drink**, if the diver is conscious and can swallow without difficulty.",
        "**Protect from the cold** and monitor: consciousness, breathing, how the signs evolve.",
        "**Record the dive details** and keep the computer with the diver. Watch the buddy too, who did the same profile.",
        "**Evacuate to a recompression chamber**: it is the only treatment. The casualty is never put back in the water to “redo the stops”.",
      ] },
      { type: "p", text: "Details vary between countries and agencies: in France, for example, the federation's procedure also includes offering aspirin under certain conditions. Learn the procedure of **your** agency, because that is the one the exam will ask for." },
      { type: "tip", title: "The first symptom is denial", text: "“It's just a strain”, “I carried the cylinders”, “it will pass”. Most treatment delays start there. Yet the earlier oxygen and recompression begin, the better the chances of a full recovery." },

      { type: "h2", text: "Prevention" },
      { type: "ul", items: [
        "Respect the **ascent rate** of your table or computer, above all in the last few metres.",
        "Make a **safety stop** of 3 to 5 minutes between 3 and 5 m, even when it is not required.",
        "Keep a **margin** from the limits, and widen it when the water is cold, the effort is high or you are not at your best.",
        "**Drink water** before and after, and avoid exertion and breath-hold diving after the dive.",
        "**Wait before flying**: common guidelines are at least 12 hours after a single no-stop dive, 18 hours after repetitive dives, and longer after dives with decompression stops.",
      ] },

      { type: "h2", text: "What comes up in the exam" },
      { type: "ul", items: [
        "**The law involved**: Henry for DCS, Boyle for lung overexpansion, Dalton for narcosis and oxygen toxicity.",
        "**Classifying** a sign as Type I or Type II.",
        "**The order of actions**: stop activity, call for help, oxygen, water, monitoring, evacuation.",
        "**What oxygen does**: it speeds up nitrogen elimination and oxygenates tissues deprived of blood. It does not recompress bubbles.",
        "**No symptom proves nothing**: a missed stop is dealt with straight away, even if the diver feels fine.",
      ] },
      { type: "cta", title: "Test yourself on physiology", text: "Questions on diving injuries are marked one by one, with the mechanism explained in every answer." },
    ],
  },

  "dive-tables-and-computers": {
    title: "Dive tables and dive computers: what you need for the exam",
    excerpt: "Compartments, no-stop limits, repetitive dives, residual nitrogen, stops: how to read a dive table, what a dive computer really does, the limits they share and the classic traps in exam questions.",
    category: "Theory",
    imageAlt: "A dive computer screen showing depth, time and a decompression stop.",
    blocks: [
      { type: "p", text: "Almost everyone dives with a computer today, and yet tables are still on the syllabus of most pro-level diving exams. The reason is simple: a table forces you to understand what the computer works out for you. And a dive leader has to be able to explain, not just read a screen." },

      { type: "h2", text: "What a decompression model calculates" },
      { type: "p", text: "Tables and computers rest on the same idea, set out by **John Scott Haldane** in 1908. The body is represented by several theoretical **compartments** that take up and release nitrogen at different speeds. Each one is defined by its **half-time**: the time it needs to go half of the way to equilibrium. A compartment is treated as saturated after six half-times." },
      { type: "p", text: "Each compartment tolerates a certain supersaturation on ascent. The compartment closest to its limit is the **controlling compartment**: it sets the no-stop time or the depth of the first stop. Fast compartments control short, deep dives; slow ones control long dives and repetitive dives." },
      { type: "tip", title: "A model, not a measurement", text: "Neither a table nor a computer measures the nitrogen in your body. They apply a calculation validated by test dives, in the conditions of those tests. Outside them (cold, exertion, unusual profiles) the margin shrinks." },

      { type: "h2", text: "The vocabulary of a table" },
      { type: "ul", items: [
        "**Depth**: the maximum depth reached, even briefly. Between two lines, take the deeper one.",
        "**Bottom time**: in most tables, from the start of the descent to the start of the ascent. Between two lines, take the longer one.",
        "**No-stop limit** (or no-decompression limit): for each depth, the longest time that still allows an ascent with no required stop.",
        "**Stop**: a pause at a fixed depth during the ascent, to let the compartments unload.",
        "**Ascent rate**: it is part of the table. Exceeding it means leaving the model.",
        "**Repetitive group** (or pressure group): a letter that sums up the nitrogen left on surfacing.",
        "**Surface interval**: the time spent at the surface between two dives, while nitrogen keeps leaving the body.",
        "**Residual nitrogen time**: the notional time added to the second dive to account for the nitrogen left over.",
      ] },

      { type: "h2", text: "Not all tables give the same times" },
      { type: "p", text: "Every table has its assumptions: the divers it is meant for, the ascent rate, dives with or without stops. No-stop times therefore differ from one table to another. Two examples of commonly published values, on air and at sea level:" },
      { type: "table", head: ["Depth", "MN90 tables (France)", "RDP-type recreational table"], rows: [
        ["20 m", "40 min", "45 min"],
        ["30 m", "10 min", "20 min"],
        ["40 m", "5 min", "9 min"],
      ] },
      { type: "p", text: "Neither is “the right one”: they are two consistent systems, each with its own rules (ascent rate, safety stop, number of dives a day). The golden rule: **never mix two tables**, and always check the values in the official document of your course." },

      { type: "h2", text: "Repetitive dives" },
      { type: "p", text: "On surfacing, nitrogen remains in the slow compartments. The second dive therefore does not start from zero. The method is the same in every table:" },
      { type: "ol", items: [
        "Read the **group** reached at the end of the first dive.",
        "Cross that group with the **surface interval** to get the nitrogen remaining.",
        "Read the **residual nitrogen time** for the depth of the second dive.",
        "**Add it to the actual time** of the second dive, then read the table with that notional time.",
      ] },
      { type: "p", text: "Hence the classic advice: make the deepest dive first, lengthen surface intervals, and stay cautious with series of short, deep dives, for which real test data are scarce." },

      { type: "h2", text: "Table or computer: the differences" },
      { type: "table", head: ["", "Table", "Computer"], rows: [
        ["Profile used", "A square: the whole time at maximum depth", "The actual profile, recalculated continuously"],
        ["Multilevel dive", "Penalised, unless the table is built for it", "Accounted for, hence longer dive times"],
        ["Repetitive dives", "Worked out by hand, with a risk of error", "Automatic, over several days"],
        ["Ascent rate", "Yours to monitor", "Displayed, with an alarm"],
        ["If it fails", "Nothing to fail, but you need a watch and a depth gauge", "No more information: you need a backup procedure"],
      ] },

      { type: "h2", text: "The rules for using a computer" },
      { type: "ul", items: [
        "**One computer per diver**: it is not lent or shared, because it holds the nitrogen history of its wearer.",
        "**The team follows the most conservative computer.**",
        "**Do not switch it off or swap it** in the middle of a series of dives.",
        "**Know your settings**: air or nitrox, conservatism level, altitude.",
        "**A stop displayed after exceeding a limit** on a recreational dive is an emergency procedure, not an invitation to plan stops.",
        "**If it fails** during a dive: end the dive, ascend at the normal rate, extend the safety stop, then do not dive for the period given by the manufacturer or the agency.",
      ] },

      { type: "h2", text: "Altitude and flying" },
      { type: "p", text: "Standard tables are calculated for surfacing at sea level. In a **mountain lake** the surface pressure is lower: you need an altitude table or a computer that is set (or sets itself) for it, and you must allow for the journey if you have just driven up. The same logic applies to **flying** after diving: the cabin is pressurised to an equivalent altitude of 1,800 to 2,400 m, hence the recommended waiting times." },

      { type: "h2", text: "Exam traps" },
      { type: "ul", items: [
        "**Rounding the wrong way**: when in doubt, always the deeper depth and the longer time.",
        "**Forgetting the residual nitrogen time**, or adding it to the wrong dive.",
        "**Confusing bottom time with total dive time**: the table states which one it uses.",
        "**Believing the controlling compartment is always the fastest**: it depends on the profile.",
        "**Believing that staying within the no-stop limit removes the risk**: it lowers it, and a fast ascent alone can be enough to cause an injury.",
      ] },
      { type: "cta", title: "Practise decompression", text: "Models, compartments, repetitive dives, altitude: decompression questions are explained one by one." },
    ],
  },

  "boyles-law-exercises": {
    title: "Boyle's law in diving: 6 worked exercises",
    excerpt: "Volume of a balloon, lung overexpansion, lift bag, air supply, diving bell: six exercises on Boyle's law for scuba diving, from the simplest to the most complete, worked step by step as in the exam.",
    category: "Theory",
    imageAlt: "Exhaled air bubbles rising above a diver.",
    blocks: [
      { type: "p", text: "Boyle's law is the one that earns the most points in the exam: it is behind questions on volume, buoyancy, air consumption and injuries. It has one difficulty, always the same: thinking in **absolute pressure**. Here are six worked exercises, in order of difficulty." },

      { type: "h2", text: "The law in one minute" },
      { type: "p", text: "At constant temperature, the volume of a quantity of gas varies inversely with the absolute pressure. If the pressure doubles, the volume is halved." },
      { type: "calc", title: "The two formulas to know", lines: ["P1 × V1 = P2 × V2", "Absolute pressure (bar) = 1 + depth (m) / 10, in sea water", "Surface: 1 bar · 10 m: 2 bar · 20 m: 3 bar · 30 m: 4 bar"] },

      { type: "h2", text: "Exercises 1 and 2: volumes" },
      { type: "calc", title: "Exercise 1: a balloon going down", lines: ["A balloon holds 8 L of air at the surface. What is its volume at 30 m?", "P1 = 1 bar, V1 = 8 L, P2 = 4 bar", "V2 = 8 × 1 / 4 = 2 L"] },
      { type: "calc", title: "Exercise 2: the lungs on ascent", lines: ["At 20 m, a diver has 6 L of air in the lungs and ascends while holding their breath.", "What volume would that air occupy at the surface?", "P1 = 3 bar, V1 = 6 L, P2 = 1 bar", "V2 = 6 × 3 / 1 = 18 L, three times the capacity of the lungs"] },
      { type: "p", text: "This is the mechanism of **lung overexpansion injury**, and the reason for the first rule of scuba diving: never hold your breath. The danger is greatest near the surface: between 10 m and the surface the volume doubles, whereas between 30 m and 20 m it grows by only a third." },

      { type: "h2", text: "Exercises 3 and 4: buoyancy and lifting" },
      { type: "calc", title: "Exercise 3: a lift bag going up", lines: ["A lift bag holds 40 L of air at 30 m. What volume at 10 m, if nothing escapes?", "P1 = 4 bar, V1 = 40 L, P2 = 2 bar", "V2 = 40 × 4 / 2 = 80 L"] },
      { type: "p", text: "The volume has doubled, and so has the lift: a bag that balanced a load on the bottom carries it faster and faster towards the surface. That is why a lift bag has a dump valve or an open bottom, and why you vent your BCD on the way up." },
      { type: "calc", title: "Exercise 4: how much air to lift an anchor", lines: ["An anchor has an apparent weight of 60 kg at 20 m. Round off: 1 L of air gives 1 kg of lift.", "How many litres of air, measured at the surface, are needed to make it neutral?", "Volume needed on the bottom: 60 L", "Pressure on the bottom = 3 bar, so air taken from the cylinder: 60 × 3 = 180 L", "From a 12 L cylinder, that is 180 / 12 = 15 bar"] },

      { type: "h2", text: "Exercises 5 and 6: air supply and the bell" },
      { type: "calc", title: "Exercise 5: air supply at depth", lines: ["A 15 L cylinder at 200 bar, with a 50 bar reserve. Surface consumption: 18 L/min.", "How long does the air last at 25 m?", "Air available: (200 − 50) × 15 = 2,250 L", "Pressure at 25 m = 3.5 bar, so consumption at depth: 18 × 3.5 = 63 L/min", "Duration: 2,250 / 63 = 35.7 min, so 35 min"] },
      { type: "p", text: "You breathe the same volume with every breath, but the air is denser at depth: at 3.5 bar, each breath empties the cylinder 3.5 times faster than at the surface. And an air duration is always rounded **down**." },
      { type: "calc", title: "Exercise 6: the bell", lines: ["An open-bottomed bell holds 100 L of air at the surface. It is lowered to 15 m.", "What volume of water has entered the bell?", "P1 = 1 bar, V1 = 100 L, P2 = 2.5 bar", "Air volume at 15 m: 100 × 1 / 2.5 = 40 L", "Water that entered: 100 − 40 = 60 L"] },

      { type: "h2", text: "The classic traps" },
      { type: "ul", items: [
        "**Forgetting the atmosphere**: at 30 m the pressure is 4 bar, not 3. This is mistake number one.",
        "**Reasoning on depths** instead of pressures: from 10 m to 30 m the pressure doubles (2 to 4 bar), it does not triple.",
        "**Answering the wrong question**: does it ask for the air volume, the volume of water that entered, or the pressure taken from the cylinder?",
        "**Fresh water or sea water**: pressure rises by 1 bar every 10 m in the sea and about every 10.3 m in fresh water; the question states which assumption to use.",
        "**Rounding the wrong way**: an air duration is rounded down, an air requirement is rounded up.",
      ] },
      { type: "tip", title: "Check the order of magnitude", text: "Before you tick an answer, ask whether the result makes sense: a gas going down must take up less room, a gas coming up more. An answer that goes the wrong way points to an inverted formula." },
      { type: "cta", title: "Your turn to calculate", text: "Okay Turtle's calculation questions walk through the working in every answer, in metric or imperial." },
    ],
  },

  "air-consumption": {
    title: "How to calculate your air consumption (SAC rate) and plan your reserve",
    excerpt: "Surface air consumption, consumption at depth, air duration, turn pressure, the reserve to bring two divers up: how to measure your SAC rate and plan your gas for a scuba dive, with worked examples.",
    category: "Theory",
    imageAlt: "Three divers in open water during a safety stop.",
    blocks: [
      { type: "p", text: "“How long can I stay at 30 metres with this cylinder?” It is an exam question, and above all it is the question a dive leader asks before every dive, for themselves and for the divers they take down. Answering it takes one personal figure, your consumption, and a method." },

      { type: "h2", text: "Two numbers not to confuse" },
      { type: "ul", items: [
        "**Consumption in litres per minute**, brought back to the surface: the volume of air you breathe, often called SAC rate or RMV. It does not depend on the cylinder, so it is the one used for planning.",
        "**Consumption in bar per minute**: what you read on the pressure gauge. It depends on the size of the cylinder: 10 bar from a 15 L holds more air than 10 bar from a 12 L.",
      ] },
      { type: "calc", title: "Going from one to the other", lines: ["Air volume (L) = pressure (bar) × cylinder volume (L)", "Consumption at depth = surface consumption × absolute pressure", "Absolute pressure = 1 + depth / 10"] },

      { type: "h2", text: "Measuring your consumption" },
      { type: "ol", items: [
        "Settle at a **constant depth** and note the cylinder pressure.",
        "Fin gently for **10 minutes** at that depth.",
        "Note the new pressure, then do the sums at the surface.",
      ] },
      { type: "calc", title: "Measurement example", lines: ["10 minutes at 15 m with a 12 L cylinder: the gauge goes from 180 to 140 bar.", "Air used: (180 − 140) × 12 = 480 L", "Consumption at depth: 480 / 10 = 48 L/min", "Pressure at 15 m = 2.5 bar", "Surface consumption: 48 / 2.5 = 19.2 L/min"] },
      { type: "p", text: "Repeat the measurement several times, in different conditions: what you need is a range, not a record. For planning, always round up." },

      { type: "h2", text: "Planning how long your air lasts" },
      { type: "calc", title: "Air duration example", lines: ["A 15 L cylinder at 200 bar, a 50 bar reserve, a dive to 20 m, a consumption of 20 L/min.", "Air available: (200 − 50) × 15 = 2,250 L", "Pressure at 20 m = 3 bar, so consumption at depth: 20 × 3 = 60 L/min", "Duration: 2,250 / 60 = 37.5 min, so 37 min"] },
      { type: "p", text: "That time covers everything that happens on the bottom. It does not yet tell you whether the reserve is enough to get back up: that is the next step." },

      { type: "h2", text: "Planning the reserve" },
      { type: "p", text: "A fixed 50 bar reserve is a habit, not a calculation: it means 600 L in a 12 L cylinder and 750 L in a 15 L, and it allows for neither the depth nor the buddy. The right question is: **how much air do I need to bring two divers up on one cylinder, from the deepest point?**" },
      { type: "calc", title: "Example: two divers ascending from 30 m", lines: ["Two stressed divers: 30 L/min each, so 60 L/min at the surface.", "1 minute on the bottom to sort the problem out (4 bar): 60 × 4 × 1 = 240 L", "3 minutes of ascent at 10 m/min (2.5 bar on average): 60 × 2.5 × 3 = 450 L", "3 minutes of safety stop at 5 m (1.5 bar): 60 × 1.5 × 3 = 270 L", "Total: 960 L, that is 960 / 12 = 80 bar in a 12 L cylinder"] },
      { type: "p", text: "At 30 metres, then, the ascent has to start well before 50 bar. Two other rules come up in the exam: the **turn pressure**, which sets the moment the team heads back, and the **rule of thirds** (a third out, a third back, a third in reserve), used when a direct return to the surface is impossible or undesirable." },

      { type: "h2", text: "What changes your consumption" },
      { type: "table", head: ["Situation", "Surface consumption, order of magnitude"], rows: [
        ["Experienced, relaxed diver, temperate water", "12 to 15 L/min"],
        ["Average diver, gentle finning", "15 to 20 L/min"],
        ["Exertion, current, cold or stress", "25 to 40 L/min, sometimes more"],
      ] },
      { type: "ul", items: [
        "**Depth** multiplies everything: at 30 m you empty your cylinder four times faster than at the surface.",
        "**Exertion and current**: the strongest factor, and the most underestimated.",
        "**Cold and stress**, which speed up breathing.",
        "**Weighting and trim**: an overweighted diver fins constantly to compensate.",
        "**Experience**: a beginner often uses twice as much as the guide. The beginner sets the length of the dive.",
      ] },
      { type: "tip", title: "For a dive leader", text: "Plan on the heaviest breather in the group, not on yourself. And check gauges early: a large gap at the halfway point is already visible in the first ten minutes." },

      { type: "h2", text: "Exam traps" },
      { type: "ul", items: [
        "**Forgetting to subtract the reserve** before working out the duration.",
        "**Using gauge pressure**: at 20 m you multiply by 3, not by 2.",
        "**Confusing litres and bar**: a consumption in bar per minute only means something for a given cylinder.",
        "**Rounding the wrong way**: an air duration down, an air requirement up.",
        "**Changing cylinder without recalculating**: the same consumption makes the gauge of a small cylinder drop faster.",
      ] },
      { type: "cta", title: "Train your calculations", text: "Air duration, consumption, reserve: start a session and see straight away where you lose points." },
    ],
  },
};
