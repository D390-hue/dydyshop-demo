const fs = require('node:fs');
const path = require('node:path');

const projectRoot = path.resolve(__dirname, '..');
const frontendDir = path.join(projectRoot, 'frontend');
const outputDir = path.resolve(projectRoot, 'dist');
const functionsDir = path.join(projectRoot, 'functions');
const catalogPath = path.join(projectRoot, 'database', 'demo-catalog.json');

if (path.dirname(outputDir) !== projectRoot) {
  throw new Error('Le répertoire de sortie Cloudflare est invalide.');
}

const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
if (!Array.isArray(catalog.boutiques) || !Array.isArray(catalog.products)) {
  throw new Error('Le catalogue de démonstration est invalide.');
}

fs.mkdirSync(functionsDir, { recursive: true });
fs.writeFileSync(
  path.join(functionsDir, '_catalog.js'),
  `// Généré depuis database/demo-catalog.json par npm run cloudflare:build.\nexport const catalog = ${JSON.stringify(catalog)};\n`,
  'utf8'
);

fs.rmSync(outputDir, { recursive: true, force: true });
fs.mkdirSync(outputDir, { recursive: true });
fs.cpSync(frontendDir, outputDir, {
  recursive: true,
  filter: sourcePath => path.basename(sourcePath).toLowerCase() !== 'admin.html'
});

fs.writeFileSync(
  path.join(outputDir, '_routes.json'),
  JSON.stringify({ version: 1, include: ['/api/*'], exclude: [] }, null, 2),
  'utf8'
);
