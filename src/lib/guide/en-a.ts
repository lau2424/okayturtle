import type { ArticleText } from "./types";

// Guide articles 1 to 5, in English. General content: prerequisites and exam rules change,
// and each organisation publishes its own. Figures are the commonly published values.

export const enA: Record<"study-method" | "federations-compared" | "recreational-vs-technical" | "divemaster-and-equivalents" | "becoming-an-instructor", ArticleText> = {
  "study-method": {
    title: "How to study for your pro diving theory exam",
    excerpt: "Rereading your manual is not enough. Active recall, spaced repetition, mock exams: the method that actually works for Divemaster, dive leader or instructor theory, with a sample schedule.",
    category: "Method",
    imageAlt: "A diver swimming over a coral reef.",
    blocks: [
      { type: "p", text: "You've spent hours on your manual, highlighter in hand. Everything seems clear… until the question is asked a different way. It's not a lack of effort: **rereading gives you the illusion of knowing**. The text feels familiar, and your brain mistakes “I recognise this” for “I know this”. On exam day, nobody shows you the text: you have to pull the information out on your own." },
      { type: "p", text: "Learning science has studied this for more than a century. Four principles stand out, they're very robust, and they fit diving theory perfectly." },

      { type: "h2", text: "1. Test yourself instead of rereading: active recall" },
      { type: "p", text: "Every time you pull an answer out of memory, you strengthen the path to it. That's the **testing effect**: in a now-classic study (Roediger and Karpicke, 2006), students who tested themselves on a text remembered it far better a week later than those who reread it several times, even though they felt less confident." },
      { type: "ul", items: [
        "**Answer before looking at the solution**, even if you're unsure. A wrong answer followed by immediate feedback sticks better than passive reading.",
        "**Close the manual and recite**: after a chapter, write down from memory the three main ideas and the formulas. Then compare.",
        "**Turn your notes into questions**: “Henry's law” becomes “Why does a soda fizz when you open it, and what does it have to do with DCS?”",
      ] },

      { type: "h2", text: "2. Space out your sessions: spaced repetition" },
      { type: "p", text: "Without review, we forget fast: that's the **forgetting curve** Ebbinghaus described back in 1885. But each review done just as you start to forget flattens the curve. The result: twenty minutes a day for three weeks easily beats an all-nighter before the exam, for the same total time." },
      { type: "table", head: ["When to review an idea", "Why"], rows: [
        ["The same day", "Fix your understanding straight away"],
        ["The next day", "That's when forgetting is fastest"],
        ["3 to 4 days later", "Consolidate"],
        ["1 week later", "Check it has lasted"],
        ["Before the exam", "Final reminder, without panic"],
      ] },
      { type: "p", text: "You can do it with flashcards (the Leitner box: a card you get right moves up a box and comes back less often, a card you miss goes back to the start) or with a tool that does it for you." },

      { type: "h2", text: "3. Mix the topics: interleaving" },
      { type: "p", text: "On exam day, a physics question follows a physiology one, then a nitrox calculation, then a standards question. If you've only studied in blocks (all of Boyle, then all of Dalton), you can apply a formula when told which one, but you lose time **recognising the type of problem**. Mixing topics within a session feels harder, and that's exactly what makes it work." },
      { type: "tip", title: "Blocks first, then mix", text: "When you meet a new idea, practise it on its own a few times to understand it. Once it makes sense, switch to mixed sessions. That's the right balance." },

      { type: "h2", text: "4. Take mock exams under real conditions" },
      { type: "p", text: "Same number of questions, same time limit, no manual, no phone, in one sitting. A mock exam trains skills that short sessions don't: managing your time, staying focused for the whole paper, not panicking at an unfamiliar question. Above all, it gives you an honest measure." },
      { type: "ul", items: [
        "**One mock exam means nothing**: a good day, a lucky draw. Look at the trend over three.",
        "**Aim for a margin**: if the pass mark is 75%, aiming for 85% in mock exams protects you from exam-day nerves.",
        "**Analyse every mock exam**: which mistakes come from a gap in knowledge, which from reading too fast, which from time?",
      ] },

      { type: "h2", text: "5. Keep an error log" },
      { type: "p", text: "Write down each mistake, the right answer and above all **the rule that fixes it**, in one sentence. After a few sessions, your real weak spots appear: often two or three ideas that keep coming back (nitrox rounding, forgetting absolute pressure, a standards rule). That's where the points are, far more than in rereading what you already know." },

      { type: "h2", text: "6. Understand before you memorise" },
      { type: "p", text: "Diving theory has a logic: almost everything follows from five physical laws. Decompression sickness is Henry's law; lung over-expansion is Boyle's law; narcosis and oxygen toxicity are Dalton's law. When you tie each fact to its cause, you have less to remember and you can answer questions you've never seen." },
      { type: "tip", title: "The explanation test", text: "If you can't explain an idea to a beginner diver in two sentences, without jargon, you don't own it yet. Instructor candidates know this well: teaching is the toughest exam of all." },

      { type: "h2", text: "A sample three-week schedule" },
      { type: "table", head: ["Period", "Every day (20 to 30 min)", "Every week"], rows: [
        ["Week 1", "One question session on a new topic, then yesterday's mistakes", "One mock exam to measure your starting point"],
        ["Week 2", "Mixed sessions, all topics", "A full review of your error log"],
        ["Week 3", "Targeted sessions on your 2 or 3 weakest topics", "Two timed mock exams"],
      ] },
      { type: "p", text: "On an internship abroad, with days at sea, short sessions rule: six questions on the boat between two dives beat none. Sleep matters too: memory consolidates what you've learned overnight." },

      { type: "h2", text: "What Okay Turtle does for you" },
      { type: "p", text: "We built Okay Turtle around exactly these principles, so you don't have to organise them yourself:" },
      { type: "ul", items: [
        "**Active recall**: sessions of 20 or 30 questions, marked one by one, with an **explanation for every answer** so you understand straight away.",
        "**Mistakes come back**: “Review my mistakes” only brings back the questions you missed, and a session never serves two questions from the same family.",
        "**Short sessions**: quick review starts 6 questions on one topic in a single tap, perfect for the boat ride.",
        "**Mock exams** timed in your exam's format (number of questions, time limit, pass mark), with a timer that keeps running even if you close the page.",
        "**An honest measure**: scores by topic, history, and a readiness gauge based on your last three mock exams.",
        "**Your agency, your language**: core theory and your organisation's standards, in English or French.",
      ] },
      { type: "cta", title: "Test yourself now", text: "Your first questions are free, no credit card needed. In ten minutes you'll know where you stand." },
    ],
  },

  "federations-compared": {
    title: "PADI, SSI, NAUI, CMAS, FFESSM… the real differences between diving agencies",
    excerpt: "Independent instructor or tied to a dive centre, modular courses or non-profit clubs, multiple choice or written exams, state diplomas in France: a detailed guide to each organisation to choose your pro path.",
    category: "Agencies",
    imageAlt: "A group of divers in open water above a reef.",
    blocks: [
      { type: "p", text: "In a French club, people talk about Level 2, dive teams, dive directors and MF1. In a dive centre in Thailand, it's Open Water, Divemaster, IDC and MSDT. Two worlds diving in the same water, organised differently and with different business models. When you go pro, these differences become very concrete: where you can work, how you get paid, what your status costs, and what your exam looks like." },

      { type: "h2", text: "Two big families" },
      { type: "p", text: "**International training agencies** (PADI, SSI, NAUI, SDI/TDI, RAID…) are companies or associations that design courses, publish materials and issue certifications. Courses are modular and short. Professionals pay an annual fee to stay active and teach. Their strength: a card recognised worldwide, and the same course from one country to the next." },
      { type: "p", text: "**National federations**, usually non-profit, rely on a network of clubs and volunteers. Many are members of **CMAS** (the World Underwater Federation), founded in 1959 in Monaco, whose first president was Jacques-Yves Cousteau. Their strength: long, progressive training, real club life, and often an official role with the state." },

      { type: "h2", text: "The international agencies, one by one" },
      { type: "h3", text: "PADI" },
      { type: "p", text: "Founded in 1966 in the United States, the Professional Association of Diving Instructors certifies more divers than any other organisation. What sets it apart:" },
      { type: "ul", items: [
        "**Professionals are individual members.** A PADI instructor can teach through a PADI dive centre, but also **independently**, as long as their membership is current and they're insured according to local rules. A real freedom for travelling instructors.",
        "**Very detailed standards, identical everywhere**: ratios, depths, skill order, conditions. They're collected in the Instructor Manual and updated regularly.",
        "**A clearly mapped pro path**: Divemaster, then Open Water Scuba Instructor (OWSI) via the IDC and IE, then MSDT, IDC Staff Instructor, Master Instructor and Course Director.",
        "**A higher cost** than average: required student materials for every course, annual pro membership, exam fees.",
        "**Theory tested by multiple choice**, and an open-book standards exam at the IE.",
      ] },
      { type: "h3", text: "SSI" },
      { type: "p", text: "Scuba Schools International, founded in 1970, now belongs to the group that also owns Mares. Its model differs on one key point:" },
      { type: "ul", items: [
        "**Professionals are tied to an SSI dive centre.** An SSI instructor teaches on behalf of an authorised centre, which issues the certifications. There's no fully independent instructor as with PADI: if you change centre, you change affiliation.",
        "**Digital materials largely free** for students through the MySSI app: the centre charges for the training, not the manual.",
        "**More teaching flexibility** left to the centre to organise sessions, within the standards.",
        "**A step-by-step pro path**: Dive Guide, then Divemaster, then Open Water Instructor via the ITC (Instructor Training Course), then higher instructor levels up to Instructor Trainer.",
        "**Easy crossovers** for professionals coming from other agencies.",
      ] },
      { type: "h3", text: "NAUI" },
      { type: "p", text: "The National Association of Underwater Instructors, founded in 1960 in the United States, is a non-profit. Its motto: “Dive Safety Through Education”. It's known for giving instructors a lot of **teaching freedom** (adding content, adapting the order of sessions) as long as minimum requirements are met. Strong in North America and Asia, less so in Europe." },
      { type: "h3", text: "SDI and TDI" },
      { type: "p", text: "TDI (Technical Diving International), founded in 1994, is one of the big names in technical diving. SDI, its recreational branch created in 1998, has a distinctive feature: **divers use a dive computer from the very first course**, where other agencies start with tables. Handy if you later aim for tec within the same family." },
      { type: "h3", text: "RAID" },
      { type: "p", text: "Born in the 2000s around rebreathers, RAID has expanded to the full recreational and technical range. It focuses on **online-first** training, with theory and theory exams on its platform." },

      { type: "h2", text: "The club federations" },
      { type: "h3", text: "CMAS" },
      { type: "p", text: "CMAS isn't a training agency in the PADI sense: it's a **confederation** of national federations. It defines a star system (1, 2, 3-star diver; 1, 2, 3-star instructor) and issues cards through its member federations. In France, an FFESSM diver can get a **dual FFESSM-CMAS card**, useful abroad. The actual courses remain those of each national federation." },
      { type: "h3", text: "FFESSM (France)" },
      { type: "p", text: "The French federation, founded in 1955, holds the **state delegation** for diving: it runs official competitions and defines federal courses. Its features:" },
      { type: "ul", items: [
        "**A network of non-profit clubs**, with mostly volunteer instructors, plus approved commercial centres.",
        "**Levels that grant privileges** defined by French law: Levels 1 to 3, Guide de palanquée (Level 4), dive director (Level 5).",
        "**Long courses**: a Level 2 or Level 4 is often prepared over a season, with pool training in winter and sea dives in spring.",
        "**A lot of theory**: physics, physiology, decompression with the French Navy MN90 tables, equipment, regulations. Exams are often **written papers** with problems to solve, rather than multiple choice.",
        "**A volunteer instructor path**: Initiateur, MF1, MF2. Teaching for pay requires a state diploma (see below).",
      ] },
      { type: "h3", text: "Other French organisations" },
      { type: "p", text: "**FSGT** (a multi-sport federation) also trains divers according to French legal aptitudes. **ANMP** and **SNMP** bring together state-qualified professional instructors and issue their own certifications, recognised by French law. **UCPA** trains many divers too. The big international agencies also operate in France, under specific rules." },
      { type: "h3", text: "Elsewhere in Europe" },
      { type: "p", text: "The UK's **BSAC** (founded in 1953) follows a club model, with its own levels (Ocean Diver, Sports Diver, Dive Leader, Advanced Diver…). In Belgium, **LIFRAS** (French-speaking) and **NELOS** (Dutch-speaking) use the star system; **VDST** in Germany, **FEDAS** in Spain and **FIPSAS** in Italy play the same role." },

      { type: "h2", text: "The French case in detail" },
      { type: "p", text: "In France, diving with a club or centre is regulated by the **Sports Code**. That's unusual: in many countries, only the agency's rules apply. The Code defines two things." },
      { type: "h3", text: "Diver aptitudes" },
      { type: "table", head: ["Aptitude", "Meaning", "Example FFESSM level"], rows: [
        ["PE20", "Supervised diving to 20 m", "Level 1"],
        ["PE40 and PA20", "Supervised to 40 m, autonomous to 20 m", "Level 2"],
        ["PA60", "Autonomous to 60 m", "Level 3"],
        ["GP", "Lead a dive team", "Level 4"],
      ] },
      { type: "p", text: "Other agencies' certifications receive **equivalences** listed in an annex to the Sports Code. A PADI or SSI diver can therefore dive with a French club, with the aptitudes matching their card and experience." },
      { type: "h3", text: "Instructor qualifications" },
      { type: "p", text: "The Code ranks instructors by teaching levels, **E1 to E4**, which set the depth to which they can teach. On the volunteer side: the Initiateur (E1, or E2 when also a Guide de palanquée) teaches in the shallowest zone, the **MF1 (E3) to 40 m**, the **MF2 (E4) to 60 m**. On the professional side: the **BPJEPS** in scuba diving generally corresponds to E3, the **DEJEPS** to E4, and the DESJEPS to the highest level." },
      { type: "tip", title: "What surprises foreign instructors", text: "Teaching diving for pay in France requires a state diploma (BPJEPS, DEJEPS…) or a qualification recognised by the authorities. A PADI or SSI instructor from abroad can't simply set up and charge for courses: they must get their qualification recognised or take the French diploma. Check before signing a contract." },

      { type: "h2", text: "Summary table" },
      { type: "table", head: ["", "PADI", "SSI", "FFESSM"], rows: [
        ["Instructor status", "Individual member, can be independent", "Tied to an SSI centre", "Volunteer in a club, or state diploma to be paid"],
        ["Dive leader level", "Divemaster", "Dive Guide then Divemaster", "Guide de palanquée (L4)"],
        ["First instructor level", "OWSI (IDC + IE)", "Open Water Instructor (ITC)", "MF1 (or BPJEPS as a pro)"],
        ["Typical length", "A few weeks, intensive", "A few weeks, intensive", "Often a season or more"],
        ["Student materials", "Paid, required", "Digital, largely free", "Manuals and club lessons"],
        ["Theory", "Multiple choice, open-book standards", "Multiple choice", "Written papers, often worked answers"],
        ["Decompression", "RDP tables or computer", "Tables or computer", "MN90 tables and computer"],
      ] },

      { type: "h2", text: "What it changes for your exam" },
      { type: "ul", items: [
        "**Core theory is the same everywhere**: physics, physiology, decompression, equipment. The water doesn't care about your agency.",
        "**Standards are specific to each organisation**: ratios, depths per level, procedures, roles. That's the part to learn from your agency's documents, and often the trickiest.",
        "**The format differs**: a timed multiple-choice exam is prepared with lots of questions and mock exams; a written paper is prepared by writing out complete reasoning.",
        "**The tools differ**: MN90 tables in France, RDP at PADI, computers at SDI. Practise with the ones you'll have on the day.",
      ] },
      { type: "h2", text: "Can you switch agencies?" },
      { type: "p", text: "Yes, and it's very common among professionals: many instructors hold two or three cards. International agencies offer **crossovers** for instructors from other agencies, often over a few days, with an exam on their standards. The other way round, FFESSM and French law provide equivalences and bridges, sometimes with extra tests. Either way, it's mostly **the standards** you have to relearn: the theory travels with you." },
      { type: "p", text: "Okay Turtle keeps the two apart: a **core theory** bank shared by all agencies, and a **standards** part specific to yours. You choose your agency once, and your mock exam format follows." },
      { type: "cta", title: "Choose your agency", text: "Start free with core theory, then practise your organisation's standards." },
    ],
  },

  "recreational-vs-technical": {
    title: "Recreational or technical diving: where is the line?",
    excerpt: "Depth, required decompression, trimix, redundancy, rebreathers, tec agencies and the French exception: everything that separates recreational from technical diving, in detail.",
    category: "Diving",
    imageAlt: "A technical diver carrying several cylinders ascends along a line.",
    blocks: [
      { type: "p", text: "Tec diving is often pictured as “deeper diving”. True, but above all it's diving where **you can no longer go straight to the surface** if something goes wrong. Either a physical ceiling stops you (a wreck, a cave, ice), or a virtual one does: required decompression stops. Everything else follows: equipment, planning, training and mindset." },

      { type: "h2", text: "Recreational diving" },
      { type: "p", text: "In most international agencies (PADI, SSI, NAUI, SDI, RAID), recreational diving is defined by a few clear limits:" },
      { type: "ul", items: [
        "**40 metres maximum** (130 ft), usually 18 m for an entry-level diver, 30 m after the advanced course, and a deep specialty to go to 40 m;",
        "**no required decompression stops**: you stay within the no-stop limits of your table or computer, with a strongly recommended 3-minute safety stop around 5 m;",
        "**air or nitrox** up to about 40% oxygen, with a single gas for the whole dive;",
        "**direct access to the surface** at all times: if you run out of air, a controlled ascent or air sharing with your buddy is enough.",
      ] },
      { type: "p", text: "Problem management relies on the **buddy**: a single cylinder, an alternate air source, and a partner who can give you air." },

      { type: "h2", text: "Technical diving" },
      { type: "p", text: "Tec diving starts as soon as you cross one of these limits. Since going straight up is no longer an option, every vital item must be able to fail without endangering the dive. Hence five big differences." },
      { type: "h3", text: "1. Planned decompression" },
      { type: "p", text: "Stops are no longer a safety margin, they're required, sometimes for dozens of minutes. The dive is planned in advance with software (often based on the Bühlmann model with gradient factors), and each diver carries a written backup plan in case a gas is lost." },
      { type: "h3", text: "2. Several gases" },
      { type: "ul", items: [
        "**Bottom gas**: air, nitrox or trimix depending on depth.",
        "**Deco gases**, rich in oxygen, to speed up nitrogen off-gassing: for example EAN50 from 21 m and pure oxygen at 6 m (a PO2 close to 1.6 bar in both cases).",
        "**Trimix** (oxygen, helium, nitrogen) beyond 40 to 60 m: helium replaces part of the nitrogen, reducing **narcosis** and **gas density**, hence breathing effort. An equivalent narcotic depth (END) is calculated to choose the helium fraction.",
        "**Hypoxic mixes** (under 21% oxygen) for very deep dives, which aren't breathable at the surface: a travel gas is needed for the descent.",
      ] },
      { type: "h3", text: "3. Redundancy" },
      { type: "p", text: "A twinset with an isolation manifold or a **sidemount** setup (cylinders along your sides), two first stages, two computers, two backup lights, two cutting tools, a delayed surface marker buoy with a reel. **Stage cylinders** carry the deco gases. The rule: anything that can kill you if it fails must be doubled." },
      { type: "h3", text: "4. Gas management" },
      { type: "p", text: "In recreational diving, you watch your gauge and keep a 50-bar reserve. In tec, you calculate before the dive how much gas is needed to bring **two divers** back to the surface from the worst point, allowing for stress (higher consumption): that's **minimum gas** or “rock bottom”. In overhead environments (caves, wrecks), the **rule of thirds** often applies: a third in, a third out, a third for safety." },
      { type: "h3", text: "5. Overhead environments and rebreathers" },
      { type: "p", text: "Wreck penetration, caves, ice diving: each needs specific training (guidelines, lost-visibility and lost-line drills). A **rebreather** (closed circuit, CCR, or semi-closed) recycles exhaled gas, scrubs CO2 through a sorb canister and adds oxygen to keep a constant PO2: long dives, few bubbles, but a demanding machine you must master perfectly." },

      { type: "h2", text: "Tec agencies and courses" },
      { type: "table", head: ["Agency", "Typical path"], rows: [
        ["TDI", "Intro to Tech, Advanced Nitrox, Decompression Procedures, Extended Range, Trimix, Advanced Trimix"],
        ["PADI TecRec", "Tec 40, Tec 45, Tec 50, then Tec Trimix 65 and Tec Trimix"],
        ["GUE", "Fundamentals, then Tech 1 and Tech 2, with a standardised configuration for the whole team"],
        ["IANTD", "Technical nitrox, Normoxic Trimix, Trimix, rebreathers"],
        ["SSI, RAID", "Extended Range (XR) tracks and rebreathers"],
        ["FFESSM", "Nitrox, Advanced Nitrox, Elementary Trimix, Advanced Trimix, rebreathers"],
      ] },
      { type: "p", text: "At PADI, the numbers give the maximum depth: Tec 40 allows limited stops down to 40 m, Tec 45 and Tec 50 go further with deco gases. GUE stands out with a highly standardised approach (same equipment, same procedures, same gases for the whole team)." },

      { type: "h2", text: "In France, the line sits elsewhere" },
      { type: "p", text: "A frequent source of confusion. An FFESSM Level 3 diver may dive **autonomously to 60 metres on air** and do required decompression stops using the MN90 tables or a computer. A Level 2 goes to 40 m supervised. What would be tec diving in an international dive centre is part of the French “leisure” path." },
      { type: "ul", items: [
        "French law **caps air diving at 60 metres**. Beyond that, you need mixes, and therefore trimix qualifications.",
        "Mixed-gas diving (nitrox, trimix) has its own aptitudes and conditions in the Sports Code.",
        "Conversely, a diver trained by an international agency may find French dives quite committing: frequent stops, greater depths, colder water.",
      ] },
      { type: "tip", title: "For your exam", text: "Even at recreational level, questions on decompression, narcosis, oxygen toxicity and gas management come up every time. A Divemaster or dive leader must understand **why** the limits exist, not just know them: that's what lets them explain a briefing and react to the unexpected." },

      { type: "h2", text: "Should you aim for tec?" },
      { type: "p", text: "It's not a required step: many professionals spend their whole career in recreational diving, which is where most of the work is. But tec opens sites you can't reach otherwise, and it makes you a better diver: buoyancy, trim, stress management, planning. If you're thinking about it, the best preparation is solid theory (partial pressures, decompression, gas management): exactly what you work on while preparing your Divemaster or instructor exam." },
      { type: "cta", title: "Sharpen your decompression theory", text: "Run a quick review on decompression or physics: 6 questions, each one explained." },
    ],
  },

  "divemaster-and-equivalents": {
    title: "Divemaster, dive leader, guide de palanquée: the same job?",
    excerpt: "Prerequisites, privileges, assessments and expected theory for the first professional level, agency by agency: PADI, SSI, FFESSM, CMAS, BSAC, with the traps to avoid.",
    category: "Career",
    imageAlt: "Three divers in open water during a safety stop.",
    blocks: [
      { type: "p", text: "This is often when diving turns from hobby into project: you want to lead divers, assist instructors, maybe make it your job or work abroad. Every agency has a level for that. The names change, so do the privileges, but the core of the role stays the same: **take divers underwater and bring them back safely**." },
      { type: "table", head: ["Agency", "Dive leader level", "Next level"], rows: [
        ["PADI", "Divemaster", "Open Water Scuba Instructor"],
        ["SSI", "Dive Guide, then Divemaster", "Open Water Instructor"],
        ["NAUI, SDI, RAID", "Divemaster", "Instructor"],
        ["FFESSM, FSGT", "Guide de palanquée (Level 4)", "MF1"],
        ["CMAS", "Three Star Diver", "One Star Instructor"],
        ["BSAC", "Dive Leader", "Open Water Instructor"],
        ["LIFRAS / NELOS", "Plongeur 3 étoiles / 3*-duiker", "Moniteur / 1*-instructeur"],
        ["VDST", "DTSA***", "Tauchlehrer*"],
      ] },

      { type: "h2", text: "PADI Divemaster" },
      { type: "p", text: "PADI's first professional level, and the most widespread in the world." },
      { type: "ul", items: [
        "**Prerequisites**: 18 years old, Rescue Diver, first aid training (EFR) within the last 24 months, a medical statement, **40 logged dives** to start and **60** to certify.",
        "**Content**: theory (with a final exam), watermanship exercises (swim, float, rescue), skill demonstrations graded on a quality scale, practical workshops (site mapping, briefing, organising a search dive), and a period assisting instructors.",
        "**Privileges**: lead certified divers, assist an instructor during courses, run certain programmes (snorkelling, refreshers for certified divers), and with an extra rating, introduce people to scuba in a pool.",
        "**Status**: PADI professional member, with an annual fee to stay active.",
      ] },
      { type: "h2", text: "SSI Dive Guide and Divemaster" },
      { type: "p", text: "SSI splits the role into two steps. The **Dive Guide** learns to lead certified divers; the **Divemaster** adds assisting instructors and organising activities. Candidates also take rescue (Diver Stress & Rescue) and first aid (React Right) training. Like every SSI professional, a Divemaster works **tied to an SSI centre**." },
      { type: "h2", text: "FFESSM Guide de palanquée (Level 4)" },
      { type: "p", text: "A demanding level, considered one of the most complete among dive leader levels." },
      { type: "ul", items: [
        "**Prerequisites**: at least 17 on exam day (18 to lead dives), Level 3, the federation's first aid qualification (RIFAP), a licence and a medical certificate. Solid autonomous experience is strongly recommended.",
        "**Privileges**: lead a dive team on exploration dives to 40 m, and dive autonomously to 60 m. Combined with the Initiateur qualification, they can also teach in the shallow zone.",
        "**Assessments**: fitness (swim, breath-hold, manikin tow), leading a dive team, rescue, and **theory papers**: three written (desaturation; anatomy, physiology and diving pathophysiology; regulations) and one oral on equipment. Each paper is graded, and some can be eliminatory under the current rules.",
        "**Format**: often an exam run by the regional technical committee, after training in a club or on a course.",
      ] },
      { type: "h2", text: "BSAC Dive Leader and CMAS Three Star" },
      { type: "p", text: "At BSAC, the **Dive Leader** learns to organise and lead club dives, with a focus on planning and rescue. The **CMAS Three Star Diver** is, depending on the federation, an experienced diver able to lead; its exact content depends on the national federation issuing it." },

      { type: "h2", text: "What a dive leader does, everywhere" },
      { type: "ul", items: [
        "**Organise the dive**: choose the site and profile based on conditions and the divers' level, check equipment, give a clear briefing (profile, limits, signals, emergency procedures).",
        "**Lead the group**: manage speed, depth, everyone's gas, the ascent and the stop.",
        "**Keep everyone safe**: anticipate problems, spot a stressed diver before they panic, step in, rescue and organise evacuation.",
        "**Assist the instructor** during courses, in the pool and in open water, following their instructions and the standards.",
        "**Be a role model**: perfect buoyancy, respect for the environment, a professional attitude with customers.",
      ] },

      { type: "h2", text: "The theory expected of you" },
      { type: "p", text: "A dive leader must understand what happens in their divers' bodies and equipment, and be able to explain it in a briefing. Across agencies, you'll nearly always find:" },
      { type: "table", head: ["Topic", "Sample questions"], rows: [
        ["Physics", "Absolute pressure, volume of an ascending BCD, apparent weight, PO2 at a given depth"],
        ["Physiology", "Mechanism and prevention of DCS, lung over-expansion, narcosis, breathlessness"],
        ["Decompression", "Reading tables, repetitive dives, residual nitrogen, rapid ascent"],
        ["Equipment", "How a regulator works, freezing in cold water, maintenance, cylinder inspection"],
        ["Environment", "Currents, tides, hazardous marine life, protecting the environment"],
        ["Standards", "Ratios, maximum depths by level, your organisation's emergency procedures"],
      ] },
      { type: "tip", title: "The classic trap", text: "Many candidates are excellent in the water and neglect theory, thinking they'll cram it the last week. It's often the theory that delays certification, especially at FFESSM Level 4 where written papers weigh heavily. Start early, a little every day, and take mock exams." },

      { type: "h2", text: "What comes next?" },
      { type: "p", text: "The dive leader level opens the door to instructor training: IDC with PADI, ITC with SSI, MF1 or BPJEPS in France. The theory goes deeper, there are more calculations, and above all you'll have to **explain** it to others. Candidates who arrive with solid theory have a clear head to focus on teaching." },
      { type: "cta", title: "Prepare your dive leader exam", text: "Theory questions, timed mock exams and scores by topic, for Divemaster and its equivalents." },
    ],
  },

  "becoming-an-instructor": {
    title: "Becoming a dive instructor: the steps, agency by agency",
    excerpt: "IDC and IE with PADI, ITC with SSI, volunteer MF1 or state BPJEPS in France: prerequisites, course flow, assessments and career prospects for each route.",
    category: "Career",
    imageAlt: "An instructor supervises students at the surface during a scuba lesson.",
    blocks: [
      { type: "p", text: "Becoming an instructor means changing roles: you no longer dive just for yourself or to lead, you pass it on. So agencies assess two things at once: your command of diving and its theory, and your **ability to teach it** to beginners, in the water and in the classroom. Which route you choose depends mostly on where you want to work." },

      { type: "h2", text: "PADI: IDC then IE" },
      { type: "ul", items: [
        "**Prerequisites**: PADI Divemaster (or an equivalent dive leader level from another agency), certified diver for at least 6 months, 60 logged dives to start the IDC and **100 dives** to sit the IE, first aid instructor training, a medical statement.",
        "**The IDC (Instructor Development Course)**: usually one to two weeks, run by a Course Director. It covers PADI's philosophy and standards, presenting theory, teaching in confined and open water, risk management, marketing and sales.",
        "**The IE (Instructor Examination)**: two days, run by a PADI examiner independent of the centre that trained you. Assessments: a knowledge presentation, confined and open water teaching with problem solving, skill demonstrations, rescue, and **two written exams**: dive theory (physics, physiology, equipment, skills and environment, decompression) and standards, open book. You need 75% in each subject.",
        "**Afterwards**: Open Water Scuba Instructor (OWSI), then Specialty Instructor, **MSDT** (Master Scuba Diver Trainer, after five specialties and 25 certifications), IDC Staff Instructor, Master Instructor, Course Director.",
      ] },
      { type: "h2", text: "SSI: the ITC" },
      { type: "p", text: "The **ITC (Instructor Training Course)** is run by an SSI Instructor Trainer and ends with an evaluation. Prerequisites include SSI Divemaster (or equivalent), rescue and first aid training, and a minimum number of dives. The SSI instructor then teaches **on behalf of an SSI centre** they're affiliated with. Higher levels let you teach advanced courses and specialties, then train professionals." },
      { type: "h2", text: "NAUI, SDI, RAID" },
      { type: "p", text: "Each has its own path, often run as an intensive course lasting from a few days to a few weeks, with a final theory and practical exam. NAUI gives instructors a lot of teaching freedom; SDI teaches with a computer from the first course; RAID focuses on online training." },

      { type: "h2", text: "In France: two routes, volunteer or professional" },
      { type: "h3", text: "The volunteer federal route: Initiateur, MF1, MF2" },
      { type: "ul", items: [
        "**The Initiateur (E1, then E2 once also a Guide de palanquée)** is the first step: they teach in the shallow zone, often in the pool and at the start of courses.",
        "**The MF1 (Moniteur fédéral 1er degré, E3)** teaches to 40 m and can act as dive director. Usual prerequisites: 18 years old, Guide de palanquée, first aid (RIFAP), licence and medical certificate, plus a coastal boat licence for the exam. The Initiateur is not required, but it opens a lighter route.",
        "**How the MF1 works**: an initial course, then a **teaching internship** (often several months in a club, mentored by experienced instructors), and finally the exam. It assesses practical teaching (open water sessions), theory teaching (classroom lessons), regulations, dive organisation and equipment.",
        "**The MF2 (E4)** teaches to 60 m and trains future instructors.",
        "**An important limit**: MF1 and MF2 teach **as volunteers**. They can't be paid to teach.",
      ] },
      { type: "h3", text: "The professional route: BPJEPS and DEJEPS" },
      { type: "ul", items: [
        "**The BPJEPS** in scuba diving is the state diploma that lets you **teach for pay**. It generally corresponds to level E3. Training lasts several months, alternating between a training organisation and a host dive centre, with entry requirements (diving level, first aid, technical tests).",
        "**The DEJEPS** corresponds to level E4: teaching to 60 m, training instructors and technical management.",
        "**The DESJEPS** is the highest level, focused on expertise and management.",
        "MF1 holders often get exemptions when entering a BPJEPS: check with training organisations.",
      ] },
      { type: "tip", title: "Aiming for abroad or France?", text: "To work in a dive centre abroad, an international instructor certification (PADI, SSI…) is usually the most in demand. To work in France for pay, you need a state diploma or a recognised qualification. Many pros end up holding both." },

      { type: "h2", text: "What's expected in theory" },
      { type: "ul", items: [
        "**Deep understanding**, not recitation: a student will always ask the question you didn't see coming, and your credibility is at stake.",
        "**Calculate without hesitation**: pressure, volume, gas consumption, buoyancy, nitrox. At instructor level, calculations are longer and combine several laws.",
        "**Know the standards inside out**: ratios, maximum depths per level, conditions for skills, procedures. A standards mistake in real life puts your liability on the line.",
        "**Explain simply**: every idea should be teachable to a beginner in a few minutes, with a concrete example.",
        "**Regulations**, especially in France: aptitudes, privileges, the dive director's role, required emergency equipment.",
      ] },
      { type: "tip", title: "Standards, an exam of their own", text: "With several agencies, the standards exam is open book. That doesn't make it easy: if you don't know where to look, time runs out. Practise finding information fast, and know by heart the numbers that keep coming up." },

      { type: "h2", text: "How long should you prepare?" },
      { type: "p", text: "It depends on where you start. A working Divemaster who leads dives every day has the practice, but the theory may be dusty. Allow at least **three to four weeks of regular study** before the course: arriving with solid theory leaves your mind free for teaching, which is the real novelty of instructor training. For the MF1, theory preparation naturally spreads over the whole internship." },
      { type: "cta", title: "Arrive at instructor training with solid theory", text: "The Instructor plan also covers every Divemaster level. Start with the free questions." },
    ],
  },
};
