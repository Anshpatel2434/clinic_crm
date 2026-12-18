// ---------------------------------------------------------------------------
// Demo data generator.
//
// This is not a pile of random rows. It *simulates* each enquiry moving
// forward through the clinic: it arrives from a channel, gets assigned to a
// caller, gets called (sometimes several times), goes to a counsellor, books
// an appointment, visits, and starts treatment — writing a real activity
// record at every step.
//
// Because the history is simulated rather than invented, every number in the
// product (contact rate, conversion, cost per treatment, caller leaderboards,
// drop-off) is computed from the same events and always agrees.
// ---------------------------------------------------------------------------

import {
  Activity,
  Ad,
  AdSet,
  Appointment,
  AuditEntry,
  Campaign,
  CounsellingRecord,
  Integration,
  Language,
  Lead,
  Source,
  Stage,
  User,
  WaMessage,
  CALL_OUTCOME_LABEL,
  CallOutcome,
  STAGE_LABEL,
  Cycle,
  CycleEvent,
  CycleOutcome,
  CycleStep,
  CycleType,
  Protocol,
  CYCLE_STEP_LABEL,
} from "./types";

// --- deterministic pseudo-random ------------------------------------------

function mulberry32(a: number) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SEED = 20260417;

class Rng {
  private r: () => number;
  constructor(seed: number) {
    this.r = mulberry32(seed);
  }
  next() {
    return this.r();
  }
  int(min: number, max: number) {
    return Math.floor(this.r() * (max - min + 1)) + min;
  }
  pick<T>(arr: readonly T[]): T {
    return arr[Math.floor(this.r() * arr.length)];
  }
  /** Weighted pick: pairs of [value, weight]. */
  weighted<T>(pairs: [T, number][]): T {
    const total = pairs.reduce((s, p) => s + p[1], 0);
    let x = this.r() * total;
    for (const [v, w] of pairs) {
      x -= w;
      if (x <= 0) return v;
    }
    return pairs[pairs.length - 1][0];
  }
  chance(p: number) {
    return this.r() < p;
  }
}

// --- date helpers ----------------------------------------------------------

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

const iso = (t: number) => new Date(t).toISOString();

/** Pull a timestamp into clinic hours (09:30–19:00), same or next day. */
function clinicHours(t: number, rng: Rng, max?: number): number {
  const d = new Date(t);
  const h = d.getHours();
  if (h < 9) d.setHours(9, rng.int(30, 59), 0, 0);
  else if (h >= 19) {
    d.setDate(d.getDate() + 1);
    d.setHours(rng.int(9, 11), rng.int(0, 59), 0, 0);
  }
  // keep Sundays light — push to Monday morning
  if (d.getDay() === 0) {
    d.setDate(d.getDate() + 1);
    d.setHours(rng.int(9, 11), rng.int(0, 59), 0, 0);
  }
  // Pass `max` for anything that has already happened. Nudging a time into
  // clinic hours moves it forward, and an evening timestamp lands tomorrow
  // morning — so the newest enquiries ended up dated in the future, sorting
  // above genuinely new ones and reading as "in 14 hours". Fall back to the
  // last clinic hours that have actually been and gone.
  if (max !== undefined && d.getTime() > max) {
    const back = new Date(max);
    if (back.getHours() < 10) {
      back.setDate(back.getDate() - 1);
      back.setHours(rng.int(15, 18), rng.int(0, 59), 0, 0);
    } else {
      back.setHours(rng.int(9, back.getHours() - 1), rng.int(0, 59), 0, 0);
    }
    return back.getTime();
  }
  return d.getTime();
}

// --- name pools ------------------------------------------------------------

const FIRST_F = [
  "Hetal", "Rupal", "Nidhi", "Krupa", "Dhara", "Foram", "Jinal", "Mittal",
  "Payal", "Riddhi", "Shreya", "Twinkle", "Urvi", "Vaishali", "Yesha", "Bhoomi",
  "Chaitali", "Darshana", "Ekta", "Falguni", "Gopi", "Harsha", "Ishita", "Jagruti",
  "Kinjal", "Leena", "Manisha", "Nehal", "Ojas", "Parul", "Rachna", "Sejal",
  "Trupti", "Unnati", "Vidhi", "Zarna", "Aarti", "Bhavna", "Charmi", "Devanshi",
  "Esha", "Grishma", "Hiral", "Isha", "Janki", "Khushbu", "Lopa", "Maitri",
  "Nisha", "Pooja", "Rinkal", "Sweta", "Tejal", "Vrunda", "Yami", "Ami",
  "Binal", "Dipti", "Freny", "Heena",
];

const FIRST_M = [
  "Jignesh", "Parth", "Nikunj", "Mehul", "Dhaval", "Ankit", "Bhavik", "Chirag",
  "Darshan", "Hardik", "Jatin", "Kalpesh", "Maulik", "Nirav", "Pratik", "Ravi",
  "Sagar", "Tushar", "Vimal", "Yash", "Alpesh", "Bharat", "Devang", "Gaurav",
  "Hemant", "Jaydeep", "Kunal", "Manan", "Nilesh", "Paresh",
];

const SURNAMES = [
  "Patel", "Shah", "Desai", "Mehta", "Joshi", "Trivedi", "Soni", "Parmar",
  "Thakkar", "Vyas", "Pandya", "Bhatt", "Chauhan", "Rathod", "Prajapati",
  "Modi", "Gandhi", "Dave", "Raval", "Solanki", "Makwana", "Chokshi", "Amin",
  "Kothari", "Nayak", "Oza", "Jani", "Suthar",
];

const CITIES: [string, number][] = [
  ["Ahmedabad", 46], ["Gandhinagar", 12], ["Surat", 9], ["Vadodara", 8],
  ["Rajkot", 6], ["Mehsana", 5], ["Anand", 4], ["Nadiad", 3], ["Bhavnagar", 3],
  ["Himatnagar", 2], ["Palanpur", 2],
];

// --- staff -----------------------------------------------------------------

export const USERS: User[] = [
  { id: "u-admin", name: "Dr. Khushi Shah", role: "admin", title: "Director", initials: "KS", tone: "bg-brand-600", languages: ["Gujarati", "Hindi", "English"], active: true },
  { id: "u-mgr", name: "Rakesh Mehta", role: "manager", title: "Centre Manager", initials: "RM", tone: "bg-ink", languages: ["Gujarati", "Hindi", "English"], active: true },
  { id: "u-call-1", name: "Priya Shah", role: "caller", title: "Patient Advisor", initials: "PS", tone: "bg-brand-800", languages: ["Gujarati", "Hindi"], shift: "Morning · 9:30–18:30", active: true },
  { id: "u-call-2", name: "Anjali Patel", role: "caller", title: "Patient Advisor", initials: "AP", tone: "bg-ink-muted", languages: ["Gujarati", "English"], shift: "Morning · 9:30–18:30", active: true },
  { id: "u-call-3", name: "Kiran Joshi", role: "caller", title: "Patient Advisor", initials: "KJ", tone: "bg-brand-500", languages: ["Hindi", "English"], shift: "Afternoon · 12:00–21:00", active: true },
  { id: "u-couns-1", name: "Dr. Meera Desai", role: "counsellor", title: "Fertility Counsellor", initials: "MD", tone: "bg-brand-900", languages: ["Gujarati", "Hindi", "English"], active: true },
  { id: "u-couns-2", name: "Neha Trivedi", role: "counsellor", title: "Fertility Counsellor", initials: "NT", tone: "bg-brand-700", languages: ["Gujarati", "English"], active: true },
  { id: "u-front", name: "Hiral Soni", role: "frontdesk", title: "Front Desk", initials: "HS", tone: "bg-brand-600", languages: ["Gujarati", "Hindi"], active: true },
];

export const CALLERS = USERS.filter((u) => u.role === "caller");
export const COUNSELLORS = USERS.filter((u) => u.role === "counsellor");

const DOCTORS = ["Dr. Khushi Shah", "Dr. Ananya Rao", "Dr. Nikhil Varma"];

// --- Meta campaign structure ----------------------------------------------

export const CAMPAIGNS: Campaign[] = [
  { id: "cmp-1", name: "IVF Awareness — Ahmedabad", platform: "Facebook", status: "Active", startedAt: "" },
  { id: "cmp-2", name: "Free Fertility Consultation", platform: "Facebook", status: "Active", startedAt: "" },
  { id: "cmp-3", name: "IVF Success Stories — Gujarat", platform: "Instagram", status: "Active", startedAt: "" },
  { id: "cmp-4", name: "IUI & Fertility Check-up", platform: "Facebook", status: "Active", startedAt: "" },
  { id: "cmp-5", name: "Male Infertility Awareness", platform: "Facebook", status: "Paused", startedAt: "" },
  { id: "cmp-6", name: "Reels — Journey to Parenthood", platform: "Instagram", status: "Active", startedAt: "" },
];

export const AD_SETS: AdSet[] = [
  { id: "as-1a", campaignId: "cmp-1", name: "Women 28–38 · Ahmedabad 25km" },
  { id: "as-1b", campaignId: "cmp-1", name: "Women 30–42 · Gujarat wide" },
  { id: "as-2a", campaignId: "cmp-2", name: "Lead form · Gujarati creative" },
  { id: "as-2b", campaignId: "cmp-2", name: "Lead form · Hindi creative" },
  { id: "as-3a", campaignId: "cmp-3", name: "Testimonial reels · 25–40" },
  { id: "as-4a", campaignId: "cmp-4", name: "Check-up offer · Ahmedabad" },
  { id: "as-5a", campaignId: "cmp-5", name: "Men 30–45 · Gujarat" },
  { id: "as-6a", campaignId: "cmp-6", name: "Reels retargeting · warm" },
];

export const ADS: Ad[] = [
  { id: "ad-1", adSetId: "as-1a", name: "Carousel — Our IVF process", spend: 41200 },
  { id: "ad-2", adSetId: "as-1a", name: "Video — Dr. Khushi explains IVF", spend: 27800 },
  { id: "ad-3", adSetId: "as-1b", name: "Image — Book a consultation", spend: 19400 },
  { id: "ad-4", adSetId: "as-2a", name: "Lead form — Free consultation (Guj)", spend: 56300 },
  { id: "ad-5", adSetId: "as-2b", name: "Lead form — Free consultation (Hin)", spend: 38500 },
  { id: "ad-6", adSetId: "as-3a", name: "Reel — Priya & Jignesh's story", spend: 33100 },
  { id: "ad-7", adSetId: "as-3a", name: "Reel — Twins after 6 years", spend: 18200 },
  { id: "ad-8", adSetId: "as-4a", name: "Image — ₹999 fertility check-up", spend: 37100 },
  { id: "ad-9", adSetId: "as-5a", name: "Video — Male factor is common", spend: 29600 },
  { id: "ad-10", adSetId: "as-6a", name: "Reel — Journey to parenthood", spend: 22900 },
];

// --- call & message script fragments --------------------------------------

const CALL_NOTES: Record<CallOutcome, string[]> = {
  connected: [
    "Explained the first consultation and what it covers. Keen to come in.",
    "Wants to come with husband. Asked for a Saturday slot.",
    "Already had two IUI cycles elsewhere. Wants a second opinion.",
    "Asked about total cost. Explained package range, sending details on WhatsApp.",
    "Trying for 3 years. Reports are with a previous clinic, will bring them.",
    "Wants to speak to the counsellor first before deciding.",
    "Comfortable in Gujarati. Explained the process, she sounded reassured.",
    "Asked whether EMI is available. Said we will discuss at the consultation.",
  ],
  no_answer: ["Rang out. Will try again in the evening.", "No answer. Second attempt today.", "Rang out — trying tomorrow morning."],
  busy: ["Line engaged. Trying again shortly.", "Busy tone, will retry after lunch."],
  switched_off: ["Phone switched off.", "Switched off — sent a WhatsApp instead."],
  wrong_number: ["Number belongs to someone else.", "Wrong number — no such person."],
  callback: [
    "At work, asked to call after 7pm.",
    "Travelling this week, asked to call on Monday.",
    "Asked to call back when husband is with her.",
  ],
  not_interested: [
    "Said they have decided against treatment for now.",
    "Already started treatment at another clinic.",
    "Only wanted the cost, not going ahead.",
  ],
};

const COUNS_NOTES = [
  "Couple has been trying for over two years. Both open to IVF, main concern is cost.",
  "Previous IUI failed twice. Explained why IVF has a better chance in her case.",
  "She is ready, husband needs convincing. Suggested both attend the consultation.",
  "Reports from another centre reviewed. Advised a fresh AMH test.",
  "Wants to start after Diwali. Noted to follow up in the first week of November.",
  "Very anxious about the process. Spent time on what each step involves.",
  "Budget is tight. Explained the package options and what is included.",
  "Both partners on board and ready to begin this cycle.",
];

const WA_PATIENT_OPENERS = [
  "Hello, I saw your ad on Facebook. I want information about IVF.",
  "Hi, what is the cost of IVF treatment at your centre?",
  "Namaste, mujhe appointment lena hai",
  "Hello, do you do IUI also?",
  "Hi, I want to book a consultation with doctor",
  "Kem cho, IVF mate consultation nu charge ketlu che?",
  "Hello, I have reports from another hospital. Can doctor see them?",
  "Hi, which days is the doctor available?",
];

const WA_BOT_REPLIES = [
  "Namaste 🙏 Thank you for contacting Khushhi IVF. I can help you with treatment information and appointments. May I know your name?",
  "Our first consultation is ₹1,000 and includes a full discussion with the doctor about your history and options. Would you like me to check available slots?",
  "Yes, we offer IUI, IVF, ICSI and fertility check-ups. Our counsellor can explain which is right for you. Shall I book a consultation?",
  "The doctor is available Monday to Saturday, 10:00 AM to 6:00 PM. Which day suits you best?",
];

const WA_PATIENT_FOLLOWUPS = [
  "Is EMI available for the treatment?",
  "My husband wants to know the success rate at your centre",
  "Can we come on Sunday instead?",
  "Mane Gujarati ma samjavo please",
  "I have PCOS, will IVF still work for me?",
  "Doctor ne mari reports batavi sakay?",
  "How many days will the whole process take?",
  "Please send me the address again",
  "Kya pehle koi test karana padega?",
  "We are coming from Rajkot, is one visit enough?",
];

const WA_STAFF_REPLIES = [
  "Hi, this is Priya from Khushhi IVF. I'm taking over from here. Can I call you now to explain properly?",
  "I've booked you for Saturday 11:30 AM with Dr. Khushi. Please bring any previous reports.",
  "Sending you the consultation details. Our clinic is on the 5th floor, Soham Pristine, Thaltej.",
  "No problem at all — take your time. I'll check back with you next week.",
];

// ---------------------------------------------------------------------------

export interface SeedData {
  users: User[];
  leads: Lead[];
  activities: Activity[];
  appointments: Appointment[];
  counselling: CounsellingRecord[];
  messages: WaMessage[];
  cycles: Cycle[];
  cycleEvents: CycleEvent[];
  campaigns: Campaign[];
  adSets: AdSet[];
  ads: Ad[];
  integrations: Integration[];
  audit: AuditEntry[];
  now: number;
}

/**
 * The clock the demo data is built around.
 *
 * Every record is placed relative to "now", so a seed built a few minutes
 * later is not the same seed: a timestamp slips past a clinic-hours clamp,
 * a cycle crosses the line that decides whether it has finished, and the
 * counts move with it. On screen that showed up as the success rate for an
 * age band jumping between page loads, which is the one number in here
 * nobody should ever see change by itself. So the data is anchored to the
 * top of the hour. Relative times ("2 hours ago") are still worked out
 * against the real clock, so nothing reads as stale; only the shape of the
 * data holds still.
 */
const anchor = (nowMs: number) => Math.floor(nowMs / 3_600_000) * 3_600_000;

export function buildSeed(nowMs: number): SeedData {
  const rng = new Rng(SEED);
  const now = anchor(nowMs);

  const leads: Lead[] = [];
  const activities: Activity[] = [];
  const appointments: Appointment[] = [];
  const counselling: CounsellingRecord[] = [];
  const messages: WaMessage[] = [];
  const audit: AuditEntry[] = [];

  let seq = 0;
  const id = (p: string) => `${p}-${(++seq).toString(36)}`;

  const act = (a: Omit<Activity, "id">) => {
    const row: Activity = { id: id("act"), ...a };
    activities.push(row);
    return row;
  };

  let mrdCounter = 1040;
  let callerCursor = 0;

  const TOTAL = 296;

  for (let i = 0; i < TOTAL; i++) {
    // Roughly five and a half months of history, arriving a little more
    // heavily lately as the clinic put more behind its campaigns.
    const ageDays = rng.weighted<number>([
      [rng.int(0, 6), 14],
      [rng.int(7, 20), 16],
      [rng.int(21, 45), 20],
      [rng.int(46, 80), 20],
      [rng.int(81, 120), 17],
      [rng.int(121, 165), 13],
    ]);
    const createdAt = clinicHours(
      now - ageDays * DAY - rng.int(0, 8) * HOUR - rng.int(0, 59) * MIN,
      rng,
      now
    );

    const source = rng.weighted<Source>([
      ["meta", 56], ["whatsapp", 18], ["website", 13], ["phone", 8], ["walkin", 5],
    ]);

    let campaignId: string | undefined;
    let adSetId: string | undefined;
    let adId: string | undefined;
    if (source === "meta") {
      const ad = rng.weighted<Ad>([
        [ADS[0], 14], [ADS[1], 10], [ADS[2], 7], [ADS[3], 20], [ADS[4], 13],
        [ADS[5], 12], [ADS[6], 6], [ADS[7], 11], [ADS[8], 5], [ADS[9], 8],
      ]);
      adId = ad.id;
      adSetId = ad.adSetId;
      campaignId = AD_SETS.find((s) => s.id === ad.adSetId)!.campaignId;
    }

    const surname = rng.pick(SURNAMES);
    const name = `${rng.pick(FIRST_F)} ${surname}`;
    const partnerName = `${rng.pick(FIRST_M)} ${surname}`;
    const language = rng.weighted<Language>([["Gujarati", 55], ["Hindi", 30], ["English", 15]]);
    const city = rng.weighted<string>(CITIES.map(([c, w]) => [c, w] as [string, number]));
    const age = rng.int(26, 42);

    // Where this enquiry has got to depends mostly on how long we've had it.
    let stage: Stage;
    if (ageDays <= 1) {
      stage = rng.weighted<Stage>([["new", 70], ["followup", 30]]);
    } else if (ageDays <= 4) {
      stage = rng.weighted<Stage>([["new", 14], ["followup", 56], ["counselling", 22], ["lost", 8]]);
    } else if (ageDays <= 12) {
      stage = rng.weighted<Stage>([["followup", 40], ["counselling", 22], ["appointment", 14], ["visited", 5], ["lost", 19]]);
    } else if (ageDays <= 35) {
      stage = rng.weighted<Stage>([["followup", 18], ["counselling", 16], ["appointment", 14], ["visited", 14], ["treatment", 10], ["lost", 28]]);
    } else if (ageDays <= 90) {
      stage = rng.weighted<Stage>([["followup", 8], ["counselling", 9], ["appointment", 10], ["visited", 14], ["treatment", 22], ["lost", 37]]);
    } else {
      // IVF is a long, expensive decision. Most enquiries never become
      // patients, and the demo should not pretend otherwise.
      stage = rng.weighted<Stage>([["followup", 4], ["counselling", 5], ["appointment", 6], ["visited", 13], ["treatment", 27], ["lost", 45]]);
    }

    const lead: Lead = {
      id: id("lead"),
      name,
      partnerName,
      phone: `+91 ${rng.int(70, 99)}${rng.int(100, 999)} ${rng.int(10000, 99999)}`,
      email: rng.chance(0.42) ? `${name.split(" ")[0].toLowerCase()}.${surname.toLowerCase()}@gmail.com` : undefined,
      age,
      partnerAge: age + rng.int(0, 6),
      dob: iso(now - (age * 365 + rng.int(0, 364)) * DAY).slice(0, 10),
      city,
      language,
      source,
      campaignId,
      adSetId,
      adId,
      createdAt: iso(createdAt),
      stage,
      stageChangedAt: iso(createdAt),
      consentWhatsapp: source === "whatsapp" ? true : rng.chance(0.82),
    };

    // ---- the journey ------------------------------------------------------
    let t = createdAt;

    act({
      leadId: lead.id,
      kind: "lead_created",
      at: iso(t),
      summary:
        source === "meta"
          ? `Enquiry came in from the Facebook/Instagram ad "${ADS.find((a) => a.id === adId)!.name}"`
          : source === "whatsapp"
          ? "Enquiry started on WhatsApp"
          : source === "website"
          ? "Enquiry submitted through the website form"
          : source === "phone"
          ? "Patient called the clinic"
          : "Patient walked into the clinic",
    });

    const reachedBeyondNew = stage !== "new";

    // assignment — the proposal assigns every new lead by rule, round robin
    {
      const caller = CALLERS[callerCursor++ % CALLERS.length];
      lead.callerId = caller.id;
      t = clinicHours(t + rng.int(4, 90) * MIN, rng, now);
      act({
        leadId: lead.id,
        kind: "assigned",
        at: iso(t),
        userId: "u-mgr",
        summary: `Given to ${caller.name} to call`,
        detail: "Assigned automatically — round robin",
      });
    }

    const callerName = lead.callerId ? USERS.find((u) => u.id === lead.callerId)!.name : "";

    // calls
    if (reachedBeyondNew) {
      const willConvert = ["counselling", "appointment", "visited", "treatment"].includes(stage);
      const attempts = willConvert ? rng.int(1, 3) : stage === "lost" ? rng.int(2, 5) : rng.int(1, 4);
      let connected = false;

      let logged = 0;
      for (let c = 0; c < attempts; c++) {
        // The first attempt follows soon after the lead is handed over;
        // later attempts are spread over the following days.
        t = clinicHours(t + (c === 0 ? rng.int(12, 150) * MIN : rng.int(2, 26) * HOUR), rng, now);
        if (t > now) {
          // Never leave an enquiry past "new" with no call on its record.
          if (logged > 0) break;
          t = now - rng.int(12, 200) * MIN;
        }
        const last = c === attempts - 1;
        let outcome: CallOutcome;
        if (last && willConvert) outcome = "connected";
        else if (last && stage === "lost") outcome = rng.weighted<CallOutcome>([["not_interested", 60], ["no_answer", 25], ["wrong_number", 15]]);
        else outcome = rng.weighted<CallOutcome>([["no_answer", 30], ["busy", 12], ["switched_off", 10], ["callback", 20], ["connected", 28]]);

        if (outcome === "connected") connected = true;
        const dur = outcome === "connected" ? rng.int(95, 480) : rng.int(8, 35);

        act({
          leadId: lead.id,
          kind: "call",
          at: iso(t),
          userId: lead.callerId,
          outcome,
          durationSec: dur,
          summary: `${callerName} called — ${CALL_OUTCOME_LABEL[outcome].toLowerCase()}`,
          detail: rng.pick(CALL_NOTES[outcome]),
        });
        logged++;
        if (connected) lead.lastContactAt = iso(t);
      }
      if (!lead.lastContactAt && activities.some((a) => a.leadId === lead.id && a.kind === "call")) {
        lead.lastContactAt = undefined;
      }

      if (stage !== "followup") {
        act({ leadId: lead.id, kind: "stage_change", at: iso(t), userId: lead.callerId, fromStage: "new", toStage: "followup", summary: `Moved to ${STAGE_LABEL.followup}` });
      }
    }

    // counselling
    const reachedCounselling = ["counselling", "appointment", "visited", "treatment"].includes(stage);
    if (reachedCounselling) {
      const couns = COUNSELLORS[rng.int(0, COUNSELLORS.length - 1)];
      lead.counsellorId = couns.id;
      t = clinicHours(t + rng.int(6, 60) * HOUR, rng, now);
      if (t < now) {
        const rec: CounsellingRecord = {
          leadId: lead.id,
          at: iso(t),
          counsellorId: couns.id,
          treatmentInterest: rng.weighted([["IVF", 48], ["IUI", 18], ["Not sure yet", 16], ["Fertility check-up", 12], ["ICSI", 6]]),
          tryingSince: rng.weighted([["Under 1 year", 12], ["1–2 years", 34], ["2–4 years", 36], ["More than 4 years", 18]]),
          priorTreatment: rng.weighted([["None", 44], ["Medication only", 20], ["IUI elsewhere", 24], ["IVF elsewhere", 12]]),
          budgetBand: rng.weighted([["Under ₹1.5L", 10], ["₹1.5L – ₹3L", 34], ["₹3L – ₹5L", 28], ["Above ₹5L", 8], ["Not discussed", 20]]),
          readiness: rng.weighted([["Ready to start", 30], ["Within 3 months", 34], ["Just exploring", 22], ["Waiting on partner", 14]]),
          partnerInvolved: rng.chance(0.68),
          notes: rng.pick(COUNS_NOTES),
          outcome: stage === "counselling" ? rng.weighted([["Needs more time", 55], ["Book appointment", 30], ["Refer to doctor", 15]]) : "Book appointment",
        };
        counselling.push(rec);
        act({ leadId: lead.id, kind: "counselling", at: iso(t), userId: couns.id, summary: `${couns.name} completed pre-counselling`, detail: rec.notes });
        act({ leadId: lead.id, kind: "stage_change", at: iso(t), userId: couns.id, fromStage: "followup", toStage: "counselling", summary: `Moved to ${STAGE_LABEL.counselling}` });
        lead.lastContactAt = iso(t);
      }
    }

    // appointment
    const reachedAppt = ["appointment", "visited", "treatment"].includes(stage);
    if (reachedAppt) {
      lead.mrd = `KIV-${++mrdCounter}`;
      const booked = clinicHours(t + rng.int(4, 30) * HOUR, rng, now);
      const apptAt = clinicHours(booked + rng.int(1, 9) * DAY, rng);
      const status =
        stage === "appointment"
          ? apptAt > now
            ? rng.weighted<"booked" | "confirmed">([["confirmed", 65], ["booked", 35]])
            : "no_show"
          : "visited";

      const appt: Appointment = {
        id: id("appt"),
        leadId: lead.id,
        at: iso(apptAt),
        kind: rng.weighted([["First consultation", 70], ["Follow-up consultation", 16], ["Scan", 9], ["Report review", 5]]),
        doctor: rng.pick(DOCTORS),
        status,
        createdBy: lead.counsellorId ?? lead.callerId ?? "u-front",
      };
      appointments.push(appt);

      act({ leadId: lead.id, kind: "appointment", at: iso(booked), userId: appt.createdBy, summary: `Appointment booked for ${fmtShort(apptAt)} with ${appt.doctor}` });
      act({ leadId: lead.id, kind: "stage_change", at: iso(booked), userId: appt.createdBy, fromStage: "counselling", toStage: "appointment", summary: `Moved to ${STAGE_LABEL.appointment}` });

      if (lead.consentWhatsapp) {
        messages.push({
          id: id("wa"),
          leadId: lead.id,
          at: iso(booked + 2 * MIN),
          direction: "out",
          author: "bot",
          text: `Your appointment at Khushhi IVF is confirmed for ${fmtShort(apptAt)} with ${appt.doctor}. Address: 5th Floor, Soham Pristine, Opp. Sindhu Bhavan Road, Thaltej, Ahmedabad. Reply 1 to confirm, 2 to reschedule.`,
          templateName: "appointment_confirmation",
        });
      }

      if (status === "visited") {
        t = apptAt + rng.int(1, 3) * HOUR;
        act({ leadId: lead.id, kind: "appointment_status", at: iso(t), userId: "u-front", summary: "Marked as arrived at the front desk" });
        act({ leadId: lead.id, kind: "stage_change", at: iso(t), userId: "u-front", fromStage: "appointment", toStage: "visited", summary: `Moved to ${STAGE_LABEL.visited}` });
        lead.lastContactAt = iso(t);
      } else if (status === "no_show") {
        t = apptAt + 3 * HOUR;
        act({ leadId: lead.id, kind: "appointment_status", at: iso(t), userId: "u-front", summary: "Did not come for the appointment" });
      } else {
        t = booked;
      }
    }

    // treatment
    if (stage === "treatment") {
      t = clinicHours(t + rng.int(2, 16) * DAY, rng, now);
      if (t > now) t = now - rng.int(1, 5) * DAY;
      act({ leadId: lead.id, kind: "stage_change", at: iso(t), userId: "u-admin", fromStage: "visited", toStage: "treatment", summary: `Moved to ${STAGE_LABEL.treatment}`, detail: "Treatment plan agreed and started" });
      lead.lastContactAt = iso(t);
    }

    // lost
    if (stage === "lost") {
      const reasons = ["cost", "other_clinic", "postponed", "partner", "unreachable", "distance"];
      lead.lostReason = rng.weighted<string>([["cost", 28], ["other_clinic", 20], ["postponed", 18], ["partner", 12], ["unreachable", 16], ["distance", 6]]);
      void reasons;
      t = clinicHours(t + rng.int(2, 20) * HOUR, rng, now);
      if (t > now) t = now - rng.int(1, 3) * DAY;
      act({ leadId: lead.id, kind: "stage_change", at: iso(t), userId: lead.callerId, fromStage: "followup", toStage: "lost", summary: "Closed — not proceeding" });
    }

    lead.stageChangedAt = iso(Math.min(t, now));

    // next follow-up for anyone still being worked
    if (["new", "followup", "counselling", "appointment"].includes(stage)) {
      const offset = rng.weighted<number>([[-2 * DAY, 14], [-6 * HOUR, 12], [4 * HOUR, 22], [1 * DAY, 28], [3 * DAY, 24]]);
      // Clamp into the past no further than the enquiry itself.
      const due = Math.max(now + offset, createdAt + 2 * HOUR);
      lead.nextFollowUpAt = iso(clinicHours(due, rng));
    }

    leads.push(lead);
  }

  // ---- today's clinic list ------------------------------------------------
  // A clinic always has a day's list, so pull some of the booked appointments
  // onto today and set their status from the time of day. Everything the
  // appointment touches — the booking note, the WhatsApp confirmation, the
  // patient's stage — is moved with it, so the record stays truthful.
  {
    const SLOT_MINUTES = [600, 630, 660, 690, 720, 900, 930, 960, 1020, 1050];
    const midnight = new Date(now).setHours(0, 0, 0, 0);
    const movable = leads.filter(
      (l) => (l.stage === "appointment" || l.stage === "visited") && appointments.some((a) => a.leadId === l.id)
    );

    SLOT_MINUTES.forEach((mins, i) => {
      const lead = movable[i];
      if (!lead) return;
      const appt = appointments.filter((a) => a.leadId === lead.id).sort((a, b) => +new Date(b.at) - +new Date(a.at))[0];
      if (!appt) return;

      const at = midnight + mins * MIN;
      const past = at < now;
      appt.at = iso(at);
      appt.status = past ? (i % 5 === 3 ? "no_show" : "visited") : i % 3 === 0 ? "booked" : "confirmed";

      lead.stage = appt.status === "visited" ? "visited" : "appointment";
      // Only a visit that has actually happened changes when the stage moved;
      // a booking made last week stays dated last week.
      if (appt.status === "visited") {
        lead.stageChangedAt = iso(at);
        lead.lastContactAt = iso(at);
      }

      const bookingAct = activities.find((a) => a.leadId === lead.id && a.kind === "appointment");
      if (bookingAct) bookingAct.summary = `Appointment booked for ${fmtShort(at)} with ${appt.doctor}`;

      const confirm = messages.find((m) => m.leadId === lead.id && m.templateName === "appointment_confirmation");
      if (confirm) {
        confirm.text = `Your appointment at Khushhi IVF is confirmed for ${fmtShort(at)} with ${appt.doctor}. Address: 5th Floor, Soham Pristine, Opp. Sindhu Bhavan Road, Thaltej, Ahmedabad. Reply 1 to confirm, 2 to reschedule.`;
      }
    });

    // And a handful for tomorrow, so the day view is worth clicking through.
    [600, 660, 930, 1020].forEach((mins, i) => {
      const lead = movable[SLOT_MINUTES.length + i];
      if (!lead) return;
      const appt = appointments.filter((a) => a.leadId === lead.id).sort((a, b) => +new Date(b.at) - +new Date(a.at))[0];
      if (!appt) return;
      const at = midnight + DAY + mins * MIN;
      appt.at = iso(at);
      appt.status = i % 2 === 0 ? "confirmed" : "booked";
      lead.stage = "appointment";
      const bookingAct = activities.find((a) => a.leadId === lead.id && a.kind === "appointment");
      if (bookingAct) bookingAct.summary = `Appointment booked for ${fmtShort(at)} with ${appt.doctor}`;
    });
  }

  // ---- WhatsApp threads ---------------------------------------------------
  // Give a realistic slice of leads a conversation, weighted to recent ones.
  const waCandidates = leads
    .filter((l) => l.consentWhatsapp)
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
    .slice(0, 34);

  for (const lead of waCandidates) {
    const start = +new Date(lead.createdAt) + rng.int(5, 240) * MIN;
    if (start > now) continue;
    const afterHours = rng.chance(0.4);
    let mt = afterHours ? new Date(start).setHours(rng.int(21, 23), rng.int(0, 59)) : start;
    if (mt > now) mt = start;

    messages.push({ id: id("wa"), leadId: lead.id, at: iso(mt), direction: "in", author: "patient", text: rng.pick(WA_PATIENT_OPENERS) });
    mt += rng.int(20, 90) * 1000;
    messages.push({ id: id("wa"), leadId: lead.id, at: iso(mt), direction: "out", author: "bot", text: WA_BOT_REPLIES[0] });
    mt += rng.int(1, 6) * MIN;
    messages.push({ id: id("wa"), leadId: lead.id, at: iso(mt), direction: "in", author: "patient", text: `${lead.name.split(" ")[0]}` });
    mt += rng.int(20, 60) * 1000;
    messages.push({ id: id("wa"), leadId: lead.id, at: iso(mt), direction: "out", author: "bot", text: rng.pick(WA_BOT_REPLIES.slice(1)) });

    const handedOver = rng.chance(0.6);
    if (handedOver) {
      mt += rng.int(2, 25) * MIN;
      messages.push({ id: id("wa"), leadId: lead.id, at: iso(mt), direction: "in", author: "patient", text: rng.pick(["Yes please", "Can I talk to someone?", "Ha, batao", "Okay, what are the timings?", "Please call me"]) });
      mt += rng.int(3, 40) * MIN;
      const staff = lead.callerId ? USERS.find((u) => u.id === lead.callerId)! : CALLERS[0];
      messages.push({ id: id("wa"), leadId: lead.id, at: iso(Math.min(mt, now)), direction: "out", author: "staff", userId: staff.id, text: rng.pick(WA_STAFF_REPLIES) });
    }

    // A real shared inbox always has people waiting on a reply — either a
    // question the bot could not answer, or a follow-up after a staff reply.
    if (rng.chance(handedOver ? 0.42 : 0.55)) {
      mt += rng.int(5, 90) * MIN;
      if (mt > now) mt = now - rng.int(4, 180) * MIN;
      messages.push({
        id: id("wa"),
        leadId: lead.id,
        at: iso(mt),
        direction: "in",
        author: "patient",
        text: rng.pick(WA_PATIENT_FOLLOWUPS),
      });
    }
  }

  // ---- patients from before the CRM ---------------------------------------
  //
  // The clinic did not open on the day this software did. Without the years
  // of treatment that came before, the outcome report would read zero births
  // out of every cycle — not because the clinic fails, but because no
  // pregnancy started in the last five months has had time to end in a baby.
  // These are the migrated records: patients, with their cycles, and the ones
  // who enquired back then and never went ahead, so the funnel keeps its
  // shape rather than implying everybody converts.
  const HISTORY = 118;
  for (let h = 0; h < HISTORY; h += 1) {
    const surname = rng.pick(SURNAMES);
    const name = `${rng.pick(FIRST_F)} ${surname}`;
    const age = rng.weighted<number>([
      [rng.int(24, 29), 16], [rng.int(30, 34), 31], [rng.int(35, 37), 24],
      [rng.int(38, 40), 18], [rng.int(41, 42), 7], [rng.int(43, 46), 4],
    ]);
    const createdAt = clinicHours(now - rng.int(210, 1080) * DAY, rng, now);
    const treated = rng.chance(0.54);
    const lead: Lead = {
      id: id("lead"),
      name,
      partnerName: `${rng.pick(FIRST_M)} ${surname}`,
      phone: `+91 ${rng.int(70, 99)}${rng.int(100, 999)} ${rng.int(10000, 99999)}`,
      age,
      partnerAge: age + rng.int(0, 6),
      city: rng.weighted<string>(CITIES.map(([c, w]) => [c, w] as [string, number])),
      language: rng.weighted<Language>([["Gujarati", 55], ["Hindi", 30], ["English", 15]]),
      source: rng.weighted<Source>([
        ["meta", 34], ["walkin", 24], ["phone", 22], ["website", 12], ["whatsapp", 8],
      ]),
      createdAt: iso(createdAt),
      stage: treated ? "treatment" : "lost",
      stageChangedAt: iso(clinicHours(createdAt + rng.int(6, 40) * DAY, rng, now)),
      callerId: CALLERS[(callerCursor += 1) % CALLERS.length].id,
      consentWhatsapp: true,
      mrd: treated ? `KIV-${++mrdCounter}` : undefined,
      lostReason: treated
        ? undefined
        : rng.weighted<string>([["cost", 28], ["other_clinic", 20], ["postponed", 18], ["partner", 12], ["unreachable", 16], ["distance", 6]]),
    };
    leads.push(lead);
    act({
      leadId: lead.id,
      kind: "note",
      at: lead.stageChangedAt,
      userId: "u-admin",
      summary: "Record brought over from the old register",
      detail: treated
        ? "Treated before the CRM was in place. Cycle history was entered by hand."
        : "Enquired before the CRM was in place and did not go ahead.",
    });
  }

  // ---- treatment cycles ---------------------------------------------------
  //
  // Everyone who reached "treatment" has at least one cycle, and plenty have
  // more than one: in IVF a second or third attempt is normal, not a failure
  // of the clinic. Each cycle keeps its own lab numbers and the age she was
  // when it started, because that is what the outcome report has to group by.
  const cycles: Cycle[] = [];
  const cycleEvents: CycleEvent[] = [];

  // Live birth per cycle started, by age. These fall away steeply — a single
  // clinic-wide percentage hides exactly the thing a patient needs to know.
  const BIRTH_RATE: [number, number][] = [
    [29, 0.44], [34, 0.39], [37, 0.31], [40, 0.21], [42, 0.11], [200, 0.05],
  ];
  const rateFor = (age: number) => BIRTH_RATE.find(([max]) => age <= max)![1];

  const EMBRYOLOGISTS = ["Dr. Rinku Shah", "Dr. Parth Mehta"];

  for (const lead of leads.filter((l) => l.stage === "treatment")) {
    const age = lead.age ?? 32;
    // Younger patients tend to need fewer goes before they stop or succeed.
    const attempts = rng.weighted<number>(
      age >= 38 ? [[1, 44], [2, 38], [3, 18]] : [[1, 62], [2, 28], [3, 10]]
    );
    // Work backwards from the start of treatment so the attempts sit in order.
    let cycleStart = Math.max(
      +new Date(lead.stageChangedAt),
      +new Date(lead.createdAt) + 5 * DAY
    );

    for (let n = 1; n <= attempts; n += 1) {
      const last = n === attempts;
      const type = rng.weighted<CycleType>(
        n === 1
          ? [["IVF", 44], ["ICSI", 40], ["IUI", 16]]
          : [["FET", 46], ["ICSI", 32], ["IVF", 22]]
      );
      const protocol = rng.weighted<Protocol>([
        ["Antagonist", 58], ["Long agonist", 22], ["Mild", 14], ["Natural", 6],
      ]);
      const doctor = rng.pick(DOCTORS);
      const elapsed = now - cycleStart;
      const cycleId = id("cyc");

      // A cycle runs about 30 days from the first injection to the result.
      // The newest one may still be in the middle of that; the rest are done.
      const running = last && elapsed < 30 * DAY && elapsed > 0;

      const c: Cycle = {
        id: cycleId,
        leadId: lead.id,
        number: n,
        type,
        protocol,
        doctor,
        embryologist: type === "IUI" ? undefined : rng.pick(EMBRYOLOGISTS),
        startedAt: iso(cycleStart),
        step: "done",
        outcome: "ongoing",
        ageAtStart: age,
      };

      const ev = (
        at: number,
        kind: CycleEvent["kind"],
        summary: string,
        extra: Partial<CycleEvent> = {}
      ) => {
        cycleEvents.push({
          id: id("cev"),
          cycleId,
          leadId: lead.id,
          at: iso(at),
          kind,
          summary,
          ...extra,
        });
      };

      ev(cycleStart, "step", `${type} cycle started — ${protocol.toLowerCase()} protocol`, {
        detail: `Under ${doctor}. Day 1 of stimulation.`,
      });

      // Monitoring scans, every few days, with the numbers they produce.
      const scans = type === "IUI" ? 2 : rng.int(3, 4);
      for (let k = 0; k < scans; k += 1) {
        const at = cycleStart + (4 + k * 3) * DAY + rng.int(0, 5) * HOUR;
        if (at > now) break;
        ev(at, "scan", `Day ${4 + k * 3} scan`, {
          follicles: Math.max(1, Math.round((age < 35 ? 11 : age < 40 ? 8 : 5) + rng.int(-3, 4) + k)),
          endometrium: 6 + k * 1.5 + rng.int(0, 2),
        });
      }

      const triggerAt = cycleStart + rng.int(10, 12) * DAY;
      const retrievalAt = triggerAt + 36 * HOUR;
      const transferAt = retrievalAt + rng.int(3, 5) * DAY;
      const betaAt = transferAt + rng.int(9, 12) * DAY;

      if (running) {
        // Where has it got to today?
        c.step =
          now < triggerAt
            ? now < cycleStart + 5 * DAY
              ? "stimulation"
              : "monitoring"
            : now < retrievalAt
              ? "trigger"
              : now < retrievalAt + 1 * DAY
                ? "retrieval"
                : now < transferAt
                  ? "lab"
                  : now < transferAt + 1 * DAY
                    ? "transfer"
                    : "beta";
        c.outcome = "ongoing";
      }

      const reached = (t: number) => !running || now >= t;

      if (reached(triggerAt) && type !== "IUI") {
        ev(triggerAt, "medication", "Trigger injection given", {
          detail: "Timed to the hour. Egg collection is 36 hours from now.",
        });
      }

      // Some cycles stop before collection — a poor response, or OHSS risk.
      const cancelled = !running && rng.chance(age >= 40 ? 0.14 : 0.06);

      if (cancelled) {
        c.step = "done";
        c.outcome = "cancelled";
        c.cancelReason = rng.pick([
          "Too few follicles responded",
          "Risk of overstimulation",
          "Patient unwell — postponed",
        ]);
        c.endedAt = iso(triggerAt);
        ev(triggerAt, "result", `Cycle cancelled — ${c.cancelReason.toLowerCase()}`, {
          detail: "No eggs were collected. The plan will be reviewed before trying again.",
        });
      } else if (type === "IUI") {
        if (reached(transferAt)) {
          c.transferAt = iso(triggerAt + 1 * DAY);
          ev(triggerAt + 1 * DAY, "lab", "Washed sperm placed in the womb");
        }
      } else if (reached(retrievalAt)) {
        // Egg collection, then the lab.
        const base = age < 32 ? 13 : age < 36 ? 11 : age < 39 ? 8 : age < 42 ? 6 : 4;
        const eggs = Math.max(1, base + rng.int(-3, 4));
        const mature = Math.max(1, Math.round(eggs * (0.72 + rng.int(0, 15) / 100)));
        const fert = Math.max(1, Math.round(mature * (0.62 + rng.int(0, 22) / 100)));
        const blasts = Math.max(0, Math.round(fert * (0.38 + rng.int(0, 22) / 100)));

        c.eggsRetrieved = eggs;
        c.retrievalAt = iso(retrievalAt);
        ev(retrievalAt, "lab", `${eggs} eggs collected`, { detail: `${mature} of them mature.` });

        if (reached(transferAt)) {
          c.matureEggs = mature;
          c.fertilised = fert;
          c.blastocysts = blasts;
          ev(retrievalAt + 1 * DAY, "lab", `${fert} of ${mature} eggs fertilised`);
          if (blasts > 0) {
            ev(transferAt - 1 * DAY, "lab", `${blasts} reached blastocyst`, {
              detail: "Graded by the embryologist before transfer.",
            });
          }

          if (blasts === 0) {
            c.step = "done";
            c.outcome = "cancelled";
            c.cancelReason = "No embryo suitable for transfer";
            c.endedAt = iso(transferAt);
            ev(transferAt, "result", "No embryo was suitable for transfer");
          } else {
            const put = Math.min(blasts, rng.chance(age >= 38 ? 0.5 : 0.22) ? 2 : 1);
            c.embryosTransferred = put;
            c.embryosFrozen = Math.max(0, blasts - put);
            c.transferAt = iso(transferAt);
            ev(transferAt, "lab", `${put} embryo${put > 1 ? "s" : ""} transferred`, {
              detail: c.embryosFrozen ? `${c.embryosFrozen} frozen for later.` : undefined,
            });
          }
        }
      }

      // The result, for anything that got as far as a transfer and is finished.
      if (!running && c.outcome === "ongoing") {
        if (c.transferAt) {
          const p = rateFor(age) * (type === "IUI" ? 0.34 : type === "FET" ? 1.06 : 1);
          const roll = rng.int(0, 999) / 1000;
          c.betaAt = iso(betaAt);
          if (roll < p) {
            c.outcome = "live_birth";
            c.betaValue = rng.int(180, 920);
            c.endedAt = iso(betaAt + rng.int(240, 270) * DAY);
            ev(betaAt, "result", `Blood test positive — ${c.betaValue}`);
          } else if (roll < p + 0.07) {
            c.outcome = "miscarriage";
            c.betaValue = rng.int(120, 640);
            c.endedAt = iso(betaAt + rng.int(20, 70) * DAY);
            ev(betaAt, "result", `Blood test positive — ${c.betaValue}`);
            ev(+new Date(c.endedAt), "result", "Pregnancy lost");
          } else if (roll < p + 0.12) {
            c.outcome = "biochemical";
            c.betaValue = rng.int(16, 70);
            c.endedAt = iso(betaAt + 9 * DAY);
            ev(betaAt, "result", `Blood test weakly positive — ${c.betaValue}`);
          } else {
            c.outcome = "not_pregnant";
            c.betaValue = rng.int(0, 3);
            c.endedAt = iso(betaAt);
            ev(betaAt, "result", "Blood test negative");
          }
        } else if (c.outcome === "ongoing") {
          c.outcome = "freeze_all";
          c.endedAt = iso(transferAt);
        }
      }

      // A pregnancy that is still running shows as pregnant, not as a birth.
      if (c.outcome === "live_birth" && c.endedAt && +new Date(c.endedAt) > now) {
        c.outcome = "clinical_pregnancy";
        c.endedAt = undefined;
      }

      cycles.push(c);
      // The next attempt starts a couple of months after this one ended.
      cycleStart = (c.endedAt ? +new Date(c.endedAt) : betaAt) + rng.int(45, 110) * DAY;
      if (cycleStart > now) break;
    }
  }

  cycleEvents.sort((a, b) => +new Date(a.at) - +new Date(b.at));

  // ---- audit --------------------------------------------------------------
  const auditActions = [
    ["u-mgr", "Viewed the monthly report", "Reports"],
    ["u-admin", "Exported enquiries to Excel", "148 records"],
    ["u-call-1", "Logged a call", "Lead record"],
    ["u-front", "Marked a patient as arrived", "Appointments"],
    ["u-couns-1", "Completed pre-counselling", "Lead record"],
    ["u-admin", "Added a new user", "Kiran Joshi"],
    ["u-mgr", "Changed lead assignment rule", "Round robin"],
    ["u-call-2", "Signed in", "Web app"],
    ["u-admin", "Updated WhatsApp template", "appointment_reminder"],
    ["u-couns-2", "Viewed a patient record", "Patient record"],
  ];
  auditActions.forEach((a, i) => {
    audit.push({ id: id("aud"), at: iso(now - (i * 47 + rng.int(3, 40)) * MIN), userId: a[0], action: a[1], target: a[2] });
  });

  // ---- integrations -------------------------------------------------------
  const integrations: Integration[] = [
    { id: "int-meta", name: "Meta — Facebook & Instagram", purpose: "Brings in lead-form enquiries and ad spend", status: "connected", lastSyncAt: iso(now - 4 * MIN), recordsPulled: leads.filter((l) => l.source === "meta").length, detail: "Connected to Khushhi IVF Business Manager. 6 campaigns tracked.", accent: "bg-[#1877F2]" },
    { id: "int-wa", name: "WhatsApp Business Platform", purpose: "Team inbox, bot replies, reminders", status: "connected", lastSyncAt: iso(now - 1 * MIN), recordsPulled: messages.length, detail: "Meta Cloud API on +91 79 4800 1200. Replaced Wati.", accent: "bg-[#25D366]" },
    { id: "int-web", name: "Website & landing pages", purpose: "Enquiry forms post straight into the CRM", status: "connected", lastSyncAt: iso(now - 22 * MIN), recordsPulled: leads.filter((l) => l.source === "website").length, detail: "khushiivf.com — 3 forms connected and source-tagged.", accent: "bg-slate-800" },
    { id: "int-jio", name: "Telephony — Jio SIP", purpose: "Click-to-call, call logs and recordings", status: "connected", lastSyncAt: iso(now - 9 * MIN), recordsPulled: activities.filter((a) => a.kind === "call").length, detail: "4 channel SIP trunk. Recordings stored against each patient.", accent: "bg-[#0A2885]" },
    { id: "int-voice", name: "Okra Voice", purpose: "AI voice agent for inbound and outbound calls", status: "not_connected", detail: "Quoted separately. The CRM is already built to log its calls.", accent: "bg-ink" },
    { id: "int-gads", name: "Google Ads lead forms", purpose: "Second ad channel", status: "not_connected", detail: "Can be switched on whenever the clinic starts running Google Ads.", accent: "bg-[#EA4335]" },
  ];

  activities.sort((a, b) => +new Date(a.at) - +new Date(b.at));
  messages.sort((a, b) => +new Date(a.at) - +new Date(b.at));

  return {
    users: USERS,
    leads,
    activities,
    appointments,
    counselling,
    messages,
    cycles,
    cycleEvents,
    campaigns: CAMPAIGNS.map((c) => ({ ...c, startedAt: iso(now - rng.int(40, 120) * DAY) })),
    adSets: AD_SETS,
    ads: ADS,
    integrations,
    audit,
    now,
  };
}

function fmtShort(t: number) {
  return new Date(t).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

// --- live lead injection (the "a new enquiry just arrived" moment) ---------

const LIVE_POOL = [
  { name: "Rinkal Chauhan", partner: "Harsh Chauhan", city: "Ahmedabad", lang: "Gujarati" as Language },
  { name: "Sneha Rathod", partner: "Amit Rathod", city: "Gandhinagar", lang: "Hindi" as Language },
  { name: "Pooja Makwana", partner: "Vishal Makwana", city: "Ahmedabad", lang: "Gujarati" as Language },
  { name: "Divya Nair", partner: "Rahul Nair", city: "Ahmedabad", lang: "English" as Language },
  { name: "Kavita Solanki", partner: "Bhavesh Solanki", city: "Mehsana", lang: "Gujarati" as Language },
  { name: "Ritu Sharma", partner: "Deepak Sharma", city: "Ahmedabad", lang: "Hindi" as Language },
];

let liveCursor = 0;

export function makeLiveLead(nowMs: number, nextCallerId: string): { lead: Lead; activities: Omit<Activity, "id">[] } {
  const p = LIVE_POOL[liveCursor++ % LIVE_POOL.length];
  const rng = new Rng(nowMs & 0xffff);
  const ad = ADS[rng.int(0, ADS.length - 1)];
  const adSet = AD_SETS.find((s) => s.id === ad.adSetId)!;
  const leadId = `lead-live-${nowMs.toString(36)}`;
  const age = rng.int(27, 39);

  const lead: Lead = {
    id: leadId,
    name: p.name,
    partnerName: p.partner,
    phone: `+91 ${rng.int(70, 99)}${rng.int(100, 999)} ${rng.int(10000, 99999)}`,
    age,
    partnerAge: age + rng.int(0, 5),
    city: p.city,
    language: p.lang,
    source: "meta",
    campaignId: adSet.campaignId,
    adSetId: adSet.id,
    adId: ad.id,
    createdAt: iso(nowMs),
    stage: "new",
    stageChangedAt: iso(nowMs),
    callerId: nextCallerId,
    consentWhatsapp: true,
    isNew: true,
    nextFollowUpAt: iso(nowMs + 2 * HOUR),
  };

  return {
    lead,
    activities: [
      { leadId, kind: "lead_created", at: iso(nowMs), summary: `Enquiry came in from the Facebook/Instagram ad "${ad.name}"` },
      { leadId, kind: "assigned", at: iso(nowMs + 1000), userId: "u-mgr", summary: `Given to ${USERS.find((u) => u.id === nextCallerId)!.name} to call`, detail: "Assigned automatically — round robin" },
    ],
  };
}
