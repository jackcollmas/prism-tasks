# PWA Icon Generation Guide

## 🎨 Three Methods to Generate PWA Icons

Your Prism Tasks app needs two icon sizes for PWA installation:
- **icon-192x192.png** (192x192 pixels)
- **icon-512x512.png** (512x512 pixels)

### Method 1: Browser-Based Generator (Easiest)
1. Open `generate-icons.html` in your browser
2. The favicon will load automatically
3. Click "Generate Icons"
4. Click "Download All Icons"
5. Move the downloaded icons to the `/public/` folder

### Method 2: Node.js Script
```bash
# Install the canvas package
npm install canvas

# Run the icon generator
node create-pwa-icons.js
```

### Method 3: Online Tool
1. Visit https://realfavicongenerator.net/
2. Upload `public/favicon.png`
3. Configure settings:
   - Background: #121212 (dark)
   - Padding: 10%
4. Download and extract icons to `/public/`
5. Rename files:
   - `android-chrome-192x192.png` → `icon-192x192.png`
   - `android-chrome-512x512.png` → `icon-512x512.png`

### Method 4: Manual Resize
Use any image editor (Photoshop, GIMP, Paint.NET):
1. Open `public/favicon.png`
2. Create new canvas: 192x192px with #121212 background
3. Paste and center the favicon (leave ~10% padding)
4. Save as `icon-192x192.png`
5. Repeat for 512x512px

## Verification
After creating icons, they should be located at:
- `c:\Users\USER\Documents\Projects\TODO\public\icon-192x192.png`
- `c:\Users\USER\Documents\Projects\TODO\public\icon-512x512.png`

## Current Status
✓ Service Worker created
✓ Manifest.json configured
⏳ Icons need to be generated (choose method above)
