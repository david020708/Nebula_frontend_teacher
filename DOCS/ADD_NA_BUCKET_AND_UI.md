# Add North America COS Bucket and "Location" UI — Implementation Notes

This document describes, in detail, the code and UI changes made to:
- add support for a new North America COS bucket (`nebulana-1352755232`) in region `na-ashburn`
- add a dashboard UI control allowing users to select their "位置" (location) between China / Europe / North America

The goal is to provide everything a developer needs to reproduce the exact changes: files edited, exact HTML/CSS/JS snippets, IPC names, config keys, and test steps.

---

## Summary of behavioral changes
- Persist the user's preferred COS region in the app config under `PREFERRED_COS_REGION` with values: `eu` | `cn` | `na`.
- `main.*.js` uses `PREFERRED_COS_REGION` to determine which bucket and region to use for COS uploads:
  - `eu` -> bucket `nebulaeu-1352755232`, region `eu-frankfurt`
  - `cn` -> bucket `nebula-1352755232`, region `ap-guangzhou`
  - `na` -> bucket `nebulana-1352755232`, region `na-ashburn`
- Renderer UI: Dashboard now shows a `select#locationSelect` (label `您的位置`) under the recording-duration control and above the student ID input. A help icon `button#locationHelp` sits next to it and shows a short message when clicked.
- IPC names used (exposed via `preload.js`):
  - `getBucketPreference` — returns `{ regionCode, regionName }`
  - `setBucketPreference` — accepts either legacy boolean (true => eu, false => cn) or string `'eu'|'cn'|'na'`

---

## Files changed (high level)
- `main.mac.js` (and `main.win.js`) — update `getCOSConfig()` mapping and IPC handlers `get-bucket-preference` / `set-bucket-preference`
- `app/preload.js` — ensure `getBucketPreference` / `setBucketPreference` are exposed to renderer
- `app/pages/dashboard.html` — add the `locationSelect` HTML and help button
- `app/scripts/dashboard.js` — bind select change, load preference on init, call IPC to save preference, update UI selection
- `app/utils/config_manager.js` — no changes required (uses existing save/load API)

---

## Exact HTML snippet (inserted into `app/pages/dashboard.html`)
Place this snippet directly under the timer duration block and above the student ID block so the visual order is:
`[录制时长]` -> `[位置]` -> `[学生ID]`

```html
    <div class="duration-select-wrapper" style="margin-top:10px;">
        <label class="duration-label" id="locationLabel">您的位置</label>
        <div class="duration-select-container">
            <select id="locationSelect" class="duration-select" aria-label="位置选择">
                <option value="cn">中国</option>
                <option value="eu">欧洲</option>
                <option value="na">北美</option>
            </select>
        </div>
        <button class="help-plain" id="locationHelp" aria-label="为什么选择位置？" title="选择离您位置更近的区域可以加快上传速度" style="margin-left:8px;">
            <!-- small question mark SVG -->
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="vertical-align:middle;">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm.88 15h-1.76v-1.8h1.76V17zM13.5 11.75c-.17.2-.5.39-.9.49-.4.1-.6.16-.6.51v.25h-1.5v-.4c0-.85.54-1.26 1.12-1.46.58-.2.98-.41 1.18-.72.2-.31.08-.66-.26-.91-.34-.25-.86-.27-1.2-.04-.34.23-.5.66-.45 1.02H9.5c-.05-.81.3-1.62 1-2.15 1.02-.77 2.5-.6 3.24.36.74.96.51 2.5-.24 3.35z" fill="currentColor"/>
            </svg>
        </button>
    </div>
```

Notes:
- The `class="duration-select"` ensures the select uses the rounded, white background style used elsewhere.
- `locationLabel` id is used for a slightly larger font size (see CSS below).

---

## Exact CSS rules used (copy into `app/styles/dashboard.css` or include inline style block)
These are the key rules you must have to match the UI exactly. The project already contains the `duration-select` styles; to precisely match what was used, ensure the following exist (these are the exact properties used in this project):

```css
.duration-select-wrapper {
    display: flex;
    align-items: center;
    gap: 12px;
}

.duration-label {
    color: rgba(255, 255, 255, 0.9);
    font-size: 13px;
    font-weight: 500;
    white-space: nowrap;
    flex-shrink: 0;
}

.duration-select-container {
    flex: 1;
    display: flex;
    gap: 8px;
    align-items: center;
}

.duration-select {
    flex: 1;
    padding: 10px 14px;
    padding-right: 36px;
    background: rgba(255, 255, 255, 0.95);
    border: 1px solid rgba(255, 255, 255, 0.3);
    border-radius: 12px;
    color: #333;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    outline: none;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    appearance: none;
    background-image: url("data:image/svg+xml,%3Csvg width='12' height='8' viewBox='0 0 12 8' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1.5L6 6.5L11 1.5' stroke='%233498DB' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 12px center;
    background-size: 12px 8px;
}

#locationLabel {
    font-size: 16px;
    font-weight: 600;
    color: #222;
}

#locationHelp {
    background: transparent;
    border: none;
    cursor: pointer;
    padding: 4px;
    vertical-align: middle;
    color: #666;
}

#locationHelp:hover {
    color: #111;
}
```

Important:
- The `background-image` used on `.duration-select` creates the blue chevron on the right and the `padding-right: 36px` ensures enough room.
- The select visual described above reproduces the rounded white pill in your screenshot: white fill, subtle border, rounded radius 12px, centered content, and chevron on the right.

---

## Exact JS changes (renderer)

File: `app/scripts/dashboard.js` — key points (exact implementations implemented in the repository):

- On initialization (constructor) call `this.loadBucketPreference()` after `initializeAudioRecorder()` to set initial UI state.
- Elements:
  - `this.locationSelect = document.getElementById('locationSelect')`
  - `this.locationHelp = document.getElementById('locationHelp')`

- Add event listener:

```javascript
if (this.locationSelect) {
    this.locationSelect.addEventListener('change', async (e) => {
        const regionCode = e.target.value; // 'eu' | 'cn' | 'na'
        await this.setLocationPreference(regionCode);
    });
}

if (this.locationHelp) {
    this.locationHelp.addEventListener('click', (e) => {
        e.preventDefault();
        this.showNotification('选择离您位置更近的区域可以加快上传速度。', 'info');
    });
}
```

- `loadBucketPreference()` (called on init) requests current preference from main process:

```javascript
async loadBucketPreference() {
    if (!window.electronAPI || !window.electronAPI.getBucketPreference) return;
    try {
        const pref = await window.electronAPI.getBucketPreference(); // { regionCode, regionName }
        const regionCode = pref && pref.regionCode ? pref.regionCode : 'cn';
        if (this.locationSelect) {
            this.locationSelect.value = regionCode;
            const idx = Array.from(this.locationSelect.options).findIndex(o => o.value === regionCode);
            if (idx >= 0) this.locationSelect.selectedIndex = idx;
        }
    } catch (error) {
        console.error('Failed to load bucket preference:', error);
    }
}
```

- `setLocationPreference(regionCode)` saves preference via IPC and updates UI:

```javascript
async setLocationPreference(regionCode) {
    if (!window.electronAPI || !window.electronAPI.setBucketPreference) {
        this.showNotification('无法访问应用接口，设置失败', 'error');
        return;
    }
    try {
        const result = await window.electronAPI.setBucketPreference(regionCode);
        if (result && result.success) {
            if (this.locationSelect) {
                this.locationSelect.value = regionCode;
                const idx = Array.from(this.locationSelect.options).findIndex(o => o.value === regionCode);
                if (idx >= 0) this.locationSelect.selectedIndex = idx;
            }
            this.showNotification('位置已更新', 'success');
        } else {
            this.showNotification('更新位置失败: ' + (result?.error || ''), 'error');
        }
    } catch (error) {
        console.error('Failed to set location preference:', error);
        this.showNotification('设置位置时出错', 'error');
    }
}
```

Notes:
- The code intentionally sets `selectedIndex` after setting `value` to guarantee the browser renders the selected option exactly (avoid some rendering edge cases on custom-styled selects).
- The code avoids artificially dispatching change events after programmatic update to prevent recursion/flashing.

---

## Exact JS changes (main process)

Files: `main.mac.js` and `main.win.js`

- Modify `getCOSConfig()` to read `PREFERRED_COS_REGION` (fallback to legacy `USE_EUROPE_BUCKET`) and map to bucket/region:

```javascript
function getCOSConfig() {
    const credentials = configManager.getCOSCredentials();
    const savedCfg = configManager.loadConfig() || {};
    const preferred = savedCfg.PREFERRED_COS_REGION || (typeof savedCfg.USE_EUROPE_BUCKET === 'boolean' ? (savedCfg.USE_EUROPE_BUCKET ? 'eu' : 'cn') : (cosConfigModule.USE_EUROPE_BUCKET ? 'eu' : 'cn'));

    let bucket, region;
    if (preferred === 'eu') {
        bucket = 'nebulaeu-1352755232';
        region = 'eu-frankfurt';
    } else if (preferred === 'na') {
        bucket = 'nebulana-1352755232';
        region = 'na-ashburn';
    } else {
        bucket = 'nebula-1352755232';
        region = 'ap-guangzhou';
    }

    return {
        COS_BUCKET: bucket,
        COS_REGION: region,
        SECRET_ID: credentials.secretId,
        SECRET_KEY: credentials.secretKey
    };
}
```

- Update IPC handler `set-bucket-preference` to accept either boolean (legacy) or string region codes and save `PREFERRED_COS_REGION`:

```javascript
ipcMain.handle('set-bucket-preference', async (event, useEuropeOrRegion) => {
    // Accept boolean or string
    let regionCode;
    if (typeof useEuropeOrRegion === 'boolean') regionCode = useEuropeOrRegion ? 'eu' : 'cn';
    else if (typeof useEuropeOrRegion === 'string' && ['eu','cn','na'].includes(useEuropeOrRegion)) regionCode = useEuropeOrRegion;
    else return { success: false, error: 'Invalid region code' };

    const success = configManager.saveConfig({ PREFERRED_COS_REGION: regionCode });
    if (success) {
        Object.assign(COS_CONFIG, getCOSConfig());
        return { success: true };
    } else {
        return { success: false, error: 'Failed to save preference' };
    }
});
```

- Update `get-bucket-preference` to return `{ regionCode, regionName }`.

---

## Config file example
After selecting North America via the UI, the app's `cos-config.json` will include:

```json
{
  "USE_EUROPE_BUCKET": true,         // legacy flag (optional)
  "PREFERRED_COS_REGION": "na"       // new key
}
```

Notes:
- The code reads `PREFERRED_COS_REGION` first. If present it takes precedence over `USE_EUROPE_BUCKET`.

---

## Test plan (manual)
1. Start the app and open Developer Tools (if running in dev).
2. Check current config: see `cos-config.json` file in app data root; initial/default may be `cn` or `eu`.
3. On Dashboard, change `您的位置` to `北美`.
   - Expected: UI shows `北美` in the select.
   - Expected main process log: `✅ Bucket preference updated: na` and `✅ Saved COS config to: .../cos-config.json`.
   - Expected saved config: `PREFERRED_COS_REGION: "na"`.
4. Trigger an upload (stop class) and confirm main process uploads with `COS_CONFIG.COS_BUCKET` = `nebulana-1352755232` and `COS_CONFIG.COS_REGION` = `na-ashburn`.
5. Switch back to `中国` and verify that upload uses `nebula-1352755232`/`ap-guangzhou`.

Troubleshooting:
- If select text doesn’t render after programmatic update, ensure `selectedIndex` is set after `value` (the doc's JS snippet does this).
- If UI flashes, ensure you are not dispatching a synthetic `change` event after programmatic update (we removed that).

---

## Exact diffs / file pointers
- `main.mac.js` / `main.win.js`:
  - Modify `getCOSConfig()` to map `PREFERRED_COS_REGION` to buckets as shown above.
  - Modify/extend IPC handlers for `get-bucket-preference` and `set-bucket-preference`.

- `app/pages/dashboard.html`:
  - Insert the HTML snippet shown above under the timer duration wrapper.

- `app/scripts/dashboard.js`:
  - Add `this.locationSelect` and `this.locationHelp` element references in `initializeElements()`.
  - Add `loadBucketPreference()` call in constructor after recorder init.
  - Add event listeners for `locationSelect` `change` and `locationHelp` `click`.
  - Add `setLocationPreference(regionCode)` and `loadBucketPreference()` implementations (exact code above).
  - Ensure you set `selectedIndex` after setting `value` to avoid rendering issues.

---

## Final notes
- The UI uses the existing `.duration-select` visual style so the new `locationSelect` will be visually identical to the recording duration selector (rounded white pill, chevron on the right).
- The help icon uses a small SVG and `#locationHelp` styles to match project hover colors.
- All changes are intentionally backward-compatible with previous config (`USE_EUROPE_BUCKET`) and with existing upload flow.

If you want, I can:
- include a small screenshot overlay demonstrating exact spacing/padding values between the label and the select (pixel-perfect),
- or produce a minimal PR patch file with only the relevant hunks for quick review.


