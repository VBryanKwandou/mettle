# Mettle — strategy, and where it is weak

This document is written adversarially on purpose. Anything that reads as
promotional in here has failed its job.

---

## 1. The roast

### 1.1 What was originally proposed, and why it would have died

The starting brief was a coding-education site with NFT certificates, an AI
mentor chat, and a top tier with human mentors. Every element of that has a
fatal problem.

**NFT certificates solve a problem nobody has.** No employer has ever lost money
because a bootcamp certificate was forged. They lose money because the person
could not do the job. Tamper-proofing an empty claim produces a permanent empty
claim. Credly, Accredible, POK and TRUE Original have all been anchoring
credentials to chains for years and none of it changed hiring behaviour, which
should be treated as evidence rather than as an opening.

**Course content is a commodity with well-funded free competition.** FreeCodeCamp,
The Odin Project and Exercism are free, mature, and better than anything a new
team ships in a quarter. "Complete material from zero to senior" is not a moat,
it is a maintenance liability that grows faster than the team.

**An AI mentor chat is a system prompt.** Any competitor reproduces it in an
afternoon and ChatGPT already does it for free. There is nothing to defend.

**Human mentors at the top tier turn a software company into an agency.** Gross
margin collapses from ninety percent to something like forty, growth becomes
linear in headcount, and the metric investors price on disappears.

**The category is the most crowded one in hackathon history.** "Learn-to-earn with
on-chain certificates" appears in every Solana hackathon in volume. Submitting
into that bucket means competing on execution against dozens of teams building
the identical thing, with judges who have seen it forty times.

### 1.2 The reframe, and the single fact it rests on

Generative models have destroyed the informational content of the submitted
artefact. A take-home, a quiz, a LeetCode ladder — all clear in seconds, by
anyone, understanding nothing.

Two candidates hand in identical files. One derived it, one pasted it. If you
grade the artefact you cannot separate them, and that is the position every
assessment vendor on the market currently occupies.

So the scarce good is not a certificate. It is **evidence that a specific human
can do the work**, produced under conditions that make the evidence hard to
manufacture.

Mettle sells that evidence. The curriculum becomes a free funnel. The AI stops
being a tutor and becomes an examiner. And the blockchain finally has a reason
to exist in the architecture that is not decoration: the credential must be
verifiable by an employer without the issuer's cooperation, permission, or
continued existence.

### 1.3 What is still wrong with the reframe

Honest list. None of these are solved.

1. **The defence stage is beatable.** A candidate with a second machine, a model
   on it, and no supervision can feed the question across and paste the answer
   back. The process trace raises cost; it does not close the hole. Claiming
   otherwise would be the same lie the incumbents tell.
2. **The grader is a language model.** It is inconsistent across sittings, it can
   be talked into things, and its scores are not yet calibrated against any real
   population. Published pass rates are targets, not measurements.
3. **Employers do not currently want this.** They are not asking for portable
   credentials. Changing hiring behaviour is a decade-long enterprise sale and
   the graveyard is full of companies that assumed the better artefact would
   sell itself.
4. **Cold-start is brutal and two-sided.** Candidates sit runs because employers
   value them; employers value them because candidates sit them. Neither side
   moves first for free.
5. **A large lab could ship a competing assessment product as a feature.** There
   is no technical barrier stopping them. The defensibility, if any, is in
   calibration data accumulated over many sittings and in employer trust, and
   both take years.
6. **The on-chain element is a liability in enterprise sales.** Procurement at a
   mid-size company hears "blockchain" and adds three months. The design choice
   is right for the candidate and expensive for the go-to-market.
7. **No revocation is a real cost, not just a virtue.** If the issuer key leaks,
   every forged attestation minted before rotation stays valid forever.

---

## 2. Business model canvas

**Customer segments.** Two-sided and asymmetric. Users are self-taught and
bootcamp-trained developers, one to four years in, concentrated in Southeast
Asia, South Asia, Latin America and Nigeria — people whose ability outruns their
paper. Customers are engineering organisations of roughly fifty to five hundred
people hiring remotely, who cannot afford a forty-hour screening loop per role
and whose existing filters stopped working in 2024.

**Value propositions.** For the candidate: a credential you own outright, earned
under conditions that make it worth showing, that no vendor can revoke or expire.
For the employer: a shortlist where the screening already happened, with process
evidence attached, verifiable without trusting us.

**Channels.** Candidate acquisition through the free curriculum and organic
search on specific technical questions. Employer acquisition through founder-led
outbound to heads of engineering, and through candidates arriving with an
attestation already in hand and pushing it upward.

**Customer relationships.** Deliberately impersonal on the assessment side —
the Adversary is not a friend and the product does not congratulate anyone.
High-touch on the employer side, because that is where the contract value is.

**Revenue streams.** Candidate subscriptions at 18 and 79 US dollars per month
exist to meter sittings and cover inference cost, not to fund the company.
Employer pipeline seats at 400 dollars per month and bespoke run commissions at
2,400 dollars per role are the actual business. Verification is free forever
because charging for it would break the property that makes the credential
valuable.

**Key resources.** The calibration corpus — every sitting, trace and outcome —
which is the only asset that compounds. The issuer key. The generation and
grading prompt stack.

**Key activities.** Calibrating the grader against real hiring outcomes.
Generating papers that resist leakage. Signing employers.

**Key partners.** Solana and Metaplex for settlement. Groq for inference.
Bootcamps and university programmes as candidate supply. Recruiting agencies as
a distribution wedge into employers.

**Cost structure.** Inference dominates at low scale: roughly 0.05 to 0.15 US
dollars per sitting across generation, defence and grading. Minting is about
0.003 SOL per attestation. Everything else is engineering salary. Gross margin
above ninety percent on the candidate side; the human-review tier is capped
precisely because it is not.

---

## 3. SWOT

**Strengths.** The premise is correct and provable in one sentence, which matters
enormously for a pitch. The Web3 component has a genuine engineering
justification rather than a decorative one. The verification path works without
us, which is a claim competitors structurally cannot make. Cost per assessment
is low enough that the free tier is sustainable.

**Weaknesses.** No calibration data at all. The grader is unproven. There is no
employer demand today. The team has not run an enterprise sale. The devnet
deployment is a prototype, not a product, and pass rates in the interface are
illustrative rather than measured, which must be stated wherever they appear.

**Opportunities.** Technical hiring is visibly broken right now and hiring
managers say so publicly, which means the problem does not need explaining. The
best candidates in emerging markets are structurally underpriced and actively
looking for a way to signal. If portable credentials ever become normal, the
issuer with the deepest calibration corpus wins the category.

**Threats.** A frontier lab ships assessment as a feature. LinkedIn or GitHub
attaches verified skills to an account people already own. Employers decide
work-sample-plus-reference is good enough and never adopt anything new.
Candidates refuse to be recorded, however narrow the recording. The grader
produces a demonstrably unfair result in public and the credibility does not
recover.

---

## 4. Where this actually stands

The idea is now defensible in argument, which it was not at the start. The
implementation proves the on-chain half works end to end. What is entirely
unproven is that anyone wants to buy it.

The next milestone is not more features. It is ten engineering managers agreeing,
in writing, that they would interview a candidate on the strength of a Mettle
attestation. Until that exists, everything above is a well-constructed hypothesis.
