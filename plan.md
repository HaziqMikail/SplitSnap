# SplitSnap — Build Plan

Merry Shipmas online hackathon · 12–19 Dec 2026
Challenges: Fetch.ai (main) + Nebius + Shelled AI (power-ups)

---

## 1. One-line pitch

**Snap a receipt, share one link, everyone taps what they ate, and tax and service charge are split fairly. No sign-up, no install.**

**Who it's for:** friend groups, students and coworkers who eat out together.

**Core rule for this project:** a simple app that works beats a complex app that confuses. If a feature is not in Section 4, do not build it.

---

## 2. Differentiators (use in pitch and demo)

- **No sign-up, no install.** One shared link is the whole product.
- **Fair tax and service charge.** Split in proportion to what each person ordered, not evenly. Matters where SST and 10% service charge are common.
- **Shared dishes.** Tap a dish to split it between several people.
- **Editable scan.** AI reads the receipt, the user fixes mistakes before splitting. This makes the app feel reliable.
- **Copy-and-send summary.** One button gives text like "Ali owes RM23.40" to paste into WhatsApp.
- **Agent in ASI:One.** Send a receipt photo to the agent and get the breakdown back as text.

---

## 3. Timeline (today is Mon 14 Dec)

**Mon 14 Dec (today)**
- Create the repo (public from the start, needed for Nebius)
- Deploy a bare "SplitSnap" page on a public HTTPS link
- Add the live link on the project page to clear the next quest
- Remember: you must ship v1 before you can choose a "Version for judges", so get a working version online as early as possible
- Read the Fetch.ai playbook and the starter prompt, note exactly what counts as a real user
- Get the `MS_INGEST_KEY`, store as an environment variable on the server

**Tue 15 Dec**
- Receipt reading endpoint (photo to JSON)
- Manual edit screen
- Split math with tests

**Wed 16 Dec**
- Tap-to-claim page with shared dishes
- Summary and copy button
- Deploy and test end to end on a real phone with a real receipt
- Mark v1 as shipped on the project page
- Post the link to first users
- Start the Fetch.ai agent and register it on Agentverse (main challenge, so do not leave it to the last day)

**Thu 17 Dec**
- Fetch.ai agent registered on Agentverse and working in ASI:One, with the ingest snippet wired in
- Copy the Agentverse agent address or profile link, ready to submit
- Start the feedback exchange: give 2, get 2
- Watch real people use it, note where they get stuck

**Fri 18 Dec**
- Fix the top issue from feedback and log it as your 1 fix
- Add the Nebius Token Factory call and confirm the public repo really contains code that calls it
- Finish Shelled AI proof and the 3 private notes, or remove the power-up (see Section 9)
- Choose the final "Version for judges"
- Record the demo

**Sat 19 Dec**
- No new features
- Polish, README, final submission, post an update

**Rule:** if any day slips, cut from the bottom of the must-have list, never from testing with real people.

---

## 4. Scope

### Must have (the app is not shippable without these)
1. Upload or take a photo of a receipt
2. AI extracts items, prices, tax, service charge, total
3. User can edit any item, price, tax or service charge
4. Create a share link with a random ID
5. Anyone with the link can enter their name and tap the items they ate
6. Shared dishes split equally between the people who tapped them
7. Results page: who owes what, with tax and service charge added proportionally
8. Copy summary button
9. Public HTTPS link, no login
10. Fetch.ai agent registered on Agentverse and usable in ASI:One (the main challenge asks for an Agentverse agent address or profile link, so this is required, not optional)
11. At least one real call to Nebius Token Factory in the public repo

### Should have (only after all must-haves work on a phone)
1. Manual entry fallback if the photo scan fails completely
2. Currency symbol field (default RM, editable)

### Cut list (do not build)
- Accounts and logins
- Payments or payment links
- History, analytics, dashboards
- Multiple languages
- Chat or comments
- Multi-currency conversion
- Native mobile app

---

## 5. Architecture

**Backend:** Python, FastAPI. One app serves the web page, the API and the agent endpoint.

**Frontend:** one plain HTML + JavaScript page (no framework). Mobile first, because people will open it from a chat app on their phone.

**Storage:** SQLite or a JSON file per split, keyed by a random ID (at least 8 characters, unguessable). No user table.

**AI:**
- A vision-capable model reads the receipt image
- Check whether the Nebius Token Factory catalogue has a vision model you can use. If not, use any vision model for the image step and use Nebius for the text step (cleaning up item names, writing the summary message). Do not claim Nebius usage for something it did not do.

**Hosting:** any free host that gives public HTTPS and runs Python (Render, Railway, Fly.io). Pick one today and stay with it.

**Secrets:** all keys in environment variables. Never commit keys. The repo is public.

---

## 6. Data model

**Split**
- id (random string)
- created_at
- currency (default "RM")
- items: list of Item
- tax_amount
- service_charge_amount
- total (as printed on receipt, for checking)
- participants: list of Participant

**Item**
- id
- name
- price (the line total, i.e. quantity already applied)
- claimed_by: list of participant ids

**Participant**
- id
- name

**Notes**
- Store money as integer cents/sen, not floats, to avoid rounding bugs.
- If an item has quantity 3, either keep it as one line or split into three lines so people can claim separately. Splitting into separate lines is simpler for the tap UI.

---

## 7. API design

**POST /api/scan**
- Input: image file
- Output: JSON with items, tax, service charge, total, currency guess
- Behaviour: resize large images before sending to the model, return a clear error if the image is unreadable

**POST /api/splits**
- Input: the edited items, tax, service charge, currency
- Output: split id and share URL

**GET /api/splits/{id}**
- Returns the split with current claims

**POST /api/splits/{id}/join**
- Input: name
- Output: participant id (store it in the browser so the user stays the same person on refresh)

**POST /api/splits/{id}/claim**
- Input: participant id, item id, claimed true or false
- Output: updated split

**GET /api/splits/{id}/summary**
- Returns each person's total and the plain text summary

**POST /agent (or the path the Fetch.ai playbook specifies)**
- Receives chat messages with a receipt image
- Returns the breakdown as text and a link to the web version
- Verify the exact message format and registration steps in the Fetch.ai playbook before coding. Do not guess the protocol.

---

## 8. Split math (this is the core, write tests first)

For each participant:

1. **Item share** = sum of (item price ÷ number of people who claimed that item), for every item they claimed
2. **Subtotal of all claimed items** = sum of every participant's item share
3. **Service charge share** = service charge × (participant item share ÷ subtotal)
4. **Tax share** = tax × (participant item share ÷ subtotal)
5. **Participant total** = item share + service charge share + tax share

**Rounding rule:** work in integer sen. After computing each person's total, the sum may be off by a few sen. Use the largest remainder method: give the leftover sen one at a time to the people with the largest fractional remainders, so the totals add up exactly to the receipt total.

**Edge cases to test**
- Item claimed by nobody: show a warning with the unclaimed amount, do not silently drop it
- Item claimed by everyone
- Tax is zero, service charge is zero
- Service charge applied before tax vs after tax (receipts differ). Default to the simple proportional method above and let the edit screen show the numbers so the user can correct them
- Receipt total from the scan does not match items + tax + service charge: show a warning on the edit screen
- One participant claims nothing: their total is zero

**Tests to write first (pytest)**
- Two people, no shared items
- Three people, one shared dish
- Totals always equal the receipt total after rounding
- Zero tax and zero service charge
- Large bill with odd amounts

---

## 9. Challenge checklist

### Fetch.ai (main challenge)
- [ ] Read the playbook fully and write down what counts as a real user
- [ ] Get `MS_INGEST_KEY`, store it server-side only
- [ ] Wire in the provided snippet (sends `X-MS-Ingest-Key`, counts each sender once)
- [ ] Agent registered on Agentverse and findable in ASI:One
- [ ] Agentverse agent address or profile link copied for the submission form
- [ ] Agent accepts a receipt photo and replies with the breakdown as text, plus the web link
- [ ] Test the agent with at least 3 different people, not only your own account
- [ ] Mention in the pitch that the web link and the agent share the same split logic

### Nebius (power-up)
- [ ] Public GitHub repo URL added to submission answers (the form asks for a repo link that calls Nebius Token Factory)
- [ ] The repo contains code that really calls Nebius Token Factory, a README mention alone is not enough
- [ ] At least one real step of the app runs on a Nebius open model
- [ ] README explains which step uses Nebius and why
- [ ] No API keys in the repo history

### Shelled AI (power-up)
- [ ] Open the Shelled playbook and decide by Thursday: use it for one real feature or drop it
- [ ] Use it for one real feature (for example the tap-to-claim page or the split math tests)
- [ ] While building, keep the real prompt you gave Shelled, a screenshot, and quick notes on what worked and what failed
- [ ] Pick 1 proof for the private receipt: share link, repo link or screenshot
- [ ] Write 3 private notes: What you asked (max 600 characters), Where it shone (max 600), Where it broke (max 1000), then click Save Shelled notes
- [ ] Notes are only visible to your team, Shelled AI and NERDCONF staff
- [ ] If it does not fit naturally, remove the power-up rather than writing made-up notes

---

## 10. Testing plan

**Before sharing with anyone**
- Try 5 real receipts: a clean printed one, a crumpled one, a photo with glare, a long one with 15+ items, and a handwritten or non-English one
- Test on an actual phone, on mobile data, not only on your laptop
- Test with 3 browser tabs as 3 different people tapping at the same time
- Refresh the page mid-claim and confirm the user keeps their identity

**Failure behaviour (it must never dead-end)**
- Scan fails: show a clear message and a button to enter items manually
- Slow scan: show a loading state, and a timeout message after about 30 seconds
- Invalid or expired link: friendly message and a button to start a new split

---

## 11. Getting real users (starts Wednesday, not Saturday)

**Rules reminder:** real users are not testers. Friends politely clicking through for you do not count. You want people who use it for a real bill.

**Where to find them**
- Friend and family chat groups: ask "next time you eat out, try this and tell me what broke"
- University and coursework groups
- Dev and builder communities, including this hackathon's own community
- Short posts on social media with a 20 second screen recording

**What to say**
"Eating out with friends soon? Snap the receipt, share the link, everyone taps what they ate. No sign-up. Tell me what's confusing."

**What to track**
- Number of splits created
- Number of people who joined a split
- Where people got stuck (watch one person use it if you can)

---

## 12. Feedback exchange (required before submission)

- [ ] Give feedback on 2 other projects, be specific and kind (roast the app, not the person)
- [ ] Receive feedback on SplitSnap from 2 people
- [ ] Log 1 fix you made because of feedback
- [ ] Start by Thursday so there is time to fix and still submit on Saturday

---

## 13. Demo script (60–90 seconds)

1. **Problem (10 s):** "Splitting a restaurant bill is slow and awkward."
2. **Snap (10 s):** photo of a real receipt, items appear
3. **Fix (10 s):** correct one wrong price on the edit screen
4. **Share (10 s):** copy the link, open it on a second phone
5. **Tap (20 s):** two people tap dishes, one shared dish
6. **Result (15 s):** totals with tax and service charge, tap copy
7. **Agent (15 s):** send the same receipt photo to the agent in ASI:One, show the text breakdown
8. **Close (5 s):** "No sign-up, no install, fair to everyone."

---

## 14. Submission checklist

- [ ] Public HTTPS link opens without login
- [ ] Live link added on the project page
- [ ] v1 shipped, and the final "Version for judges" chosen
- [ ] Agentverse agent address or profile link added under the Fetch.ai challenge
- [ ] Nebius repo link added (public repo that calls Nebius Token Factory)
- [ ] Shelled AI proof and 3 private notes saved (or power-up removed)
- [ ] Submission answers checked under "Edit submission answers"
- [ ] Project name, audience and problem text filled in
- [ ] Public GitHub repo, README with setup and the Nebius explanation
- [ ] No secrets in the repo
- [ ] Agent works in ASI:One
- [ ] Feedback exchange done (give 2, get 2, 1 fix logged)
- [ ] At least one project update posted with real usage numbers
- [ ] Demo video or screenshots ready
- [ ] Final submission sent before the deadline on Sat 19 Dec

---

## 15. Risks and fallbacks

**Receipt scan is unreliable**
Keep the edit screen and the manual entry fallback. Tell users to take the photo flat and well lit.

**Fetch.ai setup takes too long**
Build the web app first so there is always something shippable. Give the agent a fixed time box of a few hours. If it still fails by Friday, ask in the hackathon community for help before dropping it.

**Nebius model has no vision support**
Use it for a text step only (for example cleaning item names or writing the summary message), make sure that call is in the public repo, and be honest about it in the README.

**Shelled AI notes cannot be written honestly afterwards**
Save the prompt, a screenshot and notes while building. If you do not actually use Shelled for a real feature, remove the power-up.

**Hard to get real users through the agent**
Promote both the web link and the agent, and check in the playbook which one is counted.

**Running out of time**
Cut order: Shelled AI first, then currency field, then manual entry fallback. Never cut the edit screen, the split math tests or real-user testing.

---

## 16. Open questions to resolve today

1. What exactly counts as a real user for the Fetch.ai challenge?
2. Which Nebius model can read images, if any?
3. Is a second team member joining, and what part would they own (suggestion: one person on backend and agent, one on frontend and user outreach)?
4. Which hosting platform will you use?
5. Is Shelled AI used for something real, or dropped?
6. What exactly are the questions under "Edit submission answers"? Paste them in and add the answers here.