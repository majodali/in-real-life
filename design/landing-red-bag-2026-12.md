# The red bag — landing direction, December 2026

A photo-led landing page. The founder asked for a page that is more
graphical and engaging, may move, and above all shows people
interacting the way the site encourages. The founder chose this
direction on 2026-12-30: **U14**, with **U15** on who appears in the
photographs.

Pictures of the finished design, in its last state:
`landing-red-bag-2026-12/desktop.webp` (1440 wide, reduced) and
`landing-red-bag-2026-12/phone.webp` (390 wide). The working,
clickable version is on the founder's private design canvas. The build
is planned in `../docs/plans/landing-red-bag.md`, and the page is on
trial in `../src/landing-test/`. §6 lists what the build changed.

## 1. The idea

You say you'll come. You look for the red bag. You say hello. That is
the whole product, and it can be shown in two photographs of the same
people.

- **Opening.** The invitation from Direction D stays word for word.
  Beside it a short story plays once. An example meetup card waits over
  a blurred scene. The scene sharpens on a woman at a park table with a
  red bag, and a hand-drawn ring marks the bag. Then she is among
  neighbors, mid-conversation. "I'll be there" on the card moves the
  story on.
- **At a glance.** What it is, who it's for, who runs it, where. Kept
  from Direction D.
- **A week of ideas.** Seven invented meetups in real places, one per
  day, each with a photograph and a line saying what to look for. The
  same ring marks that thing. Labeled as an example. The text says the
  photographs are stock and nobody shown is a member.
- **The faces are at the meetup.** A drawing of the app with the usual
  parts taken out: no faces, no inbox, nothing trending, nothing to
  keep up with, no ads. A button puts them back. Each "no" is paired
  with what we do instead.
- **How it works.** Three steps, with the local check as the first.
- **Where it works.** An outline of the island with the week's places
  marked, and the ferry arriving.
- **We hope to see you there.** The closing invitation.

What it keeps from Direction D (U12): the headline, the opening
paragraph, "Accept the invitation", the notice bar, the at-a-glance
card, the paired principles, and Morning Linen throughout. What it
drops: the agenda list of ten ideas, the tagline band (the tagline
moves above the week), and the all-text page.

## 2. How this was judged, and what was skipped

U10 asks for several directions, each judged in writing before anyone
states a preference. This time **one direction was drawn, and the
founder chose it before the scorecard below was written**. The
scorecard therefore confirms a choice; it did not inform one. It is
here so the build knows what already holds and what does not.

Measured on the design at 390 × 844 and 1440 × 900, with the method in
`landing-directions-2026-09.md` §5.

| goal | verdict | evidence |
|---|---|---|
| G1 ten seconds | **holds** | Headline, one-paragraph definition and the call to action are all in the first screen on both sizes. The story shows what happens next. |
| G2 read, then act | **holds** | "Accept the invitation" ends at y=474 on a phone and y=682 on a desktop. The headline and the photograph are louder than the button. |
| G3 neighborhood | **holds** | Real island places, first names, the ferry. The principles are itemized and paired. |
| G4 no engagement mechanics | **holds** | No counts, ranks, scarcity or streaks, except inside the "put it all back in" drawing, which shows them in order to refuse them. The hosts are invented and labeled as examples; no testimonials. |
| G5 phone and desktop | **partly** | No sideways scroll at 390, 768, 1024, 1440 or 1920. Desktop uses its width for structure. The early-days notice runs to about 107 characters on one line at 1440, past the 68 the spec asks for. |
| G8 accessibility | **partly** | One `h1`, all landmarks, alt text on every photograph, no control under 44px, and reduced motion goes straight to the last picture. Contrast passes except the amber dots of the wordmark, a known exception. **There is no skip link yet**, and the live page has one. |
| G9 performance | **holds against the revised budget** | See §5. Fails the old 100 KB budget, which no photo-led page can meet. |

Both "partly" lines are fixed in the build (§6).

**One claim was wrong and is corrected.** The drawing first said "no
popularity count". The app's event cards do show how many people are
confirmed and interested. It now says "nothing trending", which is
true.

## 3. Who is in the pictures

The first version leaned on people over 50. The founder's review
(FB10): that is representative of Bainbridge, but the page should be
more inclusive and not stereotyped, so younger people and groups must
be there. Four photographs changed, and U15 now holds the rule.

| place on the page | who is there |
|---|---|
| Opening, first picture | a woman in her sixties, waiting with the red bag |
| Opening, second picture | five neighbors, twenties to seventies |
| Mon, evening walk | four hikers in their twenties *(new)* |
| Tue, coffee before the boat | five people of mixed ages |
| Wed, lunch on the benches | two women, middle-aged and older |
| Thu, garden plots | two older women at work |
| Fri, dessert potluck | five people of mixed ages, one in a wheelchair *(new)* |
| Sat, book swap | two friends in their thirties *(new)* |
| Sun, run | three people around forty |
| Show up | the opening group, walking off together |
| Closing | a woman in her twenties laughing with an older man *(new)* |

Ages are how the pictures read, not facts about the people. Friday's
idea changed with its photograph, from sketching the harbor to a
dessert potluck at Winslow Green. The hosts named on Monday, Friday and
Saturday changed too, and so did the thing to look for.

No one under 18 is pictured as taking part, because the service is for
adults.

## 4. The photographs

The page serves files cropped to 3:2 and toned to sit with Morning
Linen, written by `infrastructure/scripts/landing-photos.py`. The nine
marked "founder downloads" are made from preview-size files today.
**Production needs the originals**, in `src/landing-test/images/`.

| used for | source and reference | credit | terms | original |
|---|---|---|---|---|
| Opening 1 | Age Without Limits library, 530 | Peter Kindersley | CC0 | founder downloads |
| Opening 2 | same, 483 | Peter Kindersley | CC0 | founder downloads |
| Mon | ISO Republic, "Camping Hiking Group" | Hiking Adventures | CC0 | founder downloads |
| Tue | Age Without Limits library, 1853 | none given | CC0 | founder downloads |
| Wed | same, 541 | Peter Kindersley | CC0 | founder downloads |
| Thu | same, 2276 | David Tett | CC0 | founder downloads |
| Fri | Disabled And Here, "deckcupcakeparty" | Disabled And Here | CC BY 4.0 | in place, 2026-12-30 |
| Sat | Disabled And Here, "coffeechat" | Disabled And Here | CC BY 4.0 | in place, 2026-12-30 |
| Sun | Age Without Limits library, 421 | Peter Kindersley | CC0 | founder downloads |
| Show up | same, 412 | Peter Kindersley | CC0 | founder downloads |
| Closing | same, 504 | Peter Kindersley | CC0 | founder downloads |

- **Age Without Limits** (Centre for Ageing Better,
  `agewithoutlimits.org`) asks for an email address at download, so it
  can pass on a withdrawn consent. It asks that images not be used for
  AI purposes; the founder accepted that on 2026-12-30. Credit reads
  "by [name] via Centre for Ageing Better", and nothing may suggest it
  endorses us.
- **ISO Republic** (`isorepublic.com`) blocks automated downloads of
  its larger files, so Monday's preview is only 450 pixels wide and
  looks soft. The original is 5760 wide.
- **Disabled And Here** (`affecttheverb.com/disabledandhere`) requires
  credit and asks for a link back. The people pictured signed model
  releases. It asks regular users for a donation, and prefers
  "disabled person" to "person with a disability". Because the crop
  and tone are changed, the credit says so.
- CC0 covers copyright, not the consent of the people pictured. Only
  Disabled And Here states that releases were signed. Re-check the
  terms, and the other two libraries' position on releases, on the day
  the originals are downloaded.
- The island outline is OpenStreetMap data and needs its credit.

## 5. Weight

| | budget (`design-spec.md` §9) | as built, 2026-12-30 |
|---|---|---|
| Photographs, all eleven | ≤ 700 KB | 619 KB |
| First screen: the two opening photographs and all the code | ≤ 250 KB | about 135 KB |
| Markup, styles, script, compressed | ≤ 100 KB | about 45 KB, 18 of it the site's shared stylesheet |

Before fonts, as the budget says. `src/landing-test/landing.test.mjs`
fails if any limit is passed. A sharper second size for all eleven
photographs would break the first limit, so only the opening two get
one, once their originals arrive.

## 6. What the build changed

The page keeps the design. These are the differences:

- **The red bag stays in view on a phone.** The event card covered up
  to half of it. The card now sits lower.
- **All seven days are written out without JavaScript.** The design
  needed it to show more than one.
- **A skip link, and a shorter notice line**: the two "partly" lines in
  §2.
- **Keyboard focus is kept** when "I'll be there" or a day is chosen.
- **With reduced motion the story's button reads "Next picture"**, since
  nothing plays.
- **"Nothing for sale" is back** in "Who runs it", because the page now
  uses the live page's own sentence.
- **The CC BY and OpenStreetMap credits link to their licenses.**
- **Lantern, Grove and Pebble** draw the page in their own colors. The
  design was drawn in Morning Linen only.
