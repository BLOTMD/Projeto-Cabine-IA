# Cabine IA

Cabine de fotos com IA usando frontend em HTML, CSS, TypeScript e Vite, com backend Node.js + Express para chamar a API de imagens do Gemini.

## Requisitos

- Node.js instalado
- Chave do Gemini configurada apenas no backend

## Configurar ambiente

Crie um arquivo `.env` na raiz do projeto:

```env
GEMINI_API_KEY=sua_chave_aqui
PORT=3001
GEMINI_IMAGE_MODEL=gemini-2.5-flash-image
```

Nunca coloque a chave no frontend.

## Rodar o projeto

Instalar dependências:

```bash
npm install
```

Rodar somente o frontend:

```bash
npm run dev
```

Rodar somente o backend:

```bash
npm run server
```

Rodar frontend e backend juntos:

```bash
npm run dev:all
```

Build do frontend:

```bash
npm run build
```

## Fluxo

```text
Tela inicial
→ Câmera
→ Captura da foto
→ Escolha do estilo
→ POST /api/generate-image
→ Gemini gera a imagem
→ server/storage/generated/
→ Resultado final com QR Code, download e impressão
```

## Backend

Endpoint principal:

```text
POST /api/generate-image
```

Payload:

```json
{
  "imageDataUrl": "foto capturada em base64",
  "styleId": "cyberpunk",
  "prompt": "prompt do estilo selecionado"
}
```

Resposta:

```json
{
  "generatedImageUrl": "http://127.0.0.1:3001/generated/arquivo.png",
  "downloadUrl": "http://127.0.0.1:3001/generated/arquivo.png"
}
```

As imagens geradas são salvas em `server/storage/generated/`.

## Estrutura

```text
index.html
styles.css
package.json
tsconfig.json
vite.config.ts

src/
  app.ts
  types.ts
  homeScreen.ts
  cameraScreen.ts
  postPhotoScreen.ts
  styleSelector.ts
  apiClient.ts
  qrCode.ts
  storage.ts
  cleanup.ts

server/
  server.ts
  storage/
    generated/
```

## QR Code

O QR Code ainda é um placeholder visual em `src/qrCode.ts`, mas agora recebe a URL real retornada pelo backend. Para produção, substitua esse arquivo por uma biblioteca real de QR Code.
