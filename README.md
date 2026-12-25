# Projeto Odisseia

**Jogar: https://caiocesarpaulista2-a11y.github.io/projeto-odisseia/**

Jogos de anatomia em 3D para aprender digitando, em português e inglês. Funcionam no celular e no computador, sem instalar.

- **Osso a Osso:** 73 ossos, 113 músculos e 71 nervos
- **Ultrassom do ombro:** simulador com transdutor em 3D, corte anatômico, doenças e quizzes
- **Vasos do abdome:** 62 artérias e 49 veias, com modos que seguem a aorta até os ramos e o órgão até o tronco

`docs/` é o site publicado. `fontes/` tem o código de cada jogo. Para gerar o site de novo, em cada pasta de `fontes/`:

```
npm install
INICIO=../../index.html node scripts/odisseia.mjs ../../docs/apps/<nome-do-app>
```

O ultrassom usa `npm install` e `INICIO=../../index.html node scripts/montar.mjs ../../docs/apps/ultrassom-do-ombro`.

## Créditos e licenças

- Jogo original: [Bone Name Typing](https://github.com/sy059922/bone-typing), made by [@iamnotwoodz](https://www.instagram.com/iamnotwoodz/). Código MIT (`LICENSE`).
- Modelos 3D: BodyParts3D © DBCLS (CC BY-SA 2.1 JP) e Z-Anatomy (CC BY-SA 4.0). Os modelos modificados seguem as mesmas licenças.
  Alterações e trajetos desenhados: `CREDITS.md` em `fontes/*/public/models/` e `CREDITOS.md` do ultrassom.
- Fontes: Forum, Noto Sans KR e JetBrains Mono (OFL).

Uso educacional. Não serve para diagnóstico. Conteúdo em revisão.
