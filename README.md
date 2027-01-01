# A-Store Apps

Build a browser app in **A-Store → Make an app**. Download the resulting `.app` file, then submit it here.

1. [Open the upload page](https://github.com/aapps2025a-hue/A-Store-Apps/upload/main/apps). If GitHub asks, create a fork. You can also [fork this repository](https://github.com/aapps2025a-hue/A-Store-Apps/fork) and open the **apps** folder in your fork.
2. Choose **Add file → Upload files** and upload one file named `<id>.app`. Commit it to a new branch. Do not upload secrets or private data. These files are public.
3. Select **Propose changes** or **Compare & pull request**, then create a pull request to `aapps2025a-hue/A-Store-Apps:main`.
4. Look for **A-OS package review**. Open **Details** for errors. Fixes can be pushed to the same branch. A rejected package receives the comment “A-OS did not approve the package”.
5. A maintainer checks the source, requested access, and ownership of updates before merging. After merge, a workflow publishes the catalog. Allow a few minutes for GitHub caches to refresh.

## Package format

Use a ZIP archive with the .app extension. Put `manifest.json` at its root. Use a unique id and increase the version on updates.

```json
{
  "id": "app",
  "name": "A-Paint",
  "version": "1.3.0",
  "description": "Notes that save themselves",
  "icon": "icon.png",
  "entry": "index.html",
  "window": {
    "width": 480,
    "height": 420,
    "minWidth": 280,
    "minHeight": 200
  },
  "permissions": []
}
```

Set `window.transparent` to true for a transparent app and leave the page background transparent. Keep visible controls readable against light and dark wallpaper.

| Permission | A-Store API and scope |
| --- | --- |
| `file-saving` | `AOS.saveFile("picture.png", blob)` downloads an export on a user action. |
| `pc-control` | `AOS.fullscreen()` requests fullscreen for this app on a user action. No native shell or host system access. |
| `app-control` | `AOS.openApp("id")` and `AOS.closeApp("id")` request a confirmed action for an installed community app. |
| `file-control` | `AOS.files` manages this app's own virtual files through the WebOS filesystem API. |

Each app gets private local storage. Request only features you use. Preview runs with restricted access. Keeping all assets local lets the store isolate packages in sandboxed frames.

## Submission checks

Packages may contain up to 128 entries and 5 MiB compressed or unpacked. Include HTML, CSS, JS, MJS, JSON, TXT and PNG, JPEG, WebP, GIF or ICO files. Icons must be under 256 KiB. Use relative paths. External requests, executable downloads, dynamic code generation and sensitive device access are restricted.

Run `npm ci --ignore-scripts` and `node review.mjs path/to/your.app` with Node 22 or newer for local policy checks. GitHub also scans submissions with ClamAV. Automated checks can miss threats or flag harmless code. Inspect all code, permissions and assets before merging. Never run an unreviewed package on a trusted machine.

The store reads [the catalog](https://raw.githubusercontent.com/aapps2025a-hue/A-Store-Apps/catalog/catalog.json) and downloads the package at its exact source commit. The client checks the digest and package rules again before opening it.
