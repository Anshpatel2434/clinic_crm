# Khushi IVF — Patient CRM

A working demo of the patient CRM described in the Okra Tech Labs proposal.
All twelve modules, running on realistic demo data. No backend, no database,
no API keys — everything runs in the browser.

---

## Run it

```
npm install
npm run dev
```

Then open **http://localhost:3100**

> Port 3100, not 3000 — Docker was holding 3000 on this machine. Change it in
> `package.json` if you want.

**If the screen sticks on the loader, the dev server is already running.**
Only one can hold port 3100. Use the one that is up, or stop it first
(Ctrl-C in its terminal) and start again.

`npm run build` writes to `.next-build`, while `npm run dev` uses `.next`, so a
build can never corrupt a dev server that is already running. If you ever see
every page load as a blank shell with no styling, delete `.next` and restart
`npm run dev`.

---

## What to know before the meeting

- **Nothing here is real.** 296 enquiries, 8 staff, 6 Meta campaigns, ~165 days
  of history — all generated. The sidebar says so, out loud, at the bottom.
- **The data is the same every time you load the page.** It is generated from a
  fixed seed. Refresh and you are back to a clean demo; nothing you do in the
  demo is saved.
- **Everything recomputes from one event log.** The dashboard, the campaign
  numbers, the funnel, the leaderboards — none of it is typed in. Log a call in
  the demo and every one of those numbers moves. That is the point of the demo.
- **A new Meta enquiry arrives every ~42 seconds** with a toast, so the clinic
  feels live while you talk. It stops after twelve, so leaving the app open
  before the meeting will not bury the demo data. The **Live / Paused** toggle
  in the header stops it sooner if it gets distracting mid-sentence.
- **You open as Dr. Khushi Shah (Admin)** — full access to everything.

---

## How the demo is laid out

The sidebar shows **five screens** — the daily round. The other six sit under
**More**, collapsed. Nothing is deleted; they are one click away if the meeting
goes there, and out of sight if it does not. The first look is a short story,
not twelve doors.

---

## A six-minute demo path

The story is **nothing gets lost**: an enquiry arrives, someone calls it, and it
becomes a patient — with every step on the record.

**1. Dashboard** — "Here is the clinic this morning."
Four numbers, one chart, and the two lists that matter: who needs chasing, and
who is coming in today. Toggle **This month / All time**.

**2. Enquiries → open anyone** — "Every channel lands in one list."
Open someone who reached treatment: the timeline reads as one story from Meta
ad to treatment, and the journey rail on the right is dated at every step.

**3. Call now** — the money shot.
The dialler connects, the script is in the patient's own language, a timer runs.
End the call, pick **Spoke to them**, type a note, save.
Now show what moved: the timeline, the stage, the journey rail, the "what
happens next" line, and the badge on Enquiries in the sidebar.

**4. Book appointment** — booked slots are greyed out, and you see the WhatsApp
confirmation before you send it. Book it, then open **Messages** on the same
patient: the confirmation is in the thread.

**5. Pipeline** — drag a card forward. Drag one to *Not proceeding* and it asks
why, because the lost reason is what the Reports screen needs.

**6. WhatsApp** — the bot answers first; a human takes over whenever they want.
Filter to **Waiting on us**.

**7. Appointments** — today's clinic list. Mark someone **Came in**.

That is the demo. Stop there unless they ask for more.

### If they ask for more

Open **More** in the sidebar:

- **Campaigns** — "Not clicks. Patients." Expand a campaign down to the ad;
  click an enquiry count to see the actual people behind the number.
- **Reports** — where enquiries drop off, why people say no, caller leaderboard.
- **Team & access** — switch your own role (top right) to **Caller** and watch
  the navigation shrink and every number become personal. The permission grid
  is live, not a picture.
- **Connections** — the four channels from the proposal; Okra Voice and Google
  Ads shown as not yet connected.
- **Patient records**, **Activity log** — the MRD list and the full audit trail.

---

## All twelve screens

| | Screen | What it is |
|---|---|---|
| 1 | Dashboard | How the clinic is doing today |
| 2 | Enquiries | Every enquiry from every channel |
| 3 | Patient record | One screen per person — calls, counselling, visits, messages |
| 4 | Pipeline | Drag enquiries from first call to treatment |
| 5 | WhatsApp | Shared inbox and the bot |
| 6 | Appointments | The clinic list for each day |
| 7 | Patient records | Everyone with an MRD number |
| 8 | Campaigns | What each Meta campaign actually produced |
| 9 | Reports | Drop-off, lost reasons, team performance |
| 10 | Connections | Where the data comes from |
| 11 | Team & access | Who can see and do what |
| 12 | Activity log | Every action, logged |

---

## How it is built

Next.js 14 (App Router) · React 18 · TypeScript · Tailwind · Recharts

```
app/              the twelve screens
components/       shell, UI kit, charts, lead and WhatsApp components
lib/types.ts      the domain model
lib/seed.ts       the simulation that generates the demo clinic
lib/store.tsx     one store; every action writes to the audit log
lib/selectors.ts  every number on every screen, derived
lib/rbac.ts       the five roles and what each can do
```

`lib/seed.ts` does not generate random rows. It walks each enquiry through its
journey and writes the real calls, counselling sessions, appointments and
messages as it goes — which is why the funnel, the campaign costs and the
leaderboards all agree with each other.

Built by Okra Tech Labs.
