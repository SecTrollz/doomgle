# doomgle
Cloudflare Worker serving the letter at deargoogle.byteswamp.com. Google-network visitors get tracking + a Slack alert and read/skimmed/ignored summary; everyone else gets plain HTML.
Run `bash deploy.sh` (Termux). Paste a Cloudflare API token and a GitHub token. The script deploys from these files, pushes them here, and verifies the live site.
Cloudflare token: Workers Scripts:Edit, Workers KV Storage:Edit, Account Settings:Read, Zone:Read, DNS:Edit (account 4bbe9710..., zone byteswamp.com). GitHub token: access to this repo with Contents write.
Report: /report?key=<REPORT_KEY>
