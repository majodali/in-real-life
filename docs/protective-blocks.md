# Protective Blocks — Mechanism Design (v1)

The safety tier's mechanism, resolving open-risks #23. The principles were fixed in D50 (hard, instant, proof-free, silent, presence-shielding, above everything including the floor); this note designs how they hold on every surface. Shaped by repeated advocate feedback: stalking and domestic-abuse victims need real protection — legal instruments alone are not enough, and a victim's activity and whereabouts must never be disclosed to their abuser.

**Advocate review comes before production** — the open questions at the end are the agenda for that conversation. D52 first planned it before any build; the founder revised that on 2026-12-29, so that reviewers have something working to react to. The prototype runs on workshop and test stacks only (→ Prototype).

## The rendered-world rule (the core mechanism)

> **For the blocked person, IRL renders a world in which the blocker does not exist.**

Not "hidden from this event" — *absent everywhere, always, consistently*: no name on any attendee list, no entry in any people step, no kudos target, no search result, and **counts adjusted to match** ("4 going," not "5 going with one name missing"). Consistency is what makes the shielding leak-proof on IRL's surfaces: a per-event hole is a signal; a person who is simply never there is indistinguishable from a person who left IRL. The blocked person is never notified and has nothing to appeal — the protective effect costs them almost nothing and reveals nothing.

The complementary half of the rule: **the blocked person's own experience is never conditionally altered.** Their feed, rankings, and event visibility are exactly what they would be in a world where the blocker had left — no event suppression keyed to the blocker's plans, so no negative-space differential exists to probe (the leak check that killed hard *avoidance* passes here because the invisibility is unconditional).

## Surface census

| Surface | Blocked person sees | Blocker sees |
|---|---|---|
| Attendee lists / "who's going" | No blocker; count adjusted | Ordinary view (or peace mode — below) |
| Debrief people step | Blocker never listed among attendees met | Ordinary; blocked person listable (her debrief is private) |
| Kudos targets (v-next) | Blocker absent | Blocked person absent as a target — no gesture channel across a block, either direction |
| Search / any name surface | Absent | Ordinary |
| Feed / suggestions | Unconditionally unaltered | Never actively placed with the blocked (below) |
| Crew surfaces | Any cluster containing both is never surfaced as a unit | Same |

## The blocker-side view: ordinary power only

The hard tension: a victim needs *awareness* (never unknowingly walk into a room with him), but blocker-side visibility is observational power a false "victim" could abuse. The v1 resolution:

> **A block grants the blocker no observational power beyond what any ordinary member already has.**

Attendee lists are already visible to members browsing an event; the blocker keeps exactly that — no more. **No proactive flags, no notifications, no aggregated "where is he" view — with one narrow exception:** the **itinerary alert** — for an event the blocker is *already confirmed to*, awareness mode alerts her if the blocked person confirms. Scoped to her own itinerary it is not a tracking tool: it reveals only what she would otherwise discover at the door, at the worst possible moment, and it is what makes yielding (displacement, below) forewarned rather than ambushed. Everything broader stays excluded from v1. Awareness otherwise comes from the same browsing any member can do; the marginal power a false victim gains from blocking is therefore ≈ zero. (The active-placement filter does condition the blocker's *suggestions* on the blocked's confirmations — but it reveals nothing that opening the attendee list wouldn't already show, and removes rather than adds exposure.)

Within that bound, the blocker chooses at capture time how their **own** view renders the blocked:

- **Awareness mode (default).** The blocked appears in the blocker's view as to any member — she sees his name on a list before she confirms. Default because surprise is the danger; awareness beats peace when the stakes are physical.
- **Peace mode.** The blocked is erased from her view too — some victims need him gone from their screen more than they need advance notice. Chosen with its trade-off stated plainly: "you won't see when he's attending something."

Switchable at any time, privately.

## Active placement vs. browse

The block is a **hard constraint** (`matching.md` definitions table): the pair is infeasible for every *active* mechanism — co-suggestion, injection, group composition, crew surfacing. The floor is unaffected as a guarantee because hard constraints bound the feasible set the floor operates in.

**Browse and attendance rights stay intact (D10)** — both can see and attend any event. IRL controls what it shows and what it arranges; it cannot control where anyone goes, and the capture flow says so honestly (below).

## The blocked-organiser case

If the blocker RSVPs to an event *organised by* the person she blocked, presence-shielding cannot meaningfully hold — an organiser cannot run an event with a ghost on the roster, and physical presence reveals everything anyway. V1 rule: **informed choice.** Her RSVP flow states privately, "this event is organised by someone you've blocked"; if she confirms anyway, she appears on *that event's* roster to *that organiser* — scoped to the event, chosen with eyes open. Everywhere else the shielding holds.

Expected to be vanishingly rare (though real: the blocked person may organise the only book club in town) — and deliberately **never a legitimacy test.** Proof-free means no behaviour of the blocker's is ever read as invalidating her block: victim behaviour in coercive dynamics is non-linear, and treating approach as fraud would be exactly the proof demand we refuse. Repeated approach is a *care* signal for the proximity watch (below), nothing more.

## Same room anyway — co-presence is the fiction's limit

Between her informed choices, his unknowing commits, and peace mode's chosen blindness, they will sometimes share a room — and **the fiction cannot survive an attentive co-present blocked person.** His eyes say she was there; his app says she wasn't; pre-event counts said one fewer. We keep the rendered world consistent anyway — she stays absent from his post-event surfaces, people step included — rather than "correcting" the roster after co-presence: the correction variant hands him her name as a tappable surface and affirmatively confirms her IRL activity, while the pre-event count still betrays the hiding retrospectively. The leak is bounded and we state it plainly: co-presence can reveal that a block **exists** — never her **plans**. The rendered world protects the future, not a past he witnessed. Capture-time honesty covers it ("if you end up at the same event, they may work out they've been blocked"), and block-discovery as an escalation risk is on the advocate agenda.

## Displacement — when the blocked fences the blocker out

The ugly pattern, well known to advocates: the blocked person — guessing from real-world knowledge, since the rendered world gives him no aim — commits to events she'd likely attend, to encounter her or to fence her out of community life. Commit-order doesn't even matter: **he always wins the room, because she is always the one who must move.** That asymmetry is inherent to avoidance everywhere; what IRL removes is the cost, the blindness, and the invisibility:

- **Yielding is free.** A blocker's withdrawal after the blocked person committed never counts against her reliability facet — quarantined automatically, backstage, no explanation asked.
- **She is forewarned.** Awareness mode plus the itinerary alert mean she learns before travelling, not at the door.
- **The pattern is visible to us.** Repeated displacement sequences (his commit → her withdrawal; her confirmation → his commit) accrue in the event log and route to safety review — care-first toward her (an offer of support, never a demand for paperwork), and pattern evidence alongside any report she chooses to file. It never auto-punishes him (due process, D35) — but a person systematically shadowing a member who blocked them is exactly what the safety facet and human review exist for.

## Block ≠ accusation (what makes proof-free defensible)

A block, by itself, has **no consequence for the blocked person beyond the rendered-world rule**: it does not feed their contributor rating, does not flag their conduct, does not count against them in any review. Proof-free protection is defensible precisely because it is non-punitive — otherwise blocking becomes a weapon and the proof-free property collapses under its own abuse potential.

Reporting is a **separate, optional act**: the capture flow offers it ("if something happened, you can tell us — or just talk to someone"), and only a report enters the trust/safety path (human-reviewed, due process, D35). A pattern of *reports* is a signal about the blocked; a pattern of *blocks* is, at most, an anomaly for the misuse watch.

## Signal layer

- The pair's affinity edges, co-suggestion nudges, and any crew-membership effects are **zeroed at the interpretation layer** the moment the block lands (capture ≠ use — raw history stays in the log, which also preserves evidence should a report follow).
- Consistent with D47's confirmation guard: no co-attendance, chance or engineered, ever rebuilds the pair's signal while a block stands.

## Capture & routing

Entry points, all low-friction:

- **The naming fork** (`user-model.md` → Boundaries): one flow, routed by need in plain words — *"Rather not cross paths?"* → do-not-interact (comfort, D49) · *"Need to not be seen by them, or feel unsafe?"* → block. No justification field, no proof, no disclosure required; an optional "want to tell us anything?" routes to the report/support path, never gates the block.
- **The debrief conduct door** (`debrief.md` → Safety surface) offers the block alongside reporting and care.
- **A standing safety/support page** — findable without having to remember where.

Capture-time honesty (the same commitment as D49's, held tighter): what the block does (IRL's surfaces and arrangements) and what it cannot do (the physical world, word of mouth). Support resources are offered here — gently, optionally.

## Lifecycle, data, environments

- Events: `UserBlockRecorded` / `UserBlockLifted` — among the most sensitive PII IRL holds; crypto-shredded, access-gated to need-to-know even within admin (Group 4).
- **No decay, no expiry, no review-to-retain.** Only the blocker lifts it. Safety signal never decays (D22's spirit: safety is not preference).
- **Blocks are environment-local — D42 stays unqualified.** Migration's only path is workshop→production onboarding, and workshop blocking is demonstrated on fictional members, so there is no real-on-real block to carry; the capture flow is reachable immediately at first production login, before any event interaction. Tripwire: revisit if migration semantics ever widen (e.g. community-to-community moves) — a person moving must never silently lose protections.
- Workshop/test: fully exercisable via the standard seams (D37); robot scenarios must include block coverage before build ships.

## Misuse watch

- **Naming-rate outliers** (one member blocking many) surface to human review — of *consequences and support*, never of the protective effect. The likeliest explanation for an outlier is a person in real trouble; review starts from care, not suspicion.
- **Proximity patterns route to human review — in both directions.** The blocked repeatedly landing where the blocker is (or was about to be) reads as displacement; the blocker repeatedly attending the blocked's events is the reverse-surveillance shape the ordinary-power rule otherwise bounds. Review starts from care in both readings — approach-the-blocked is far more often a coercive-cycle signal than fraud, and is **never** treated as evidence against the block's legitimacy.
- The **false-victim** case is bounded by design: ordinary-power rule (no new observational capability; the itinerary alert conditions on her own confirmed commitments, which carry real reliability cost to fake at scale), block ≠ accusation (no reputational harm), rendered-world cost to the blocked ≈ zero. What remains is monitored, not pre-emptively restricted.

## Accepted limits (stated, not solved)

- **The physical world.** He can go where he likes; she may be seen. IRL shields its surfaces, not the town — and displacement (above) can only be made costless and visible, not prevented.
- **Social leakage.** Mutual acquaintances talk; a shared crew noticing her "disappearance" may infer. Indistinguishable-from-leaving is the ceiling of what software can promise.
- **Co-presence collapses the fiction.** Once they share a room, an attentive blocked person can infer the block exists — absence from his surfaces, adjusted counts vs. heads in the room. Bounded to the block's *existence*, never her *plans*; disclosed at capture, not pretended away.

## Prototype (2026-12-29)

What is built, for review: blocking a person from an event page, the rendered world on every API surface, awareness and peace mode, the itinerary alert, the informed choice at a blocked organizer's event, and the member's own list with unblock. `lambda/api/safety/rendered-world.mjs` decides who is absent; every handler asks it. `test/functional/blocks.test.mjs` reads the route table and walks every member read as the blocked person, so a new route fails the suite until it is covered.

The build met four cases this note did not settle. The prototype picks an answer so they can be seen working; **each needs a ruling**:

1. **An event the blocker organizes is absent for the blocked person**, and its routes answer as if it did not exist. Showing it would give away exactly where and when to find them. The cost: if he had already joined, it vanishes from his plans, which he may notice.
2. **"Full" follows the counts he sees.** Refusing him a place on an event that reads one short would reveal her. So he is let in, and an event can go over its limit by one for each hidden member.
3. **The shield outlives the blocker's account.** When she deletes it, her list and names go; a bare pair of ids stays, because her first name can still stand on past rosters.
4. **The block routes skip the terms gate**, so a pending agreement change never stands between a member and a block.

Not built yet: the naming fork (comfort-tier avoidance can still only be recorded in a debrief), the block offered at the debrief's conduct door, the safety page, the free-yield rule, and the pattern watch. Known gaps: an event that reached its minimum with her counted is confirmed while his count reads one short; and names on events are the ones sent when joining, not checked against the profile.

## Not a hypothesis

Block hardness and the rendered-world rule carry **no kill criteria** (D50). This mechanism evolves only through advocate-informed review and the governance process — evidence here is testimony and incident review, never A/B outcomes on people's safety.

## Open questions (the advocate agenda)

- **The four prototype answers above**, the first most of all, and the wording of the sheet (`src/copy/en-US/block.js`).
- **Awareness vs. peace as the default** — awareness-default is our read of "surprise is the danger"; validate with advocates.
- **The itinerary alert** — included in v1 as the single narrow notification (own confirmed events only); validate its scope, wording, and peace-mode behaviour with advocates. Anything broader stays excluded pending their guidance.
- **Block discovery as an escalation risk** — co-presence can reveal the block exists; is there handling advocates would add for the moment of discovery?
- **Tiny-event handling** — is capture-time disclosure enough, or does sub-threshold shielding need a different behaviour?
- **Support-resource integration** — which resources, per community; how presented without presuming.
- **Emergency escalation** — when a block interaction suggests imminent danger, what does IRL do beyond the app?
- **Legal review per community** before launch — duty-of-care exposure and evidence-preservation obligations (the log retains raw history; retention/handover policy needs counsel).
