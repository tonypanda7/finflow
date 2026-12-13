#!/usr/bin/env bash
#
# deploy-apk.sh — download a built FinFlow APK and publish it on the VM
#
# Usage:
#   ./scripts/deploy-apk.sh <EAS_ARTIFACT_URL>
#   ./scripts/deploy-apk.sh --file /path/to/app.apk
#   ./scripts/deploy-apk.sh            # auto-pick newest EAS build via eas-cli
#
# What it does:
#   1. Obtains the .apk (download URL, local file, or latest EAS build)
#   2. Verifies it is a real APK
#   3. Uploads it to the VM -> /var/www/finflow-dl/finflow.apk
#   4. Sets ownership/permissions and verifies over HTTPS
#
# Requirements:
#   - `ssh oracle` must work (SSH alias to the VM)
#   - curl
#   - (optional) eas-cli for the auto-pick mode
#
set -euo pipefail

# ---- config ----
SSH_ALIAS="${FINFLOW_SSH:-oracle}"
REMOTE_DIR="/var/www/finflow-dl"
REMOTE_FILE="${REMOTE_DIR}/finflow.apk"
PUBLIC_URL="https://dl.finflow.tonypanda.in/finflow.apk"
TMP_DIR="$(mktemp -d)"
LOCAL_APK="${TMP_DIR}/finflow.apk"

cleanup() { rm -rf "${TMP_DIR}"; }
trap cleanup EXIT

log()  { printf '\033[1;36m[deploy-apk]\033[0m %s\n' "$*"; }
die()  { printf '\033[1;31m[deploy-apk] ERROR:\033[0m %s\n' "$*" >&2; exit 1; }

# ---- 1. obtain the apk ----
case "${1:-}" in
  --file)
    [ -n "${2:-}" ] || die "--file needs a path"
    [ -f "$2" ] || die "file not found: $2"
    log "using local file: $2"
    cp "$2" "$LOCAL_APK"
    ;;
  "" )
    log "no URL given — querying latest EAS build via eas-cli"
    command -v eas >/dev/null 2>&1 || die "eas-cli not found; pass an artifact URL instead"
    URL="$(eas build:list --platform android --limit 1 --json 2>/dev/null \
      | python3 -c 'import sys,json;b=json.load(sys.stdin)[0];print((b.get("artifacts") or {}).get("buildUrl") or "")')"
    [ -n "$URL" ] || die "could not find a finished android build URL"
    log "latest build artifact: $URL"
    curl -fL --retry 3 --max-time 300 -o "$LOCAL_APK" "$URL" || die "download failed"
    ;;
  * )
    log "downloading: $1"
    curl -fL --retry 3 --max-time 300 -o "$LOCAL_APK" "$1" || die "download failed"
    ;;
esac

# ---- 2. verify it's a real APK ----
[ -s "$LOCAL_APK" ] || die "apk is empty"
if command -v file >/dev/null 2>&1; then
  DESC="$(file -b "$LOCAL_APK")"
  case "$DESC" in
    *"Android package"*|*"Zip archive"*) log "verified: $DESC" ;;
    *) die "not an APK: $DESC" ;;
  esac
fi
if command -v unzip >/dev/null 2>&1; then
  unzip -l "$LOCAL_APK" | grep -q 'AndroidManifest.xml' || die "missing AndroidManifest.xml"
fi
SIZE_H="$(du -h "$LOCAL_APK" | cut -f1)"
log "apk size: $SIZE_H"

# ---- 3. upload to VM ----
log "uploading to ${SSH_ALIAS}:${REMOTE_FILE}"
scp -q "$LOCAL_APK" "${SSH_ALIAS}:/tmp/finflow.apk" || die "scp failed"
ssh "$SSH_ALIAS" "set -e
  sudo mkdir -p '${REMOTE_DIR}'
  sudo mv /tmp/finflow.apk '${REMOTE_FILE}'
  OWNER=\$(id -u caddy >/dev/null 2>&1 && echo caddy:caddy || echo www-data:www-data)
  sudo chown \$OWNER '${REMOTE_FILE}'
  sudo chmod 644 '${REMOTE_FILE}'
" || die "remote install failed"

# ---- 4. verify over HTTPS ----
log "verifying ${PUBLIC_URL}"
HEAD="$(curl -sI --max-time 20 "$PUBLIC_URL" || true)"
echo "$HEAD" | grep -qi 'HTTP/.* 200' || die "public URL not returning 200"
echo "$HEAD" | grep -qi 'application/vnd.android.package-archive' \
  || log "WARNING: content-type is not the APK mime (check Caddyfile)"
REMOTE_LEN="$(echo "$HEAD" | awk -F': ' 'tolower($1)=="content-length"{print $2}' | tr -d '\r')"
LOCAL_LEN="$(wc -c < "$LOCAL_APK")"
[ "$REMOTE_LEN" = "$LOCAL_LEN" ] && log "size matches ($LOCAL_LEN bytes)" \
  || log "WARNING: size mismatch (remote=${REMOTE_LEN:-?} local=$LOCAL_LEN)"

log "done ✅  →  ${PUBLIC_URL}"
