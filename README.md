# InstaFollow Analyzer

A lightweight, privacy-focused Chrome Extension that analyzes your Instagram followers and following lists using Instagram's official JSON data export.

Find out who doesn't follow you back, who follows you back, and who follows you without requiring Instagram login access.

## ✨ Features

- **Don't Follow Back:** Find accounts you follow that don't follow you back.
- **Mutual Followers:** See accounts that follow you and that you follow.
- **Fans:** Find accounts that follow you but you don't follow back.
- **Multiple JSON Import:** Import all `followers_*.json` files and `following.json`.
- **Username Search:** Quickly find accounts in each category.
- **Account Exclusion:** Hide selected accounts from all result categories.
- **CSV Export:** Export your analyzed results.
- **Data Persistence:** Save imported lists and exclusions locally.
- **Independent Dashboard:** Works separately from Instagram and its installed PWA.
- **Privacy Focused:** All analysis happens locally in your browser.

## 🛠️ Installation

Follow these steps to install the extension in Google Chrome.

1. Download or clone this repository.
2. Open Chrome and visit `chrome://extensions`.
3. Enable **Developer mode**.
4. Click **Load unpacked**.
5. Select the project folder containing `manifest.json`.
6. Pin InstaFollow Analyzer from Chrome's Extensions menu for easy access.
7. Click the extension icon to open the dashboard.

That's it! The extension is ready to use.

## 📥 Getting Your Instagram Data

InstaFollow Analyzer uses Instagram's official data export.

Follow these steps:

1. Open Instagram.
2. Go to **Settings → Accounts Center**.
3. Open **Your information and permissions**.
4. Select **Download your information** (or Download or transfer information).
5. Select your Instagram account.
6. Choose **Some of your information** and select **Followers and following**.
7. Set the date range to **All time**.
8. Select **JSON** as the download format.
9. Request the export and download the ZIP file when it's ready.
10. Extract the ZIP file on your computer.

*Note: Instagram's menu names may vary depending on your app version and region.*

### Required Files

Locate the `followers_and_following` folder in the extracted archive.

You will need:

```text
followers_and_following/
│
├── followers_1.json
├── followers_2.json   (if available)
├── followers_3.json   (if available)
└── following.json
```

Select all available `followers_*.json` files and `following.json` when importing.

**Important:** Import all numbered follower files to ensure the comparison includes the complete exported follower list.

## 🚀 How to Use

1. Open InstaFollow Analyzer from the Chrome toolbar.
2. Click the import option.
3. Select all your `followers_*.json` files and `following.json`.
4. Wait for the extension to process the data.
5. Explore your follower analysis through the three categories.

### Understanding the Results

| Category | Meaning |
|---|---|
| Don't Follow Back | You follow them, but they don't follow you. |
| Mutual Followers | You follow each other. |
| Fans | They follow you, but you don't follow them. |

### Additional Options

- **Search:** Find specific usernames.
- **Excluded Accounts:** Add usernames you want hidden from the results. Remove them anytime.
- **Export CSV:** Download all three result categories after exclusions.
- **Show More:** Load additional usernames when viewing large lists.
- **View Profile:** Open an Instagram profile in a new browser tab.
- **Clear Data:** Remove imported lists and the last-analysis date after confirmation. Saved exclusions remain intact.

Importing a category replaces only that category. Other imported categories are preserved. If a selected category contains invalid data, the existing data for that category remains unchanged.

## 🔒 Privacy & Security

Your privacy is a priority.

- No Instagram password or login is required.
- No cookies or session tokens are accessed.
- No Instagram private APIs are used.
- No Instagram page scraping is performed.
- No backend or external database is required.
- Imported data and exclusions are stored locally using `chrome.storage.local`.
- No imported information is transmitted by the extension.
- Instagram profile links open only when you explicitly click them.

The extension requires only the Chrome `storage` permission.

## ⚠️ Limitations

- Results depend on the information included in your Instagram JSON export.
- Instagram follow changes made after the export won't appear until you import a fresh export.
- Automatic influencer or verified-account detection is unavailable because the exported data does not reliably provide verification status or follower counts.
- Accounts can be manually excluded instead.
- Renamed, deactivated or omitted accounts cannot always be identified correctly.
- ZIP archives must be extracted before importing.

## 🧪 Testing

The project includes automated tests for important functionality.

**Requirements:** Node.js

Run the tests from the project directory:

```powershell
node tests/run-tests.cjs
```

The tests cover:

- Instagram JSON parsing.
- Empty and invalid files.
- Follower comparison logic.
- All three result categories.
- Account exclusions.
- Username searching.
- CSV escaping and formula injection protection.

No third-party packages are required for these tests.

## 🧰 Built With

- HTML5
- CSS3
- JavaScript
- Chrome Extension Manifest V3
- Chrome Storage API

## 📌 Project Information

**Project:** InstaFollow Analyzer

**Version:** 1.0.0 (release version to be assigned)

**Type:** Chrome Browser Extension

**License:** Add a license before publishing if you intend to specify reuse permissions.

---

*Built to make Instagram follower analysis simple, private and accessible.*
