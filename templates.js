// Starter templates. Durations are minutes (decimals ok), fixed = "HH:MM" anchor.
// Row shorthand: [title, minutes, who, loc, {mic, slides, video, light, audio, notes, owner, fixed, buf}]
(function () {
  function rows(list) {
    return list.map(function (r) {
      var o = r[4] || {};
      return {
        type: o.buf ? 'buf' : 'seg',
        title: r[0], dur: Math.round(r[1] * 60), who: r[2] || '', loc: r[3] || '',
        fixed: o.fixed || '', mic: o.mic || '', slides: o.slides || '', video: o.video || '',
        light: o.light || '', audio: o.audio || '', notes: o.notes || '', owner: o.owner || ''
      };
    });
  }

  window.ROS_TEMPLATES = {
    conference: {
      label: 'Conference keynote day',
      event: { name: 'Annual Conference: Day 1', date: '', venue: 'Main Hall', call: '06:30', doors: '08:00', start: '08:00', end: '17:00',
        contacts: 'Show caller: Sam Lee, 403 555 0101\nTechnical director: Priya Shah, 403 555 0102\nStage manager: Dan Ortiz, 403 555 0103' },
      rows: rows([
        ['Walk-in: holding slide + music', 30, '', 'Main stage', { slides: 'Holding loop', audio: 'Walk-in playlist', light: 'Preset 1 house full', owner: 'TD', notes: 'Doors at 08:00. Coffee in foyer.' }],
        ['Voice of God: phones, exits, welcome', 2, 'VOG (offstage)', 'Booth', { mic: 'VOG mic', audio: 'Fade walk-in under', light: 'House to half', owner: 'Show caller' }],
        ['Opening video', 3, '', 'Main stage', { video: 'VID-01 opener', light: 'House out', audio: 'Video playback', owner: 'Video op' }],
        ['MC welcome + housekeeping', 7, 'MC', 'Main stage, lectern', { mic: 'HH1 + lectern', slides: 'Deck MC s1-6', light: 'Stage wash, lectern special', audio: 'Walk-on sting', owner: 'Stage manager' }],
        ['Opening keynote', 35, 'Keynote speaker', 'Main stage, centre', { mic: 'Lav 1', slides: 'Deck KN1 (speaker laptop via switcher)', light: 'Full stage wash', audio: 'Walk-on sting', notes: 'Confidence monitor shows next slide + timer.', owner: 'Stage manager' }],
        ['Keynote Q&A', 10, 'Keynote speaker + MC', 'Main stage', { mic: 'Lav 1, HH1, aisle mics A/B', slides: 'Q&A slide', notes: 'Runners on aisle mics. MC wraps at 2 min.', owner: 'Stage manager' }],
        ['Changeover', 3, '', '', { buf: true }],
        ['Panel: the year ahead', 40, 'Moderator + 3 panellists', 'Main stage, 4 chairs', { mic: 'Lav 2-5', slides: 'Panel title + names', light: 'Panel wash', audio: 'Walk-on sting', notes: 'Name lower thirds on IMAG.', owner: 'Stage manager' }],
        ['Morning break', 20, '', 'Foyer', { fixed: '10:15', slides: 'Break countdown', audio: 'Break playlist', light: 'House full', owner: 'TD' }],
        ['Sponsor spotlight', 5, 'Sponsor rep', 'Main stage, lectern', { mic: 'Lectern', video: 'VID-02 sponsor 60s', slides: 'Sponsor logo', owner: 'Show caller' }],
        ['Keynote 2', 40, 'Guest speaker', 'Main stage', { mic: 'Lav 1', slides: 'Deck KN2', light: 'Full stage wash', owner: 'Stage manager' }],
        ['Lightning talks (4 x 8 min)', 35, '4 speakers', 'Main stage, lectern', { mic: 'Lectern + HH1', slides: 'Combined deck LT1-4', audio: 'Timer chime at 7 min', notes: 'Speakers wait in front row. Hard cut at 8 min each.', owner: 'Stage manager' }],
        ['Hold for lunch', 5, '', '', { buf: true }],
        ['Lunch', 60, '', 'Ballroom B', { fixed: '12:00', slides: 'Lunch + afternoon agenda', audio: 'Lunch playlist', owner: 'Event lead' }],
        ['Breakout sessions (3 rooms)', 50, 'Breakout speakers', 'Rooms 101-103', { mic: 'Room lav + HH', slides: 'Room laptops', notes: 'Room hosts start on time even if half full.', owner: 'Room hosts' }],
        ['Changeover', 10, '', '', { buf: true, notes: 'Room turn + walk back to main hall' }],
        ['Afternoon keynote', 35, 'Keynote speaker 3', 'Main stage', { fixed: '14:00', mic: 'Lav 1', slides: 'Deck KN3', owner: 'Stage manager' }],
        ['Afternoon break', 20, '', 'Foyer', { slides: 'Break countdown', audio: 'Break playlist', owner: 'TD' }],
        ['Fireside chat', 30, 'Host + guest', 'Main stage, 2 chairs', { mic: 'Lav 2, Lav 3', light: 'Warm wash', owner: 'Stage manager' }],
        ['Closing remarks + day 2 preview', 10, 'MC', 'Main stage, lectern', { mic: 'HH1', slides: 'Deck MC s7-10', owner: 'Stage manager' }],
        ['Walk-out', 5, '', 'Main stage', { audio: 'Walk-out playlist', light: 'House full', slides: 'Thank you + reception info', owner: 'TD' }],
        ['Networking reception', 60, '', 'Foyer', { audio: 'Background playlist', owner: 'Event lead' }]
      ])
    },

    gala: {
      label: 'Gala dinner',
      event: { name: 'Foundation Gala', date: '', venue: 'Grand Ballroom', call: '14:00', doors: '18:00', start: '18:00', end: '23:00',
        contacts: 'Producer: Alex Kim, 587 555 0110\nCatering captain: Rosa, 587 555 0111\nAV lead: Marcus, 587 555 0112' },
      rows: rows([
        ['Cocktail reception', 60, 'Jazz trio', 'Foyer', { audio: 'Band (own PA)', light: 'Foyer warm', notes: 'Silent auction open.', owner: 'Event lead' }],
        ['Chimes + guests to seats', 15, '', 'Ballroom', { audio: 'Chime x3, then seating playlist', light: 'House full, table pin spots', owner: 'Producer' }],
        ['Voice of God welcome', 1, 'VOG (offstage)', 'Booth', { fixed: '19:15', mic: 'VOG mic', light: 'House to half', owner: 'Producer' }],
        ['MC welcome', 5, 'MC', 'Stage, lectern', { mic: 'Lectern + HH1 spare', slides: 'Gala title', light: 'Lectern special', audio: 'Walk-on sting', owner: 'Stage manager' }],
        ['Land acknowledgement', 2, 'MC', 'Stage, lectern', { mic: 'Lectern', owner: 'Stage manager' }],
        ['Opening toast', 3, 'Board chair', 'Stage, lectern', { mic: 'Lectern', notes: 'Servers have glasses filled before cue.', owner: 'Catering captain' }],
        ['First course served', 25, '', 'Ballroom', { audio: 'Dinner playlist', light: 'Dinner look', owner: 'Catering captain' }],
        ['Mission video', 4, '', 'Screens', { video: 'VID-01 mission story', light: 'House to quarter', owner: 'AV lead' }],
        ['Keynote', 12, 'Guest speaker', 'Stage, lectern', { mic: 'Lav 1', slides: 'Speaker slides', owner: 'Stage manager' }],
        ['Main course served', 35, '', 'Ballroom', { audio: 'Dinner playlist', notes: 'No stage content while plates go down.', owner: 'Catering captain' }],
        ['Awards', 25, 'MC + presenters + recipients', 'Stage', { mic: 'Lectern, HH1, HH2', slides: 'Award slides 1-5', video: 'Recipient clips', audio: 'Award stings', light: 'Stage wash + lectern', notes: 'Recipients seated at tables 1-3 for quick access.', owner: 'Stage manager' }],
        ['Paddle raise', 15, 'Auctioneer', 'Stage', { mic: 'HH1', slides: 'Fund-a-need levels', owner: 'Producer', notes: 'Spotters at tables with tally sheets.' }],
        ['Dessert + band starts', 5, 'Band', 'Dance floor', { audio: 'Band', light: 'Dance look', owner: 'AV lead' }],
        ['Dancing', 70, 'Band', 'Dance floor', { owner: 'Producer' }],
        ['Last call + silent auction closes', 15, 'MC', 'Stage', { mic: 'HH1', slides: 'Auction pickup info', owner: 'Event lead' }],
        ['House lights up, goodnight', 5, '', 'Ballroom', { light: 'House full', audio: 'Walk-out playlist', owner: 'AV lead' }]
      ])
    },

    launch: {
      label: 'Product launch',
      event: { name: 'Product Launch Event', date: '', venue: 'Studio + livestream', call: '07:00', doors: '09:30', start: '10:00', end: '11:45',
        contacts: 'Producer: Jordan, 780 555 0120\nStream engineer: Mei, 780 555 0121\nPR lead: Chris, 780 555 0122' },
      rows: rows([
        ['Stream countdown', 5, '', 'Stream', { video: 'Countdown 5:00', audio: 'Countdown music', notes: 'Stream goes live at T-5.', owner: 'Stream engineer' }],
        ['Cold open video', 2, '', 'Screens + stream', { video: 'VID-01 cold open', light: 'Blackout to stage reveal', owner: 'Video op' }],
        ['CEO walk-on + why we built this', 8, 'CEO', 'Stage centre', { mic: 'Lav 1', slides: 'Deck s1-8', light: 'Full stage', audio: 'Walk-on sting', owner: 'Stage manager' }],
        ['Product reveal', 4, 'CEO', 'Stage centre', { slides: 'Reveal slide', video: 'VID-02 hero film', light: 'Reveal cue LX 12', audio: 'Hit + music bed', notes: 'Unit under cloth on plinth SL.', owner: 'Stage manager' }],
        ['Live demo', 12, 'Head of product', 'Demo table SR', { mic: 'Lav 2', slides: 'Demo laptop on switcher input 3', notes: 'Backup recorded demo VID-03 ready if anything fails.', owner: 'TD' }],
        ['Customer story', 3, '', 'Screens + stream', { video: 'VID-04 customer', owner: 'Video op' }],
        ['Pricing + availability', 5, 'CEO', 'Stage centre', { mic: 'Lav 1', slides: 'Deck s9-12', notes: 'Embargo lifts as this slide goes up.', owner: 'PR lead' }],
        ['Q&A (press + chat)', 12, 'CEO + Head of product', 'Stage, 2 stools', { mic: 'Lav 1, Lav 2, HH press', notes: 'Chat questions fed to MC tablet.', owner: 'Producer' }],
        ['Close + call to action', 3, 'CEO', 'Stage centre', { slides: 'URL + QR', owner: 'Stage manager' }],
        ['Stream end slate', 1, '', 'Stream', { video: 'End slate', audio: 'Outro music', owner: 'Stream engineer' }],
        ['Hands-on demo stations + press interviews', 45, 'Product team', 'Demo area', { notes: 'Interview schedule held by PR lead.', owner: 'PR lead' }]
      ])
    },

    wedding: {
      label: 'Wedding reception',
      event: { name: 'Wedding Reception', date: '', venue: 'Reception hall', call: '15:00', doors: '17:00', start: '17:00', end: '00:30',
        contacts: 'Planner: Nadia, 403 555 0130\nDJ: Kevin, 403 555 0131\nVenue manager: Tom, 403 555 0132' },
      rows: rows([
        ['Cocktail hour', 60, '', 'Patio', { audio: 'Cocktail playlist', notes: 'Couple on photos with photographer.', owner: 'Planner' }],
        ['Guests to seats', 15, '', 'Hall', { audio: 'Seating playlist', owner: 'DJ' }],
        ['Wedding party entrance', 5, 'Wedding party', 'Hall', { mic: 'DJ mic', audio: 'Entrance song', light: 'Dance floor spots', owner: 'DJ' }],
        ['Couple entrance', 2, 'Couple', 'Hall', { audio: 'Couple entrance song', owner: 'DJ' }],
        ['Welcome from MC', 5, 'MC', 'Head table', { mic: 'Wireless HH', owner: 'Planner' }],
        ['Dinner service', 60, '', 'Hall', { fixed: '18:30', audio: 'Dinner playlist', owner: 'Venue manager' }],
        ['Speeches', 30, 'Parents, best man, maid of honour', 'Head table', { mic: 'Wireless HH', notes: 'Ask each speaker to keep it under 5 min.', owner: 'MC' }],
        ['Cake cutting', 5, 'Couple', 'Cake table', { audio: 'Cake song', owner: 'Planner' }],
        ['First dance', 4, 'Couple', 'Dance floor', { audio: 'First dance song', light: 'Spotlight', owner: 'DJ' }],
        ['Parent dances', 6, 'Couple + parents', 'Dance floor', { audio: 'Parent dance songs', owner: 'DJ' }],
        ['Open dancing', 120, '', 'Dance floor', { audio: 'DJ set', light: 'Party lights', owner: 'DJ' }],
        ['Late night snack', 15, '', 'Buffet', { fixed: '22:30', owner: 'Venue manager' }],
        ['Dancing continues', 75, '', 'Dance floor', { audio: 'DJ set', owner: 'DJ' }],
        ['Last song', 5, 'Everyone', 'Dance floor', { audio: 'Last song', owner: 'DJ' }],
        ['Send-off', 10, 'Couple', 'Front doors', { notes: 'Sparklers handed out at 23:55.', owner: 'Planner' }]
      ])
    },

    stream: {
      label: 'Live stream show',
      event: { name: 'Weekly Live Show', date: '', venue: 'Studio A', call: '10:30', doors: '', start: '11:55', end: '12:35',
        contacts: 'Director: Lina, 587 555 0140\nHost: Omar\nChat moderator: Bea' },
      rows: rows([
        ['Pre-show countdown', 5, '', 'Stream', { video: 'Countdown slate', audio: 'Countdown music', notes: 'Go live at T-5. Check chat and audio meters.', owner: 'Director' }],
        ['Intro stinger', 0.25, '', 'Stream', { video: 'Stinger 15s', audio: 'Stinger audio', owner: 'Director' }],
        ['Host open + agenda', 2, 'Host', 'Desk cam 1', { mic: 'Host lav', slides: 'Lower third: host', owner: 'Director' }],
        ['Interview', 10, 'Host + guest (remote)', 'Desk + remote', { mic: 'Host lav, guest via call', video: 'Two-box layout', notes: 'Guest joined in green room at 11:40.', owner: 'Producer' }],
        ['Sponsor read', 1, 'Host', 'Desk cam 1', { slides: 'Sponsor lower third', video: 'Sponsor bug', notes: 'Read script verbatim.', owner: 'Producer' }],
        ['Demo segment', 7, 'Host', 'Screen share', { video: 'Screen capture input', owner: 'Director' }],
        ['Viewer Q&A', 6, 'Host + guest', 'Desk + remote', { notes: 'Moderator pins questions in overlay.', owner: 'Chat moderator' }],
        ['Wrap + next week tease', 1.5, 'Host', 'Desk cam 1', { slides: 'Next week slate', owner: 'Director' }],
        ['End slate', 0.5, '', 'Stream', { video: 'End slate', audio: 'Outro music', owner: 'Director' }]
      ])
    },

    sponsor: {
      label: 'Sponsor activation',
      event: { name: 'Sponsor Lounge Activation', date: '', venue: 'Festival grounds, Zone C', call: '06:30', doors: '11:00', start: '07:00', end: '20:00',
        contacts: 'Activation lead: Taylor, 403 555 0150\nBrand manager: Jess, 403 555 0151\nSite ops: Raj, 403 555 0152' },
      rows: rows([
        ['Build + branding install', 180, 'Crew', 'Zone C', { notes: 'Power and wifi check before 10:00.', owner: 'Site ops' }],
        ['Staff briefing', 15, 'Brand ambassadors', 'Lounge', { notes: 'Talking points, lead capture tablets, giveaway rules.', owner: 'Activation lead' }],
        ['Final walkthrough + photos for sponsor', 15, '', 'Lounge', { owner: 'Brand manager' }],
        ['Hold for gates', 30, '', '', { buf: true }],
        ['Gates open: lounge live', 60, 'Ambassadors', 'Lounge', { fixed: '11:00', audio: 'Lounge playlist', video: 'Brand loop on LED wall', owner: 'Activation lead' }],
        ['Product demo slot 1', 20, 'Product specialist', 'Demo bar', { mic: 'Headset', owner: 'Activation lead' }],
        ['Social content capture', 30, 'Content creator', 'Photo wall', { notes: 'Shot list from brand manager.', owner: 'Brand manager' }],
        ['Giveaway draw 1', 10, 'Host', 'Lounge stage', { fixed: '13:00', mic: 'HH1', video: 'Draw graphic', owner: 'Activation lead' }],
        ['Lounge open', 120, 'Ambassadors', 'Lounge', { owner: 'Activation lead' }],
        ['Meet + greet', 45, 'Guest talent', 'Photo wall', { fixed: '15:30', notes: 'Line cut-off at 16:00. Security on line.', owner: 'Brand manager' }],
        ['Product demo slot 2', 20, 'Product specialist', 'Demo bar', { mic: 'Headset', owner: 'Activation lead' }],
        ['Giveaway draw 2 (grand prize)', 15, 'Host', 'Lounge stage', { fixed: '17:00', mic: 'HH1', video: 'Grand prize graphic', owner: 'Activation lead' }],
        ['Lounge open', 75, 'Ambassadors', 'Lounge', { owner: 'Activation lead' }],
        ['Lead export + recap photos', 15, '', 'Lounge', { notes: 'Export leads before tablets are packed.', owner: 'Brand manager' }],
        ['Close + teardown starts', 30, 'Crew', 'Zone C', { owner: 'Site ops' }]
      ])
    }
  };
})();
