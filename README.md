# Fotos de IA com OpenAI

App Vite + TypeScript para tirar uma foto, escolher um estilo e gerar uma imagem. A chamada de edicao usa a API de imagens da OpenAI no backend Node/Express; a chave nunca vai para o navegador.

## Configuracao

No `.env` do backend, configure sua chave da plataforma da API OpenAI (ChatGPT Plus nao inclui automaticamente creditos da API):

```env
VITE_API_URL=http://localhost:3000
VITE_BASE_PATH=/
OPENAI_API_KEY=sua_chave_openai_aqui
OPENAI_IMAGE_MODEL=gpt-image-2
ENABLE_PROMPT_ENHANCEMENT=false
OPENAI_TEXT_MODEL=gpt-4.1-mini
PUBLIC_BASE_URL=
PORT=3000
AI_MOCK_MODE=false
```

Nunca use `VITE_OPENAI_API_KEY`: variaveis `VITE_` sao publicadas no bundle do navegador. Nao compartilhe nem envie sua chave ao Git. O endpoint `/api/health` informa apenas se a chave parece configurada, sem revelar prefixo ou tamanho.

`ENABLE_PROMPT_ENHANCEMENT=false` evita uma segunda chamada paga de texto a cada imagem. O prompt local ja combina o estilo escolhido com regras para preservar identidade e composicao. Ative somente se quiser refinamento adicional; ele usa `OPENAI_TEXT_MODEL`.

Com `PUBLIC_BASE_URL` vazio, o backend tenta detectar o IP da rede para o QR Code. Para celular na mesma rede, configure `PUBLIC_BASE_URL=http://SEU-IP-NA-REDE:3000`.

Depois de alterar `.env`, reinicie o servidor. Para rodar localmente:

```bash
npm install
npm run dev:all
```

Abra `http://localhost:5173`.

## API

- `GET /api/health`
- `POST /api/generate-ai-photo`
- `POST /api/photos`
- `GET /api/photos/history`
- `GET /download/:filename`

Edicao usa `POST https://api.openai.com/v1/images/edits`, enviando a imagem e o prompt por multipart/form-data. O formato de saida e PNG.

## Publicar

No Cloudflare Pages, publique `dist` e configure `VITE_API_URL` com a URL publica do backend. No servidor backend, configure `OPENAI_API_KEY` e `PUBLIC_BASE_URL`. Mantenha `.env` fora do Git; ele ja consta no `.gitignore`.
