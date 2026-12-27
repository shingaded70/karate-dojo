# Dojo Manager

A local-first karate dojo manager for students, fees, attendance, tournaments, accounts, syllabus and techniques.

## Install on Android

Open the existing HTTPS site in Chrome in the same browser profile as your records. Tap **Install app** in the header. If the installation prompt is unavailable, use Chrome's menu and choose Install app or Add to Home screen. The installed PWA opens in standalone mode, using the existing app icons. This is not a separately signed APK.

The app shell works offline after a successful service-worker installation. Existing PDF generation uses jsPDF from a CDN and may need internet access.

## Student progress

Under Students, open any profile to view the current belt, attendance since admission, skill scores, monthly assessment trends and instructor remarks. Enter six scores between 0 and 100 and save an assessment. The history is retained on the individual student. Record a new belt with a grading date and remarks; changes via the existing student edit form also produce a history entry. No historical assessments are fabricated.

Performance is the unweighted average of six scores. Monthly performance averages all assessments recorded in that month, and months without assessments show no score. Attendance counts recorded class days since admission; days without any attendance record are not assumed to be classes. Existing belt order is kept.

## Data safety and privacy

- The existing `dojo-manager-v1` localStorage key, site URL, manifest identity and student IDs are unchanged. New fields are optional, per student, and included in existing backups; no data migration or server is required.
- **Before deploying**, download a complete JSON backup from Accounts > Backup and restore and store it securely. Check the backup contains your expected students, fees, attendance and accounts. Keep the original until verification is complete.
- Open the deployed version from the same origin and browser profile, check existing records, then install. Moving to another origin, browser or device requires manual backup/restore; clearing browser data or uninstalling can remove local records. Do not clear site data to fix installation.
- Restore replaces existing data, including progress. A pre-restore copy is written first and restoration is refused if it cannot be saved. Do not restore an older file over new progress unless intended.
- Access is local to the device/browser. The app has no server-side login or individual parent/student accounts, nor encrypted database. Use an instructor-controlled device and OS screen lock. Backups contain private information, so do not share them publicly. Existing third-party PDF and font resources are still used; no new remote service receives progress records.
- Service-worker cache is restricted to app shell assets and old Dojo caches; the upgrade never clears localStorage. Storage errors are reported.

## Tests

From repository root:
```sh
node --test tests/progress.test.cjs
node --check progress.js
node --check install.js
node --check sw.js
```

Optional browser smoke test (Python Playwright with a working Chromium installation, either Playwright's installed browser or CHROMIUM_PATH pointing to a binary):
```sh
python -m http.server 8765 --bind 127.0.0.1
# In a second terminal:
python tests/test_progress.py
```

The browser test uses fictional records only. For deployment review, also verify actual Chrome Android install and offline relaunch on a test device, and confirm an existing backup remains available before any live update.
