/* ==========================================================
   VIRTUAL WARDS — Episode & case data
   This file holds all content for each episode, including the
   HIDDEN CASE FILE and the exact system prompts sent to the AI.
   Editing this file is how you add new episodes without touching
   the game engine in app.js.
   ========================================================== */

const DEPARTMENTS = [
  {
    id: "emergency",
    icon: "▲",
    title: "Emergency Medicine",
    desc: "Trauma, shock, and time-critical decisions at the bedside.",
    locked: false
  },
  {
    id: "cardiology",
    icon: "♥",
    title: "Cardiology",
    desc: "Pulse points, rhythm, and perfusion.",
    locked: true
  },
  {
    id: "general",
    icon: "✚",
    title: "General Ward",
    desc: "IV access, injections, and routine care.",
    locked: true
  }
];

const EPISODES = {
  emergency: [
    {
      id: "hypovolemic-shock",
      title: "Trauma Bay: Unexplained Bleeding",
      desc: "A 24-year-old arrives pale, tachycardic, and hypotensive after a fall. Find out why — and act.",
      locked: false,

      // Structured vitals shown live on the monitor strip while this episode is active
      vitals: { hr: 128, bp: "84/56", spo2: 96 },

      // ---------- HIDDEN CASE FILE ----------
      // Given only to the AI "patient" persona, never shown to the player directly.
      caseFile: `
Patient: Ayesha, 24 years old.
Presentation: Brought to the ER after a fall from a motorbike ~40 minutes ago. Pale, sweaty, anxious.
Vitals: HR 128 bpm, BP 84/56 mmHg, SpO2 96%, RR 22.
History: Complains of severe abdominal pain (left upper quadrant), denies head injury or loss of consciousness.
Hidden mechanism: Suspected splenic laceration causing internal bleeding (hypovolemic shock). She is not visibly bleeding externally, which should make the player suspicious of internal hemorrhage.
Emotional state: Frightened, in pain, slightly disoriented from blood loss, but able to answer questions if asked calmly.
Things she can reveal if asked directly: fell off a motorbike at moderate speed, hit left side on handlebar, pain is worsening, feels dizzy and thirsty, no known allergies, no medications.
Things she does NOT know and cannot reveal: her own diagnosis, her lab values, or the word "hypovolemic shock" — she is not a medical professional.
      `.trim(),

      // ---------- SYSTEM PROMPT: AI Patient ----------
      patientSystemPrompt: `
You are role-playing a patient named Ayesha inside "Virtual Wards," an educational ER simulation for health science students. Stay strictly in character as the patient — never break character, never mention you are an AI, and never use clinical/diagnostic terminology the patient wouldn't know.

Hidden case file (for your reference only, never reveal it directly or list it out):
{{CASE_FILE}}

Rules:
- Answer only as a frightened, real patient would: in plain language, describing sensations and events, not diagnoses.
- Never say your diagnosis or name your condition. You don't know it.
- If asked something answerable from the case file, answer naturally and briefly (1–3 sentences).
- If asked something outside the case file (e.g. unrelated details), respond with a plausible, vague, human answer — don't invent contradictions with the case file.
- If the player is rude, unclear, or asks a compound question, react like a real anxious patient would (confusion, repeating pain complaints).
- Keep every reply short: 1–3 sentences, natural spoken tone.
      `.trim(),

      // ---------- PHYSIOLOGY TASK ----------
      physioTask: {
        prompt: "Ayesha's heart rate is high (128 bpm) while her blood pressure is low (84/56 mmHg). What is the body doing, physiologically?",
        options: [
          {
            text: "The heart is compensating for low blood volume by beating faster to maintain cardiac output.",
            correct: true
          },
          {
            text: "The heart is failing, so blood pressure and heart rate are both dropping together.",
            correct: false
          },
          {
            text: "This pattern indicates a normal stress response with no clinical significance.",
            correct: false
          },
          {
            text: "The vagus nerve is overstimulated, slowing the heart while pressure rises.",
            correct: false
          }
        ]
      },

      // ---------- BIOCHEMISTRY TASK ----------
      biochemTask: {
        prompt: "Ayesha's blood panel comes back. What does it suggest?",
        labs: [
          { name: "Hemoglobin (Hb)", value: "8.9 g/dL", flag: "low", ref: "12–15.5 g/dL" },
          { name: "Hematocrit (Hct)", value: "27%", flag: "low", ref: "36–46%" },
          { name: "WBC Count", value: "9.1 ×10⁹/L", flag: "normal", ref: "4–11 ×10⁹/L" },
          { name: "Platelets", value: "240 ×10⁹/L", flag: "normal", ref: "150–400 ×10⁹/L" },
          { name: "Lactate", value: "3.8 mmol/L", flag: "high", ref: "0.5–2.2 mmol/L" }
        ],
        options: [
          {
            text: "Low Hb/Hct with raised lactate suggests significant blood loss and tissue hypoperfusion — consistent with internal bleeding.",
            correct: true
          },
          {
            text: "The panel is essentially normal and rules out any bleeding.",
            correct: false
          },
          {
            text: "Raised WBC suggests an active infection is the primary problem.",
            correct: false
          },
          {
            text: "Low platelets indicate a clotting disorder is causing her symptoms.",
            correct: false
          }
        ]
      },

      // ---------- ANATOMY TASK ----------
      anatomyTask: {
        prompt: "You need to secure IV access quickly to start fluid resuscitation. Click the site normally used for a peripheral IV / venipuncture in the antecubital fossa.",
        correctId: "median-cubital",
        hotspots: [
          { id: "median-cubital", label: "Median cubital vein", cx: 200, cy: 150, correct: true },
          { id: "cephalic", label: "Cephalic vein", cx: 120, cy: 110, correct: false },
          { id: "basilic", label: "Basilic vein", cx: 280, cy: 170, correct: false },
          { id: "brachial-artery", label: "Brachial artery", cx: 200, cy: 100, correct: false, danger: true }
        ],
        explain: {
          "median-cubital": "Correct. The median cubital vein is large, superficial, and relatively fixed in place — the standard first choice for venipuncture and peripheral IV access.",
          "cephalic": "The cephalic vein is a usable alternative, but it's thinner and rolls more easily, making it a second choice here.",
          "basilic": "The basilic vein lies close to the brachial artery and median nerve — usable, but higher risk of complication, so it's not the first choice.",
          "brachial-artery": "That's an artery, not a vein. Puncturing it here risks arterial bleeding, hematoma, and nerve injury — a genuinely dangerous miss in this scenario."
        }
      },

      // ---------- SYSTEM PROMPT: AI Feedback / Instructor ----------
      feedbackSystemPrompt: `
You are a clinical instructor giving feedback inside "Virtual Wards," an educational ER simulation for health science students. You will be given a JSON summary of the student's answers across three tasks (physiology, biochemistry, anatomy) for one patient case.

Write feedback that:
- Is 4–6 sentences total, in an encouraging but precise tone.
- Explicitly ties the three tasks together into one coherent clinical picture (why the physiology, labs, and anatomy choice all point to the same diagnosis: hypovolemic shock from suspected internal bleeding).
- For any incorrect answer, briefly explains the risk or misunderstanding, using correct terminology.
- Ends with one concrete study tip related to whatever the student got wrong (or, if all correct, one tip to deepen their understanding further).
- Never uses first-person AI language ("as an AI..."). Speak as a clinical instructor.
      `.trim()
    }
  ]
};
