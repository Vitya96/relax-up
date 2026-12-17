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

// 1c. Copy SEO indexing files (sitemap.xml & robots.txt) directly into dist/
const publicDir = path.join(__dirname, '..', 'public');
for (const seoFile of ['sitemap.xml', 'robots.txt']) {
  const src = path.join(publicDir, seoFile);
  const dest = path.join(distDir, seoFile);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    console.log(`Copied ${seoFile} to dist/${seoFile}`);
  }
}

// 2. Fix dist/index.html paths & PWA viewport
if (fs.existsSync(indexPath)) {
  let html = fs.readFileSync(indexPath, 'utf8');

  // Replace language attribute for Ukrainian / SEO
  html = html.replace('<html lang="en">', '<html lang="uk">');

  // Set primary Ukrainian SEO title
  html = html.replace(
    /<title>[\s\S]*?<\/title>/,
    '<title>Релакс і Фокус — Дихання за Вімом Хофом онлайн</title>'
  );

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

  // Inject Alpine Frost / Morning Mountains :root variables, PWA viewport fit & overscroll prevention
  const viewportStyles = `
    :root {
      --bg-top: #0E1722;
      --bg-bottom: #1D3044;
      --surface: rgba(255, 255, 255, 0.06);
      --surface-hover: rgba(255, 255, 255, 0.11);
      --border-subtle: rgba(136, 192, 208, 0.18);
      --accent: #88C0D0;
      --accent-strong: #A3D5E4;
      --accent-glow: rgba(136, 192, 208, 0.35);
      --text-main: #ECEFF4;
      --text-muted: rgba(236, 239, 244, 0.65);
      --warning-bg: rgba(214, 181, 117, 0.10);
      --warning-border: rgba(214, 181, 117, 0.35);
      --warning-text: #E5C88A;
    }
    html, body {
      height: 100%;
      height: 100dvh;
      margin: 0;
      padding: 0;
      background-color: var(--bg-top);
      background: linear-gradient(180deg, var(--bg-top) 0%, var(--bg-bottom) 100%);
      color: var(--text-main);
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

  // Update generated theme-color meta tag to Alpine Frost top color
  html = html.replace(
    /<meta name="theme-color" content="[^"]*"\s*\/?>/,
    '<meta name="theme-color" content="#0E1722" />'
  );

  // Ensure Apple PWA & SEO / Google Search Console meta tags
  if (!html.includes('apple-mobile-web-app-capable')) {
    const metaTags = `
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="RelaxUp" />
    <meta name="mobile-web-app-capable" content="yes" />
    `;
    html = html.replace('</head>', `${metaTags}\n</head>`);
  }

  if (!html.includes('google-site-verification')) {
    const seoTags = `
    <meta name="google-site-verification" content="DjzT68zo1wpghVXKc45ECpd9uhuUpBUcYaLm_aEZl3c" />
    <meta name="description" content="Безкоштовний онлайн-тренажер дихання за методом Віма Хофа з таймером затримки до 5 хвилин, звуковими сигналами та візуальним супроводом." />
    <meta name="keywords" content="вім хоф, дыхание вима хофа, wim hof method, breathwork, дихальні практики, затримка дихання, медитація, pwa" />
    <link rel="canonical" href="https://vitya96.github.io/relax-up/" />
    <meta property="og:title" content="Релакс і Фокус — Дихання за Вімом Хофом онлайн" />
    <meta property="og:description" content="Дихальні практики онлайн: метод Віма Хофа (до 5 хв затримки), 4-7-8, квадратне дихання." />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="https://vitya96.github.io/relax-up/" />
    `;
    html = html.replace('</head>', `${seoTags}\n</head>`);
  }

  fs.writeFileSync(indexPath, html, 'utf8');
  console.log('Patched dist/index.html with /relax-up/ paths, viewport 100dvh & <base href="/relax-up/">');

  // 3. Create 404.html for GitHub Pages SPA routing fallback
  fs.writeFileSync(notFoundPath, html, 'utf8');
  console.log('Created dist/404.html from dist/index.html');
}

console.log('Post-export fix completed successfully!');
