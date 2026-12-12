# deargoogle

Cloudflare Worker serving the letter. Only visitors from Google networks (AS15169, AS396982, etc.) get the tracking script; everyone else sees plain HTML with no tracking.

Run from Termux: `bash deploy.sh` (asks for Cloudflare token, GitHub token, Slack incoming-webhook URL; nothing is stored in the repo).

Cloudflare token permissions: Workers Scripts:Edit, Workers KV Storage:Edit, Zone:Read, DNS:Edit (zone byteswamp.com), Account Settings:Read.
GitHub token: `repo` scope, repo `doomgle` (must already exist). Slack: create an app at https://api.slack.com/apps?new_app=1, turn on Incoming Webhooks, add one to a channel, copy the URL.

Alerts: (1) when a Google IP opens the page, (2) a summary whenever they hide/close the page: time on page, attentive time vs time needed (238 wpm), scroll depth, per-section dwell, minimize/tab-hide count, copies, and a READ / SKIMMED / NOT READ verdict.
Full history: `/report?key=<REPORT_KEY>` (JSON, kept 90 days).

Limits: Google Cloud/crawler IPs also match, so check the UA in the alert. Browsers can't report a literal "minimize": tab-hidden is the signal. If a browser dies without firing pagehide, you still get the data up to the last 10s tick in /report.
