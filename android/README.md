# Android APK

GitHub Actions → Build Karate Dojo APK → select the successful run → Artifacts → Karate-Dojo-APK. Extract the downloaded ZIP and install the APK on Android. The workflow automatically runs when its build files change on the feature branch or main.

The Android app bundles the existing UI and progress tracker. It has separate Android app-private WebView storage; the website's records are unaffected and are NOT automatically copied. Before installing, download the website backup. On the Android app, open Accounts → Backup and restore → Choose backup file, select the JSON, and explicitly restore it. Check the records, then keep the original website and backup until satisfied. Backups and receipts use Android's file picker; bills can be shared manually from the saved PDF. No cleartext network or general storage permissions are required.

Earlier builds without signing secrets were debug-signed preview APKs. Their signing keys were not retained, so a different signing certificate cannot update them in place. Current unsigned runs only compile and do not publish an installable file. Do not uninstall to circumvent that without exporting an up-to-date backup. For reliable updates, configure a permanent private signing keystore as repository Actions secrets: DOJO_SIGNING_KEYSTORE_B64, DOJO_KEYSTORE_PASSWORD, DOJO_KEY_ALIAS and DOJO_KEY_PASSWORD. Never commit the keystore or passwords to GitHub. Keep the same package name and key across future upgrades.

The bundled web app uses an isolated HTTPS asset origin, a local PDF library, an origin-restricted native file-export bridge, and external browser/app navigation for reminder links. Actual device installation, import/export and offline behavior must be tested before adopting the APK for production. If the Android System WebView is too old for file export, update it or copy the backup instead.

## Mobile layout and parent progress reports

Earlier build #10 installs as **Karate Dojo Review** alongside the original APK; it uses a different app-private storage container. Export a fresh backup from the original app and restore it in the review app before checking the records. Do not uninstall the old app. The permanent release package ID remains unchanged.

The Reports tab defaults to monthly and lets each student switch to weekly or off. It shows pending reports for the last completed calendar period, allows current-period previews, prepares a PDF report for sharing and can open the saved parent chat, and records send confirmation separately. Instructors must review and press Send in WhatsApp and mark sent in Dojo; the offline application cannot dispatch messages on a background schedule.


## PDF reports and in-place update safety

Reports can be saved as PDF or shared via Android's document chooser. Choose the intended parent in WhatsApp, then confirm delivery manually in the app. A shared PDF is cached inside the app and old shared files are removed at future launches.

For an in-place update, the application ID and signing certificate must both match the installed copy; version code must increase. Use Actions repository variables DOJO_UPDATE_PACKAGE (the installed package ID) and DOJO_EXPECTED_CERT_SHA256 (the installed APK certificate digest from apksigner verify --print-certs), plus the original signing keystore secrets described above. The workflow compiles but does not publish any APK without these credentials; it refuses publication if the certificate differs. Never uninstall the old copy to bypass a signature mismatch. The previously generated preview signing keys were ephemeral and not retained; without one of those keys a safe in-place update to that preview is not possible.


## One-time permanent signing migration from build #4

Keep original Karate Dojo installed and export its latest JSON backup. The permanently signed app uses `com.shingaded70.karatedojo.stable` so it can be installed alongside the original without deleting data. It is displayed as Karate Dojo Stable. After restoring and verifying every record, continue using the stable copy; keep the original and backup until satisfied. Subsequent signed APKs for the stable package update it in place.

On the owner's phone in Termux, install `gh`, `openjdk-17`, and `curl`. Log in as shingaded70 with `gh auth login --hostname github.com --web`. Run `android/scripts/setup-permanent-signing.sh` from the review branch. The script generates a local password-protected keystore once, registers encrypted Actions secrets and the matching public digest, and refuses to replace any different existing signing identity. Keep the keystore and its password safely separate and never expose them in logs. Build workflow after the setup is complete.
