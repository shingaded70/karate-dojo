# Dojo Manager

A karate class management app that runs in your phone's browser. It keeps track of students, fees, attendance, progress reports, accounts, bills, the belt syllabus and technique charts. No login, no server, no APK needed.

Current version label (shown in the app header): **Version 1 Jan B**

## What the app does

| Tab | What it is for |
|---|---|
| **Fees** | Who has unpaid months, fees due or overdue, reminders by WhatsApp or SMS, mark a month paid |
| **Students** | Add students with a unique ID (DJ-0001, DJ-0002 ...), belt, parent phone, monthly fee, date of birth, date of admission and admission fee. Search by name, ID, phone or belt. Birthdays in the next 30 days |
| **Attendance** | Tick who attended on any date. Each student page shows monthly and yearly attendance |
| **Progress** | Weekly or monthly progress report for each student as a PDF, sent to the parent's WhatsApp chat |
| **Accounts** | Money in (fees collected, other income) and money out (rent, belts, trophies), monthly and all-time balance, bill settings and backup |
| **Syllabus** | The belt syllabus from 8 Kyu to 5th Dan with time needed, exam fee and required katas |
| **Techniques** | Illustrated charts of stances, blocks, punches, strikes, elbow strikes and kicks. Tap a chart to enlarge it |

Each student page also has: fee history (mark any month paid or unpaid), admission fee, tournaments with the place secured, skill ratings and remarks, and PDF bills for paid fees.

## How to use it every day

1. **Take attendance** in the Attendance tab after each class.
2. **Mark fees paid** in the Fees tab or on the student page when money comes in.
3. **Send reminders** from the Fees tab (WhatsApp, SMS, or "Send reminders one by one").
4. **Send a bill** from the student page after a fee is paid (the PDF button or Send bill).
5. **Send progress reports** from the Progress tab: choose Weekly or Monthly, pick the week or month, rate the skills on each student's page, then tap **WhatsApp parent**.
6. **Make a backup** every week (see below).

### Sending a progress report to a parent

- **WhatsApp parent** saves the PDF to your phone and opens the parent's own chat with the message already written. In the chat, tap the paperclip, choose **Document**, and pick the newest file (for example `Progress-Trupti-watkar-2026-12.pdf`). WhatsApp does not allow a web page to attach the file for you.
- **Share PDF** attaches the PDF automatically, but you choose the contact in the share menu.
- **PDF** only saves the file.
- Sending is always done by you. The app cannot send messages on its own or on a schedule.

### First-time setup for bills and reports

Go to **Accounts > Bill settings** and enter your dojo name, address and your name. Draw your signature with your finger and save. These appear on every bill and report.

## Where your data is stored

All data is saved **inside your phone's browser**, on the phone you use. It is not stored on GitHub or on any server.

This means:

- Data does not move by itself to another phone or browser.
- **Clearing the browser's or the site's data erases everything.** Do not do this.
- Uninstalling or switching browser can also lose it.
- Updating `index.html` on GitHub does **not** delete your data. The app reads the same saved data after every update.

### Backup and restore

In **Accounts > Backup and restore**:

- **Share backup**: send the backup to yourself on WhatsApp or email.
- **Copy backup** or **Download file**: other ways to keep a copy.
- **Restore**: paste the backup text (or choose the file) and tap Restore twice. This replaces the data on that phone with the backup.

Make a backup every week, and always before changing phone, browser, or install method. To move to a new phone, open the app there, go to Restore, and paste your latest backup.

## Files in this repository

| File | Purpose |
|---|---|
| `index.html` | The whole app (screens, design, logic and the technique charts) |
| `manifest.json` | Lets Chrome install the app with its own icon |
| `sw.js` | Helps the app open quickly and always fetches the newest version first |
| `icon-192.png`, `icon-512.png` | App icons |
| `README.md` | This file |

## Updating the app

1. Open this repository on github.com.
2. Tap **Add file > Upload files** and choose the new `index.html`. Uploading a file with the same name replaces the old one.
3. Tap **Commit changes**.
4. Open the **Actions** tab and wait for `pages-build-deployment` to show a green tick (about a minute or two).
5. Close the app completely and open it again. Check the version label in the header.

If the old version still shows, open the app address in Chrome and reload it, or add `?v=2` to the end of the address once.

Your live address is in **Settings > Pages** ("Your site is live at ...").

## Installing on your phone

In Chrome, open the app address, tap the three dots, and choose **Install app**. The app then opens full screen from your home screen. ("Add to Home screen" only makes a shortcut.)

If the page looks like a small desktop website, turn off **Desktop site** in Chrome (three dots menu, and Settings > Site settings > Desktop site). The **A-** and **A+** buttons under the app name change the text size.

## Troubleshooting

| Problem | What to do |
|---|---|
| Nothing changed after uploading | Check the file went into this repository, that the green tick appeared under Actions, and that the header shows the new version label |
| PDF or Send does not work | A message now appears at the bottom of the screen. The PDF tool loads from the internet, so check your connection |
| Students seem missing | You are probably in a different browser or install. Open the app the same way as before, or restore your latest backup |
| Page looks tiny or like a website | Turn off Desktop site in Chrome |
| WhatsApp chat does not open | Check the parent's phone number under Student details. A 10-digit number gets +91 added automatically |

## Good to know

- The PDF tool (jsPDF) is loaded from the internet, so creating PDFs needs a connection.
- The belt syllabus is taken from the Sport Shotokan Karate-Do Association of India belt syllabus. Exam fees in the app are the syllabus fees plus Rs 100 per belt. Check the text against your original document.
- The technique charts are AI-made illustrations. Check them with your sensei before showing them to students.
- There is no login. Anyone who opens the app on your phone can see your data.

## Built with

HTML, CSS and JavaScript in a single file, [jsPDF](https://github.com/parallax/jsPDF) for PDFs, and GitHub Pages for hosting.
