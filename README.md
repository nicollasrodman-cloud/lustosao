# Lustosão Veículos

Site responsivo em React Native + Expo, com exportação web estática.

## Executar

```bash
npm install
npm run web
```

Para gerar os arquivos web de produção:

```bash
npm run build
```

## Conteúdo editável

- Estoque de exemplo, WhatsApp, endereço, horários, indicadores e imagens: `src/data.ts`.
- Componentes principais e seções: `App.tsx`.
- O build injeta título, descrição e tags Open Graph no HTML gerado por Expo.
- A identidade usa um wordmark tipográfico. As fotos do site são imagens ilustrativas temporárias; substitua pelos arquivos originais das entregas e pela logo oficial antes de divulgar a versão final.
- Os dados de estoque e avaliações estão identificados como exemplos; não representam anúncios nem depoimentos confirmados.

## Publicação na Vercel

Configure `npm run build` como comando de build e `dist` como diretório de saída. O projeto requer Node.js 22.13 ou superior.
