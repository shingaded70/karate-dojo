# Android APK

GitHub Actions → Build Karate Dojo APK → select the successful run → Artifacts → Karate-Dojo-APK. Extract the downloaded ZIP and install the APK on Android. The workflow automatically runs when its build files change on the feature branch or main.

The Android app bundles the existing UI and progress tracker. It has separate Android app-private WebView storage; the website's records are unaffected and are NOT automatically copied. Before installing, download the website backup. On the Android app, open Accounts → Backup and restore → Choose backup file, select the JSON, and explicitly restore it. Check the records, then keep the original website and backup until satisfied. Backups and receipts use Android's file picker; bills can be shared manually from the saved PDF. No cleartext network or general storage permissions are required.

The first build without signing secrets is a debug-signed **preview** APK. A future build may use a different debug signing certificate and Android will reject an in-place update. Do not uninstall to circumvent that without exporting an up-to-date backup. For reliable updates, configure a permanent private signing keystore as repository Actions secrets: DOJO_SIGNING_KEYSTORE_B64, DOJO_KEYSTORE_PASSWORD, DOJO_KEY_ALIAS and DOJO_KEY_PASSWORD. Never commit the keystore or passwords to GitHub. Keep the same package name and key across future upgrades.

The bundled web app uses an isolated HTTPS asset origin, a local PDF library, an origin-restricted native file-export bridge, and external browser/app navigation for reminder links. Actual device installation, import/export and offline behavior must be tested before adopting the APK for production. If the Android System WebView is too old for file export, update it or copy the backup instead.

## Mobile layout and parent progress reports

The updated debug preview installs as **Karate Dojo Review** alongside the original APK; it uses a different app-private storage container. Export a fresh backup from the original app and restore it in the review app before checking the records. Do not uninstall the old app. The permanent release package ID remains unchanged.

The Reports tab defaults to monthly and lets each student switch to weekly or off. It shows pending reports for the last completed calendar period, allows current-period previews, prepares a WhatsApp message to the saved parent number, and records send confirmation separately. Instructors must review and press Send in WhatsApp and mark sent in Dojo; the offline application cannot dispatch messages on a background schedule.
