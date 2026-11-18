const fs = require('node:fs');
const path = require('node:path');

const output = path.join(process.cwd(), 'dist', 'index.html');
const metadata = [
  '<meta name="description" content="Seu próximo carro começa aqui. Veículos selecionados, procedência e atendimento de confiança em Marabá, Pará." />',
  '<meta property="og:type" content="website" />',
  '<meta property="og:title" content="Lustosão Veículos | Seu próximo carro começa aqui" />',
  '<meta property="og:description" content="Veículos selecionados, procedência e atendimento de confiança em Marabá, Pará." />',
  '<meta property="og:image" content="/favicon.svg" />',
  '<meta name="twitter:card" content="summary" />',
].join('\n    ');

if (!fs.existsSync(output)) {
  throw new Error(`Expo export did not create ${output}`);
}

let html = fs.readFileSync(output, 'utf8');
html = html.replace(/<meta[^>]+(?:name|property)=["'](?:description|og:[^"']+|twitter:[^"']+)["'][^>]*>/gi, '');
html = html.replace(/<title>.*?<\/title>/i, '<title>Lustosão Veículos | Seu próximo carro começa aqui</title>');
html = html.replace(/<head([^>]*)>/i, (head) => `${head}\n    ${metadata}`);
html = html.replace(/<html\b[^>]*>/i, '<html lang="pt-BR">');
fs.writeFileSync(output, html);
