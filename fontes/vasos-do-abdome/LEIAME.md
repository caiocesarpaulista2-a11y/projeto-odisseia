# Vasos do abdome

62 artérias e 49 veias em 3D, em português e inglês. Adaptação do [Bone Name Typing](https://github.com/sy059922/bone-typing),
de [@iamnotwoodz](https://www.instagram.com/iamnotwoodz/) (código MIT).

- **Ranking / Estudo:** o vaso acende e a pessoa digita o nome ou uma frase
- **Da aorta aos ramos / Da cava às tributárias:** diz todos os ramos, em qualquer ordem, e escolhe por onde seguir
- **Do órgão à aorta / à cava:** diz os vasos do órgão e segue cada um até o tronco

Rodar: `npm install` e `npm run dev`. Versão que abre com dois cliques: `node scripts/odisseia.mjs <pasta>`.
Nomes, frases, árvore de ramos, órgãos e sinônimos: `src/data/vasos.ts`. Modos de caminho: `src/components/Caminho.tsx`.
Modelo 3D, licença e trechos desenhados: `public/models/CREDITS.md`.

Antes de publicar: revisar nomes, frases e trajetos com alguém da área, e manter os créditos.
