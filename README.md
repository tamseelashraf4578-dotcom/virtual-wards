# Virtual Wards

A clinical training simulator for health science students, built as a solo final project.

## a. What it does & the problem it solves

**Virtual Wards** is a browser-based simulation where the player takes on the role of a doctor treating patients in a virtual hospital. Instead of memorizing anatomy, physiology, and biochemistry facts in isolation (the way most students study), the player has to *apply* them together to reason through a real clinical case — the same way a real clinician would.

**The problem:** health science students often learn anatomy, physiology, and biochemistry as separate subjects and separate exams, and only meet them "combined" for the first time on real patients — which is stressful and high-stakes. Virtual Wards gives students a safe, repeatable space to practice connecting these subjects together, before it matters for real.

**Who it's for:** nursing, medical, and allied health students who want a low-stakes way to rehearse clinical reasoning and procedural knowledge (like identifying the correct site for a blood draw or IV line) outside of a real ward.

In the current build, the player works through an Emergency Medicine case: a trauma patient in suspected hypovolemic shock. They interview the patient (a live AI character), then work through three connected tasks — physiology, biochemistry, and a hands-on anatomy task — before getting personalized feedback from an AI clinical instructor that ties the whole case together.

## b. Live URL

🔗 **[Add your live Vercel URL here once deployed]**

Example: `https://virtual-wards.vercel.app`

## c. Features

- **Department & case selection** — a hospital-style menu (currently Emergency Medicine is live; Cardiology and General Ward are staged as "coming soon" to show the intended scope).
- **Live AI patient interview** — the player can ask the patient open-ended questions in a chat interface. The AI stays in character as a real (non-medically-trained) patient, revealing history and symptoms naturally rather than handing over a diagnosis.
- **Physiology reasoning task** — multiple-choice question requiring the player to interpret a vital sign pattern (tachycardia + hypotension) mechanistically, not just recall a definition.
- **Biochemistry interpretation task** — a real-style lab panel (Hb, Hct, WBC, platelets, lactate) with reference ranges and flags; the player has to interpret the pattern, not just spot one abnormal number.
- **Interactive anatomy task** — a clickable schematic diagram of the antecubital fossa where the player must identify the correct vessel (median cubital vein) for IV access, with wrong answers explained (including why hitting the brachial artery instead is a genuine clinical risk).
- **AI-generated instructor feedback** — after finishing all three tasks, an AI "clinical instructor" reviews the player's answers as a set and explains how physiology, biochemistry, and anatomy all point to the same underlying diagnosis, with a personalized study tip.
- **Live vitals monitor** — a persistent header styled like a hospital monitor, with an animated ECG trace and the patient's current HR / BP / SpO₂, which updates as the player moves through the case.
- **Scoring system** — points awarded per correct task, shown live in the monitor header.
- **No login required** — the whole experience runs client-side with no account needed, so anyone with the link can play immediately.

## d. The AI feature

Virtual Wards uses the **Gemini API** (`gemini-2.0-flash`) in two distinct roles, both called through a serverless function (`/api/chat.js`) so the API key is never exposed in the browser or the repo.

### 1. AI Patient
The AI plays the patient during the interview step. It is given a hidden case file (symptoms, vitals, history, and the intended diagnosis) that the player never sees directly, and is instructed to answer only the way a real, non-medical patient would — never naming a diagnosis or using clinical terminology.

**Exact system prompt used** (from `episodes.js`, `patientSystemPrompt`):

```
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
```

### 2. AI Clinical Instructor
After the player completes all three diagnostic tasks, their results (correct/incorrect per task) are sent to the AI, which writes personalized feedback tying the case together and explaining any mistakes.

**Exact system prompt used** (from `episodes.js`, `feedbackSystemPrompt`):

```
You are a clinical instructor giving feedback inside "Virtual Wards," an educational ER simulation for health science students. You will be given a JSON summary of the student's answers across three tasks (physiology, biochemistry, anatomy) for one patient case.

Write feedback that:
- Is 4–6 sentences total, in an encouraging but precise tone.
- Explicitly ties the three tasks together into one coherent clinical picture (why the physiology, labs, and anatomy choice all point to the same diagnosis: hypovolemic shock from suspected internal bleeding).
- For any incorrect answer, briefly explains the risk or misunderstanding, using correct terminology.
- Ends with one concrete study tip related to whatever the student got wrong (or, if all correct, one tip to deepen their understanding further).
- Never uses first-person AI language ("as an AI..."). Speak as a clinical instructor.
```

## e. Tools, services, and AI models used

- **AI model:** Google Gemini (`gemini-2.0-flash`) via the Gemini API, free tier
- **Frontend:** plain HTML, CSS, and vanilla JavaScript (no framework, no build step)
- **Backend:** a single Vercel serverless function (`api/chat.js`, Node.js) to keep the API key private
- **Hosting/deployment:** Vercel (free tier), connected directly to this GitHub repo
- **Version control:** GitHub
- **Design:** custom design system (no UI library) — see `style.css` for the token system
- **Built with help from:** Claude (Anthropic), used as a coding assistant during development

## f. Screenshots

> Add at least 3 screenshots here once the app is deployed and working. Suggestions:
> 1. The department/case selection screen
> 2. The AI patient interview mid-conversation
> 3. The anatomy click task with feedback shown
> 4. The final AI-generated instructor feedback screen

```
![Department selection](screenshots/1-department-select.png)
![Patient interview](screenshots/2-patient-interview.png)
![Anatomy task](screenshots/3-anatomy-task.png)
![Instructor feedback](screenshots/4-feedback.png)
```

## g. How to run this project

### Run it live (recommended)
Just open the live URL above — nothing to install.

### Run it locally
1. Clone or download this repository.
2. You need a way to serve the static files locally (opening `index.html` directly won't work because the AI feature needs a server route). The easiest way is the [Vercel CLI](https://vercel.com/docs/cli):
   ```
   npm install -g vercel
   vercel dev
   ```
3. Create a file called `.env` in the project root with:
   ```
   GEMINI_API_KEY=your_key_here
   ```
   Get a free key at [Google AI Studio](https://aistudio.google.com).
4. Open the local URL shown in your terminal (usually `http://localhost:3000`).

### Deploy your own copy
1. Push this repo to your own GitHub account (must be public).
2. Go to [vercel.com](https://vercel.com), sign in with GitHub, and import the repo.
3. In the Vercel project settings, add an Environment Variable:
   - Key: `GEMINI_API_KEY`
   - Value: your Gemini API key
4. Deploy. Vercel will give you a live `.vercel.app` URL.

---

*Built as a solo final project. The AI feature's prompts and case content in `js/episodes.js` were written specifically for this app.*
