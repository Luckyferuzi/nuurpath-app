const fs = require('fs');
const path = require('path');
const postcss = require('postcss');
const tailwindcss = require('@tailwindcss/postcss');
const lightningcss = require('lightningcss');

async function buildCss() {
  const clientDir = path.resolve(__dirname, '..');
  const srcFile = path.join(clientDir, 'src', 'styles.css');
  const outFile = path.join(clientDir, 'src', 'index.css');

  const inputCss = fs.readFileSync(srcFile, 'utf8');
  const result = await postcss([
    tailwindcss({ base: path.join(clientDir, 'src') }),
  ]).process(inputCss, {
    from: srcFile,
    to: outFile,
  });

  const preprocessed = result.css.replace(/calc\(infinity \* 1px\)/g, '9999px');
  const targets = lightningcss.browserslistToTargets(['chrome 85', 'firefox 85', 'safari 14']);
  const transformed = lightningcss.transform({
    filename: outFile,
    code: Buffer.from(preprocessed),
    minify: false,
    targets,
  });

  const finalCss = Buffer.from(transformed.code).toString('utf8');
  fs.writeFileSync(outFile, finalCss, 'utf8');
  console.log(`[build-css] Compiled ${path.relative(clientDir, outFile)} (${finalCss.length} bytes)`);
}

buildCss().catch((error) => {
  console.error('[build-css] Failed to compile Tailwind CSS:', error);
  process.exit(1);
});
