const fs = require('fs');
const path = require('path');

const distDir = path.join(__dirname, '..', 'dist');
const indexPath = path.join(distDir, 'index.html');
const notFoundPath = path.join(distDir, '404.html');
const noJekyllPath = path.join(distDir, '.nojekyll');

if (!fs.existsSync(distDir)) {
  console.error('dist directory does not exist!');
  process.exit(1);
}

// 1. Ensure .nojekyll exists
fs.writeFileSync(noJekyllPath, '');
console.log('Created dist/.nojekyll');

// 1b. Copy custom SVG favicon to dist/
const faviconSvgSrc = path.join(__dirname, '..', 'assets', 'favicon.svg');
const faviconSvgDest = path.join(distDir, 'favicon.svg');
if (fs.existsSync(faviconSvgSrc)) {
  fs.copyFileSync(faviconSvgSrc, faviconSvgDest);
  console.log('Copied custom SVG favicon to dist/favicon.svg');
}

// 1c. Copy optional voice cues from assets/audio/voice/ into dist/assets/audio/voice/
const voiceSrcDir = path.join(__dirname, '..', 'assets', 'audio', 'voice');
const voiceDestDir = path.join(distDir, 'assets', 'audio', 'voice');
if (fs.existsSync(voiceSrcDir)) {
  const mp3Files = fs.readdirSync(voiceSrcDir).filter((f) => f.endsWith('.mp3'));
  if (mp3Files.length > 0) {
    fs.mkdirSync(voiceDestDir, { recursive: true });
    mp3Files.forEach((file) => {
      fs.copyFileSync(path.join(voiceSrcDir, file), path.join(voiceDestDir, file));
    });
    console.log(`Copied ${mp3Files.length} voice cue MP3(s) to dist/assets/audio/voice/`);
  }
}

// 2. Fix dist/index.html paths & PWA viewport
if (fs.existsSync(indexPath)) {
  let html = fs.readFileSync(indexPath, 'utf8');

  // Replace absolute root paths with /relax-up/
  html = html.replace(/\/relax-up\/relax-up\//g, '/relax-up/');
  html = html.replace(/src="\/(?!relax-up\/)/g, 'src="/relax-up/');
  html = html.replace(/href="\/(?!relax-up\/)/g, 'href="/relax-up/');

  // Inject custom SVG favicon
  if (!html.includes('favicon.svg')) {
    const faviconTags = `
    <link rel="icon" type="image/svg+xml" href="/relax-up/favicon.svg" />
    <link rel="apple-touch-icon" href="/relax-up/favicon.svg" />
    `;
    html = html.replace('<head>', `<head>${faviconTags}`);
  }

  // Add <base href="/relax-up/"> if not present in <head>
  if (!html.includes('<base ')) {
    html = html.replace('<head>', '<head>\n    <base href="/relax-up/">');
  }

  // Ensure viewport-fit=cover for Dynamic Island & notch safe areas on iOS
  if (html.includes('name="viewport"') && !html.includes('viewport-fit=cover')) {
    html = html.replace(
      /(<meta\s+name="viewport"\s+content="[^"]*)(")/,
      '$1, viewport-fit=cover$2'
    );
  }

  // Inject PWA & iOS Safari full-height viewport fit & overscroll prevention
  const viewportStyles = `
    html, body {
      height: 100%;
      height: 100dvh;
      margin: 0;
      padding: 0;
      background-color: #080B10;
      overflow: hidden;
      overscroll-behavior: none;
      touch-action: manipulation;
      -webkit-tap-highlight-color: transparent;
    }
    #root {
      display: flex;
      height: 100%;
      height: 100dvh;
      flex: 1;
      box-sizing: border-box;
      padding-top: env(safe-area-inset-top);
      padding-bottom: env(safe-area-inset-bottom);
    }
  `;

  if (html.includes('<style id="expo-reset">')) {
    html = html.replace(
      /<style id="expo-reset">[\s\S]*?<\/style>/,
      `<style id="expo-reset">${viewportStyles}</style>`
    );
  }

  // Ensure Apple PWA meta tags
  if (!html.includes('apple-mobile-web-app-capable')) {
    const metaTags = `
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="RelaxUp" />
    <meta name="mobile-web-app-capable" content="yes" />
    `;
    html = html.replace('</head>', `${metaTags}\n</head>`);
  }

  fs.writeFileSync(indexPath, html, 'utf8');
  console.log('Patched dist/index.html with /relax-up/ paths, viewport 100dvh & <base href="/relax-up/">');

  // 3. Create 404.html for GitHub Pages SPA routing fallback
  fs.writeFileSync(notFoundPath, html, 'utf8');
  console.log('Created dist/404.html from dist/index.html');
}

console.log('Post-export fix completed successfully!');
