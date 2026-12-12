#!/usr/bin/env bash
# Deploys the Worker + custom domain via the Cloudflare API (wrangler doesn't run on Termux), then pushes to GitHub.
set -euo pipefail
cd "$(dirname "$0")"
HOST="${HOST:-deargoogle.byteswamp.com}"; ZONE_NAME="${ZONE_NAME:-byteswamp.com}"; SVC="${SVC:-deargoogle}"; REPO="${REPO:-doomgle}"
API=https://api.cloudflare.com/client/v4
for p in curl jq git base64; do command -v "$p" >/dev/null || { command -v pkg >/dev/null && pkg install -y "$([ $p = base64 ] && echo coreutils || echo $p)"; }; done
read -rsp "Cloudflare API token: " CF_TOKEN </dev/tty; echo
read -rsp "GitHub token (repo scope): " GH_TOKEN </dev/tty; echo
read -rsp "Slack incoming webhook URL (https://hooks.slack.com/services/...): " SLACK_WEBHOOK </dev/tty; echo
case "$SLACK_WEBHOOK" in https://hooks.slack.com/*) ;; *) echo "That is not a Slack webhook URL"; exit 1;; esac
cf(){ curl -fsS -H "Authorization: Bearer $CF_TOKEN" "$@"; }
cfj(){ cf -H 'Content-Type: application/json' "$@"; }
CF_TOKEN=$(printf %s "$CF_TOKEN" | tr -d '[:space:]'); GH_TOKEN=$(printf %s "$GH_TOKEN" | tr -d '[:space:]'); SLACK_WEBHOOK=$(printf %s "$SLACK_WEBHOOK" | tr -d '[:space:]')
read -rp "Cloudflare Account ID (32 characters; it's in the dashboard URL after dash.cloudflare.com/): " ACC </dev/tty
[[ "$ACC" =~ ^[a-f0-9]{32}$ ]] || { echo "That doesn't look like an account ID"; exit 1; }
vf(){ curl -sS -H "Authorization: Bearer $CF_TOKEN" "$1"; }
V=$(vf "$API/accounts/$ACC/tokens/verify"); [ "$(jq -r '.success' <<<"$V" 2>/dev/null)" = true ] || { V=$(vf "$API/user/tokens/verify"); [ "$(jq -r '.success' <<<"$V" 2>/dev/null)" = true ] || { echo "Cloudflare rejected the token: $(jq -r '.errors[0].message // "no message"' <<<"$V" 2>/dev/null) (token is ${#CF_TOKEN} chars; a real API token is ~40)"; echo "Use an API TOKEN, not the Global API Key. Paste only the token, no 'Bearer '."; exit 1; }; }
cf "$API/accounts/$ACC" | jq -e .success >/dev/null || { echo "This token can't access account $ACC (add Account Settings:Read, and create the token under that account)"; exit 1; }
ZID=$(cf "$API/zones?name=$ZONE_NAME&account.id=$ACC" | jq -r '.result[0].id // empty'); [ -n "$ZID" ] || { echo "Zone $ZONE_NAME not found in this Cloudflare account"; exit 1; }
KV=$(cf "$API/accounts/$ACC/storage/kv/namespaces?per_page=100" | jq -r '.result[]|select(.title=="deargoogle-visits")|.id' | head -1)
[ -n "$KV" ] || KV=$(cfj -X POST -d '{"title":"deargoogle-visits"}' "$API/accounts/$ACC/storage/kv/namespaces" | jq -r .result.id)
if [ -f .report_key ]; then RK=$(cat .report_key); else RK=$(head -c 48 /dev/urandom | base64 | tr -dc A-Za-z0-9 | head -c 40); (umask 077; printf %s "$RK" > .report_key); fi
{ printf 'export default '; jq -Rs . letter.txt; } > letter.js
META=$(mktemp); chmod 600 "$META"; trap 'rm -f "$META"' EXIT
jq -n --arg kv "$KV" --arg a "$SLACK_WEBHOOK" --arg c "$RK" '{main_module:"worker.js",compatibility_date:"2025-01-01",bindings:[{type:"kv_namespace",name:"KV",namespace_id:$kv},{type:"secret_text",name:"SLACK_WEBHOOK",text:$a},{type:"secret_text",name:"REPORT_KEY",text:$c}]}' > "$META"
cf -X PUT "$API/accounts/$ACC/workers/scripts/$SVC" -F "metadata=@$META;type=application/json" -F "worker.js=@worker.js;type=application/javascript+module" -F "letter.js=@letter.js;type=application/javascript+module" | jq -e .success >/dev/null && echo "Worker uploaded"
cfj -X PUT -d "$(jq -n --arg h "$HOST" --arg s "$SVC" --arg z "$ZID" '{hostname:$h,service:$s,zone_id:$z,environment:"production"}')" "$API/accounts/$ACC/workers/domains" | jq -e .success >/dev/null && echo "Domain attached: $HOST"
curl -fsS -X POST -H 'Content-type: application/json' --data "{\"text\":\"Deploy OK: $HOST is live. Notifications are working.\"}" "$SLACK_WEBHOOK" >/dev/null && echo "Slack test sent" || echo "WARNING: Slack test failed (check the webhook URL)"
GU=$(curl -fsS -H "Authorization: Bearer $GH_TOKEN" https://api.github.com/user | jq -r .login)
BR=$(curl -sS -H "Authorization: Bearer $GH_TOKEN" "https://api.github.com/repos/$GU/$REPO" | jq -r '.default_branch // empty'); [ -n "$BR" ] || { echo "Repo $GU/$REPO not found, or the token can't access it"; exit 1; }
git init -q 2>/dev/null || true; git symbolic-ref HEAD "refs/heads/$BR"
git add worker.js letter.txt deploy.sh README.md .gitignore patch.py
git -c user.name="$GU" -c user.email="$GU@users.noreply.github.com" commit -qm "Deploy $(date -u +%F)" || true
git remote remove origin 2>/dev/null || true; git remote add origin "https://github.com/$GU/$REPO.git"
AUTH=$(printf '%s:%s' "$GU" "$GH_TOKEN" | base64 | tr -d '\n')
GHX=(-c "http.extraheader=Authorization: Basic $AUTH")
git "${GHX[@]}" fetch -q origin "$BR" 2>/dev/null && git -c user.name="$GU" -c user.email="$GU@users.noreply.github.com" merge -q --allow-unrelated-histories -X ours "origin/$BR" -m "Sync with remote" || true
git "${GHX[@]}" push -u origin "$BR" && echo "Pushed to github.com/$GU/$REPO"
unset CF_TOKEN GH_TOKEN SLACK_WEBHOOK AUTH
echo; echo "Live:   https://$HOST"
echo "Test:   https://$HOST/?k=$RK   (acts like a Google visit; opens notifications + tracking)"
echo "Report: https://$HOST/report?key=$RK"
echo "Report key saved in .report_key (not committed). DNS/cert for a new hostname can take a minute."
