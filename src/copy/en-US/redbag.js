// The red bag landing page (src/landing-test/index.html; U14), in page
// order: only the words that page does not share. It names the live
// landing page's own keys (landing.*) wherever the sentence is the same,
// and the app's (event.*) wherever it draws the app, so neither can
// drift. Filled into the page at deploy (docs/page-copy.md).

export default {
  'redbag.hero.lede': "in·real·life is a community-driven way to find meetups on Bainbridge Island and to say you'll be there. You confirm, and then you show up. That is the whole thing.",

  // The story: two photographs and one event card, played once.
  'redbag.story.bag.alt': 'Someone in a gray jacket walks up to a round park table. A woman in a yellow coat smiles up at them, a red bag in front of her.',
  'redbag.story.hello.alt': 'Five people around the same kind of park table with coffees. A man in a hat stands with his arms open, and everyone is laughing.',
  'redbag.story.pause': 'Pause',
  'redbag.story.play': 'Play',
  'redbag.story.again': 'Play again',
  // Shown instead of Play when the visitor asks for reduced motion:
  // nothing plays, so the button steps through the pictures.
  'redbag.story.next': 'Next picture',
  'redbag.story.beatsLabel': 'The three parts of the story',
  'redbag.story.come.title': "Say you'll come.",
  'redbag.story.come.body': 'A first name, a place, a time.',
  'redbag.story.look.title': 'Look for the red bag.',
  'redbag.story.look.body': 'The host says how to find them.',
  'redbag.story.hello.title': 'Say hello.',
  'redbag.story.hello.body': 'That is where the app stops.',

  // The example event card, drawn four times on the page.
  'redbag.card.flag': 'Example',
  'redbag.card.when': 'Wed · 12:15 pm',
  'redbag.card.title': 'Lunch on the benches',
  'redbag.card.where': 'Waterfront Park, near the boat launch',
  'redbag.card.host': 'Hosted by {b:Amara}',
  'redbag.card.look': 'Look for the red bag.',

  // The example week. Invented meetups at real places, with stock
  // photographs. Changes from the focus groups land here.
  'redbag.week.note': 'Seven examples of the kind of thing neighbors propose. The places are real. The meetups are invented and the photographs are stock, so nobody here is a member.',
  'redbag.week.choose': 'Choose a day',
  'redbag.week.mon.short': 'Mon',
  'redbag.week.mon.when': '6:30 pm',
  'redbag.week.mon.title': 'Evening walk, Grand Forest west loop',
  'redbag.week.mon.meta': 'Mandus Olson Road trailhead · Hosted by {b:Sofia}',
  'redbag.week.mon.look': 'Look for the orange jacket.',
  'redbag.week.mon.alt': 'Four young friends in hats and coats crowd around a trail map, smiling, with autumn trees behind them.',
  'redbag.week.tue.short': 'Tue',
  'redbag.week.tue.when': '7:30 am',
  'redbag.week.tue.title': 'Coffee before the morning boat',
  'redbag.week.tue.meta': 'Pegasus Coffee House, Winslow · Hosted by {b:Daniel}',
  'redbag.week.tue.look': 'Look for the yellow coat.',
  'redbag.week.tue.alt': 'Five people in a cafe booth, leaning in over their coffees and listening to one of them.',
  'redbag.week.wed.short': 'Wed',
  'redbag.week.wed.when': '12:15 pm',
  'redbag.week.wed.title': 'Lunch on the benches',
  'redbag.week.wed.meta': 'Waterfront Park, near the boat launch · Hosted by {b:Amara}',
  'redbag.week.wed.look': 'Look for the red bag.',
  'redbag.week.wed.alt': 'Two women talking at a round park table, a red bag beside them.',
  'redbag.week.thu.short': 'Thu',
  'redbag.week.thu.when': '5:00 pm',
  'redbag.week.thu.title': 'An hour in the garden plots',
  'redbag.week.thu.meta': 'Battle Point Park, by the community garden · Hosted by {b:Linh}',
  'redbag.week.thu.look': 'Look for the yellow boots.',
  'redbag.week.thu.alt': 'Two people in coats and boots pulling up leeks in a garden, one passing a bunch to the other.',
  'redbag.week.fri.short': 'Fri',
  'redbag.week.fri.when': '5:30 pm',
  'redbag.week.fri.title': 'Dessert potluck, bring one to share',
  'redbag.week.fri.meta': 'Winslow Green, by the gazebo · Hosted by {b:Jo}',
  'redbag.week.fri.look': 'Look for the cupcakes.',
  'redbag.week.fri.alt': 'Five people laughing together on a deck above the rooftops. One of them, in a wheelchair, holds out a tray of cupcakes.',
  'redbag.week.sat.short': 'Sat',
  'redbag.week.sat.when': '2:00 pm',
  'redbag.week.sat.title': 'Book swap, one in and one out',
  'redbag.week.sat.meta': 'Bainbridge Public Library · Hosted by {b:Maya}',
  'redbag.week.sat.look': 'Look for the globe on the shelf.',
  'redbag.week.sat.alt': 'Two young friends with mugs in their hands, laughing on a gray couch in front of a bookshelf with a small globe on top.',
  'redbag.week.sun.short': 'Sun',
  'redbag.week.sun.when': '10:00 am',
  'redbag.week.sun.title': 'Sunday run, Gazzam Lake loop',
  'redbag.week.sun.meta': 'Gazzam Lake, Marshall Road entrance · Hosted by {b:Marcus}',
  'redbag.week.sun.look': 'Look for the striped hat.',
  'redbag.week.sun.alt': 'Three people jogging together under tall trees.',

  // What the app leaves out: a drawing of it, with the usual parts put
  // in and taken out again. The `add` lines are those usual parts, shown
  // in order to refuse them; the `gone` lines take their place.
  'redbag.absent.title': 'The faces are at the meetup.',
  'redbag.absent.lead': 'You will not see a photograph of anyone in the app. That is the design, and a few other things are missing on purpose. Each one is paired with what we do instead.',
  'redbag.absent.drawing.alt': 'An event card in the app: Lunch on the benches, hosted by Amara, look for the red bag. Dashed outlines mark what is not there: an inbox, a streak, a profile photo, a trending badge and an ad.',
  'redbag.absent.inbox.gone': 'no inbox',
  'redbag.absent.streak.add': "12-day streak! Don't lose it",
  'redbag.absent.streak.gone': 'nothing to keep up with',
  'redbag.absent.face.gone': 'no face',
  'redbag.absent.trending.add': 'Trending near you',
  'redbag.absent.trending.rank': '#1 this week',
  'redbag.absent.trending.gone': 'nothing trending',
  'redbag.absent.ad.add': 'Sponsored',
  'redbag.absent.ad.offer': '50% off, today only',
  'redbag.absent.ad.shop': 'Shop',
  'redbag.absent.ad.gone': 'no ads',
  'redbag.absent.putBack': 'Put it all back in',
  'redbag.absent.takeOut': 'Take it out again',
  'redbag.absent.faces.body': '{b:Instead:} a first name, and a line from the host on how to find the group. Your surname, address and phone number stay yours.',
  'redbag.absent.inbox.body': '{b:Instead:} the way to talk to someone is to go where they said they would be, and ask in person.',
  'redbag.absent.popular.body': "{b:Instead:} meetups are suggested by fit (what you enjoy, when you're free, the size of group you like) and never by how many are going.",
  'redbag.absent.keepUp.body': "{b:Instead:} a short list of what's coming up nearby, there when you want it. Miss a month and nothing happens to you.",
  'redbag.absent.ads.body': '{b:Instead:} we collect the minimum a meetup needs, and we publish how we decide things.',

  // The three steps' pictures (their words are landing.how.*).
  'redbag.how.join.question': 'What kinds of things do you {em:enjoy doing?}',
  'redbag.how.join.answer': 'Walking, mostly.',
  'redbag.how.join.stamp': 'BAINBRIDGE ISLAND · WASHINGTON ·',
  'redbag.how.join.lives': 'lives',
  'redbag.how.join.here': 'here',
  'redbag.how.pick.before': 'Tue · 7:30 am',
  'redbag.how.pick.after': 'Thu · 5:00 pm',
  'redbag.how.show.alt': 'The same group walking away through a park in autumn, talking and smiling. The red bag is over one shoulder.',

  'redbag.where.map.alt': "Outline of Bainbridge Island with the example week's places marked, and the ferry coming in from Seattle to Winslow.",
  'redbag.where.battlePoint': 'Battle Point Park',
  'redbag.where.grandForest': 'Grand Forest',
  'redbag.where.gazzam': 'Gazzam Lake',
  'redbag.where.library': 'Bainbridge Public Library',
  'redbag.where.winslow': 'Winslow and Eagle Harbor',
  'redbag.where.boat': 'the boat from Seattle',

  'redbag.close.alt': 'Across a park table, a young woman in a yellow hat laughs with the older man beside her, a warm cup between her hands.',

  // Photograph credits (U15; design/landing-red-bag-2026-12.md §4). The
  // links and their addresses are in render-copy.mjs, not here.
  'redbag.credits.photos': 'Photographs are stock images: Peter Kindersley, David Tett and others via Centre for Ageing Better (CC0); Hiking Adventures via ISO Republic (CC0); {disabledAndHere:Disabled And Here} ({ccBy:CC BY 4.0}, cropped and toned).',
  'redbag.credits.map': 'Island outline © {osm:OpenStreetMap} contributors.',
};
