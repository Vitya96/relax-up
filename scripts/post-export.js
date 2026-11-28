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

// 2. Fix dist/index.html paths
if (fs.existsSync(indexPath)) {
  let html = fs.readFileSync(indexPath, 'utf8');

  // Replace absolute root paths with /relax-up/ or relative
  // First, normalize any double //relax-up
  html = html.replace(/\/relax-up\/relax-up\//g, '/relax-up/');

  // Replace src="/ with src="/relax-up/
  html = html.replace(/src="\/(?!relax-up\/)/g, 'src="/relax-up/');

  // Replace href="/ with href="/relax-up/ (excluding http/https/mailto)
  html = html.replace(/href="\/(?!relax-up\/)/g, 'href="/relax-up/');

  // Add <base href="/relax-up/"> if not present in <head>
  if (!html.includes('<base ')) {
    html = html.replace('<head>', '<head>\n    <base href="/relax-up/">');
  }

  fs.writeFileSync(indexPath, html, 'utf8');
  console.log('Patched dist/index.html with /relax-up/ paths and <base href="/relax-up/">');

  // 3. Create 404.html for GitHub Pages SPA routing fallback
  fs.writeFileSync(notFoundPath, html, 'utf8');
  console.log('Created dist/404.html from dist/index.html');
}

console.log('Post-export fix completed successfully!');
