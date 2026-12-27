#!/data/data/com.termux/files/usr/bin/bash
# Run on the owner's phone, not on a CI runner. Never commit the keystore.
set -euo pipefail
umask 077
repo='shingaded70/karate-dojo'
package='com.shingaded70.karatedojo.stable'
alias='dojo'
dir="$HOME/karate-dojo-signing"
key="$dir/karate-dojo.jks"
for cmd in gh keytool base64 sha256sum; do
  command -v "$cmd" >/dev/null || { echo "Missing $cmd. Install gh and openjdk-17 first."; exit 1; }
done
gh auth status --hostname github.com >/dev/null
login=$(gh api user --jq '.login')
if [[ "$login" != shingaded70 ]]; then
  echo "Wrong GitHub account ($login). Sign into shingaded70 and rerun."
  exit 1
fi
mkdir -p "$dir"
chmod 700 "$dir"
read -rsp 'Enter a private signing password (at least 12 characters): ' DOJO_PASSWORD
printf '\n'
if [[ ${#DOJO_PASSWORD} -lt 12 ]]; then echo 'Use a password at least 12 characters long.'; exit 1; fi
export DOJO_PASSWORD
trap 'unset DOJO_PASSWORD again' EXIT
if [[ ! -f "$key" ]]; then
  read -rsp 'Confirm signing password: ' again
  printf '\n'
  [[ "$DOJO_PASSWORD" == "$again" ]] || { echo 'Passwords differ; run again.'; exit 1; }
  unset again
  keytool -genkeypair -alias "$alias" -keyalg RSA -keysize 3072 -sigalg SHA256withRSA \
    -validity 10000 -dname 'CN=Karate Dojo, O=Karate Dojo, C=IN' \
    -storetype JKS -keystore "$key" -storepass:env DOJO_PASSWORD -keypass:env DOJO_PASSWORD
else
  echo 'Existing signing key found. Reusing it; no new key will be generated.'
fi
chmod 600 "$key"
cert=$(keytool -exportcert -alias "$alias" -keystore "$key" -storepass:env DOJO_PASSWORD | sha256sum | awk '{print $1}')
[[ "$cert" =~ ^[0-9a-f]{64}$ ]] || { echo 'Could not calculate certificate fingerprint.'; exit 1; }
# Prevent replacing another permanent signing identity by mistake.
existing=$(gh variable get DOJO_EXPECTED_CERT_SHA256 --repo "$repo" 2>/dev/null || true)
existing=$(printf '%s' "$existing" | tr -d ': \r\n' | tr '[:upper:]' '[:lower:]')
if [[ -n "$existing" && "$existing" != "$cert" ]]; then
  echo 'A different signing identity is already configured. Stopped to protect future updates.'
  exit 1
fi
if [[ -z "$existing" ]] && gh secret list --repo "$repo" | grep -q '^DOJO_SIGNING_KEYSTORE_B64[[:space:]]'; then
  echo 'A signing key secret exists without a fingerprint. Stopped; check the repository configuration.'
  exit 1
fi
echo 'Registering encrypted signing secrets with the Karate Dojo repository...'
# Secrets enter gh via stdin, never as command-line values, source files or logs.
base64 -w0 "$key" | gh secret set DOJO_SIGNING_KEYSTORE_B64 --repo "$repo"
printf '%s' "$DOJO_PASSWORD" | gh secret set DOJO_KEYSTORE_PASSWORD --repo "$repo"
printf '%s' "$DOJO_PASSWORD" | gh secret set DOJO_KEY_PASSWORD --repo "$repo"
printf '%s' "$alias" | gh secret set DOJO_KEY_ALIAS --repo "$repo"
gh variable set DOJO_UPDATE_PACKAGE --repo "$repo" --body "$package"
gh variable set DOJO_EXPECTED_CERT_SHA256 --repo "$repo" --body "$cert"
echo
echo 'PERMANENT SIGNING READY'
echo "Private keystore: $key"
echo 'Keep an encrypted backup of the keystore and save the password in your password manager.'
echo 'Never send the keystore or password in chat or commit them to GitHub.'
echo 'Do not uninstall the original app. Tell your assistant signing is ready so the first permanent APK can be built.'
