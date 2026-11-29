# InstaFollow Analyzer

A lightweight Chrome Manifest V3 extension that compares followers and following from Instagram's official JSON download. It works independently of Instagram and the installed Instagram PWA. It does not scrape pages, access cookies or credentials, call private APIs, or upload imported data. Profile links open Instagram only when you click them.

## Load in Chrome

1. Download or copy this project folder onto your computer.
2. In Chrome, open `chrome://extensions`.
3. Turn on **Developer mode**.
4. Select **Load unpacked** and choose this project folder (the one containing `manifest.json`).
5. Click the InstaFollow Analyzer toolbar icon to open the dashboard in a Chrome tab. If the extension icon is hidden, use Chrome's Extensions menu to pin it.

The extension requests only the `storage` permission. Imported lists and exclusions are kept in `chrome.storage.local` on this device and are not transmitted by the extension.

## Get your Instagram JSON export

Instagram's exact menu names can vary by app version and region. In Instagram, open **Accounts Center** → **Your information and permissions** → **Download your information** (sometimes shown as **Download or transfer information**). Select the Instagram profile, request followers and following for **All time**, and choose **JSON** as the format. When Instagram makes the archive available, download and extract the ZIP.

In the extracted files, choose every `followers_*.json` file (for example `followers_1.json`, `followers_2.json`) and `following.json` together. A valid empty list is supported. You can import one category at a time; importing a category replaces that category only, while any category not selected is kept. If one selected part of a category is invalid, that category is left unchanged so a partial set cannot silently replace it.

## Use the dashboard

- The three categories compare accounts with case-insensitive username matching: **Don't follow back** (following minus followers), **Mutual followers** (intersection), and **Fans** (followers minus following).
- Search filters the selected category. Large lists render in pages; choose **Show more** to display more rows.
- Click **View profile** to open that username's Instagram profile in a new tab.
- Add usernames under **Excluded accounts** to hide those accounts from every result category. Removing an exclusion restores matching results. Exclusions do not alter the imported data or comparison.
- Choose **Export CSV** to download all three categories after exclusions. CSV cells are quoted and formula-like values are escaped.
- **Clear data** removes imported follower/following lists and the last-analysis date after confirmation. Your exclusions remain saved.

## Privacy and limitations

- All parsing, comparison, searching, and export generation happen locally in the extension page. The extension does not require Instagram to be open. Profile links navigate to Instagram only after you click them.
- Instagram exports generally contain usernames and relationship data, not a trustworthy verification badge or follower count. Automatic verified/influencer classification is therefore unavailable; the extension does not guess. Use manual exclusions for accounts you want hidden.
- The export reflects the data and date range Instagram included when it was generated. Recent follow changes will not appear until a fresh export is imported.
- The extension cannot recover usernames omitted or altered by the export, nor does it identify renamed or deactivated accounts beyond what appears in the files.
- Exported filenames and JSON shape must identify the data as `followers_*.json` or `following.json` (or include Instagram's `relationships_followers` / `relationships_following` structure). ZIP archives must be extracted before importing.

## Optional local checks

With Node.js installed, run:

```powershell
node tests/run-tests.cjs
```

This exercises representative Instagram JSON, empty and invalid files, all three comparison categories, exclusions, search, and CSV escaping. It does not require third-party packages.
