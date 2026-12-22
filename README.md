# Run of show builder

![Run of show builder screenshot](docs/screenshot.png)

I built this because every run of show I've worked from was a spreadsheet where someone changed one duration and forgot to fix the twenty start times under it. Here you type durations and the times work themselves out. Pin the things that can't move (lunch, the stream slot, the venue curfew) and it shows you the gap or the overlap right away, plus how far past the hard out you are.

## What it does

- Event header: name, date, venue, crew call, doors, show start, hard out, contacts
- Rows with segment, duration, on stage, location, owner, and cues for mic, slides, video, lighting and audio, plus notes
- Start times calculated from durations, with optional fixed start times
- Buffers, insert, duplicate, delete, drag to reorder (or arrow keys on the handle), undo
- Running total and an overrun warning against the hard out
- Six templates: conference keynote day, gala dinner, product launch, wedding reception, live stream show, sponsor activation
- Live mode for the stage manager's tablet: big current and next segment, countdown, over/under tracking. Press GO per cue, or let it follow the clock
- Cue sheet views: full, AV crew, presenters (filter to one person), simple
- Landscape print with the header repeated on every page and a printed-at time
- CSV and JSON export/import, copy as plain text, share link
- Autosaves in your browser, works offline after the first load

## Privacy

Everything happens in your browser. No accounts, no analytics, no cookies. Your run of show is saved in localStorage on your own device. Share links carry the data compressed in the `#` part of the URL, which browsers don't send to the server.

## How it works

Plain HTML, CSS and JavaScript. No build step, no libraries. Share links use the browser's built-in `CompressionStream` (deflate) and base64url. A small service worker caches the page so it still opens if the venue wifi dies.

## Run locally

```
python3 -m http.server
```

Then open http://localhost:8000.

## Sources

There's no official standard for a run of show, so the guidance on the page is common practice from event and AV work, labelled that way. For the definitions and the agenda vs run of show comparison I checked these (last checked 2026-10-21):

- Sessionboard, run of show template: https://www.sessionboard.com/templates/run-of-show-template
- Swapcard, run of show guide: https://www.swapcard.com/blog/run-of-show
- Webex Events, run of show template: https://blog.webex.com/event-management/run-of-show-template/

## License

MIT. See [LICENSE](LICENSE).

Made by [Ahmed Mahmoud](https://github.com/mizoz) in Calgary.
