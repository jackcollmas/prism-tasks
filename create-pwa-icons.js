// Simple PWA Icon Creator using Canvas (Node.js)
// Run with: node create-pwa-icons.js

const fs = require('fs');
const path = require('path');

console.log('🎨 Prism Tasks - PWA Icon Creator\n');
console.log('Note: This script requires canvas package.');
console.log('Install with: npm install canvas\n');

try {
    const { createCanvas, loadImage } = require('canvas');

    async function generateIcons() {
        const faviconPath = path.join(__dirname, 'public', 'favicon.png');
        const outputDir = path.join(__dirname, 'public');

        console.log('Loading favicon from:', faviconPath);
        
        const image = await loadImage(faviconPath);
        const sizes = [192, 512];

        for (const size of sizes) {
            const canvas = createCanvas(size, size);
            const ctx = canvas.getContext('2d');

            // Fill with app background color
            ctx.fillStyle = '#121212';
            ctx.fillRect(0, 0, size, size);

            // Calculate scaling to fit image with padding
            const padding = size * 0.1; // 10% padding
            const availableSize = size - (padding * 2);
            const scale = Math.min(
                availableSize / image.width,
                availableSize / image.height
            );

            const scaledWidth = image.width * scale;
            const scaledHeight = image.height * scale;
            const x = (size - scaledWidth) / 2;
            const y = (size - scaledHeight) / 2;

            // Draw the image centered
            ctx.drawImage(image, x, y, scaledWidth, scaledHeight);

            // Save the icon
            const filename = `icon-${size}x${size}.png`;
            const filepath = path.join(outputDir, filename);
            const buffer = canvas.toBuffer('image/png');
            fs.writeFileSync(filepath, buffer);

            console.log(`✓ Created ${filename}`);
        }

        console.log('\n✨ All PWA icons created successfully!');
        console.log('Icons saved to: /public/');
    }

    generateIcons().catch(err => {
        console.error('❌ Error generating icons:', err.message);
        console.log('\nAlternative: Open generate-icons.html in your browser to create icons manually.');
    });

} catch (err) {
    console.log('❌ Canvas package not installed.');
    console.log('\nOptions to create PWA icons:');
    console.log('1. Install canvas: npm install canvas');
    console.log('2. Open generate-icons.html in your browser for manual generation');
    console.log('3. Use an online tool like https://realfavicongenerator.net/');
    console.log('\nRequired icons:');
    console.log('  - icon-192x192.png (192x192 pixels)');
    console.log('  - icon-512x512.png (512x512 pixels)');
    console.log('\nSave them to the /public/ folder.');
}
