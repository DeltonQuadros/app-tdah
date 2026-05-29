# FOCO·3 — Planner Diário PWA

Sistema de organização diária com Big 3, blocos de tempo e captura rápida.
Construído para funcionar offline como PWA instalável no celular e desktop.

---

## Deploy na Vercel (5 minutos)

### Opção A — Via GitHub (recomendado)

1. Crie um repositório no GitHub (pode ser privado)
2. Suba os arquivos deste projeto para o repositório
3. Acesse [vercel.com](https://vercel.com) → **Add New Project**
4. Conecte o repositório → Vercel detecta Vite automaticamente
5. Clique em **Deploy** — pronto, você terá uma URL pública

### Opção B — Via Vercel CLI

```bash
npm install -g vercel
vercel login
vercel --prod
```

---

## Rodar localmente

```bash
npm install
npm run dev
```

Acesse: http://localhost:5173

---

## Instalar como app no celular

Após o deploy, acesse a URL no Safari (iOS) ou Chrome (Android):

- **iOS Safari**: toque no ícone de compartilhar → "Adicionar à Tela Inicial"
- **Android Chrome**: toque nos 3 pontos → "Adicionar à tela inicial"

O app instala como um aplicativo nativo, funciona offline e não aparece como site no navegador.

---

## Estrutura

```
foco3/
├── src/
│   ├── main.jsx       # Entry point React
│   └── App.jsx        # Componente principal
├── public/
│   └── icons/         # Ícones PWA (192px e 512px)
├── index.html
├── vite.config.js     # Configuração Vite + PWA
└── package.json
```

## Dados

Os dados ficam salvos no `localStorage` do navegador, por dia.
Entradas com mais de 60 dias são limpas automaticamente.
Não há servidor — tudo é local no seu dispositivo.
