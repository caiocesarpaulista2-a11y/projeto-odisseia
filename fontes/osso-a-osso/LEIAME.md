# Osso a Osso (nome provisório)

Versão em português e inglês do [Bone Name Typing](https://github.com/sy059922/bone-typing), de [@iamnotwoodz](https://www.instagram.com/iamnotwoodz/).

## Rodar

Precisa do [Node.js](https://nodejs.org) LTS. Dentro desta pasta:

```
npm install
npm run dev
```

Para gerar a versão de publicação: `npm run build`.

## O que mudou em relação ao original

- Tela em português ou inglês (o coreano saiu dos menus)
- Digitação em português: 73 ossos, 113 músculos e 71 nervos, com uma frase para cada
- Maiúsculas e acentos são opcionais ("femur" vale por "Fêmur")
- Teclado da tela em ABNT2, mostrando a tecla de acento e a letra
- No celular, nomes longos diminuem para caber inteiros e os botões respeitam a borda da tela
- Links de compartilhamento usam o endereço em que o jogo estiver publicado

Os textos ficam em `src/data/pt.ts` (anatomia) e `src/lib/i18n.ts` (telas).

## Falta fazer

1. Revisar os termos e as frases de `src/data/pt.ts` com alguém da área.
2. Traduzir as frases extras: estão em `src/data/sentences.ts` e entram em `PT_MORE`, na mesma ordem. Até lá, o modo Frases em português tem uma frase por estrutura.
3. Ranking online: criar um projeto próprio no Supabase. As migrações em `supabase/` só conhecem coreano e inglês e precisam aceitar os modos `pt-word` e `pt-sentence`. Sem isso, o ranking fica só no aparelho.
4. Antes de publicar: `api/og.ts`, `api/r.ts`, `public/og.png` e `public/privacy.html` ainda são os do original, em coreano.

## Licenças

- Código: MIT, © 2026 iamnotwoodz. Manter o arquivo `LICENSE`.
- O autor pede que o crédito `made by @iamnotwoodz` continue na tela.
- Modelos 3D: CC BY-SA (BodyParts3D e Z-Anatomy). Manter os créditos e `public/models/CREDITS.md`.
