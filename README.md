# Fotos de IA com Gemini

App Vite + TypeScript para tirar uma foto, escolher um estilo e gerar uma imagem com IA. O frontend pode ser publicado como site estatico, mas a chamada ao Gemini fica no backend Node/Express para proteger a chave.

## Importante sobre a chave Gemini

Use `GEMINI_API_KEY` no `.env` do backend.

Nao use `VITE_GEMINI_API_KEY`. Variaveis com prefixo `VITE_` entram no bundle do navegador e ficam publicas.

O backend valida a chave antes da chamada:

```text
GEMINI_API_KEY precisa existir
GEMINI_API_KEY normalmente comeca com AIza
placeholders sao recusados
```

No log, o servidor mostra apenas diagnostico seguro:

```text
exists=true startsWithAIza=true length=... first4=AIza
```

## Configurar

Exemplo de `.env` local:

```env
VITE_API_URL=http://localhost:3000
VITE_BASE_PATH=/

GEMINI_API_KEY=sua_chave_real_do_google_ai_studio
GEMINI_MODEL=gemini-2.5-flash
GEMINI_IMAGE_MODEL=gemini-2.5-flash-image
PUBLIC_BASE_URL=
PORT=3000
AI_PROVIDER=gemini
AI_MOCK_MODE=false
```

Com `PUBLIC_BASE_URL` vazio, o backend tenta detectar o IP da rede para o QR Code. Para celular na mesma rede, voce tambem pode preencher manualmente:

```env
PUBLIC_BASE_URL=http://SEU-IP-NA-REDE:3000
```

Depois de mudar o `.env`, reinicie o servidor:

```bash
npm run dev:all
```

## Rodar

```bash
npm install
npm run dev:all
```

Abra:

```text
http://localhost:5173
```

## Backend

Rotas principais:

```text
GET  /api/health
POST /api/generate-ai-photo
POST /api/photos
GET  /api/photos/history
GET  /download/:filename
```

`/api/health` inclui diagnostico seguro da chave Gemini, sem imprimir a chave completa.

`POST /api/photos` salva a imagem final em `server/uploads/generated` e retorna a URL publica para QR Code, download e historico. A pasta e criada automaticamente e o backend mantem apenas as imagens mais recentes para evitar crescimento indefinido.

`GET /api/photos/history?limit=20` retorna as fotos mais recentes primeiro para a barra de historico da tela inicial.

## Gemini

Endpoint REST usado pelo backend:

```text
https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_IMAGE_MODEL}:generateContent
```

Header usado:

```text
x-goog-api-key: GEMINI_API_KEY
```

Modelo padrao de imagem:

```text
gemini-2.5-flash-image
```

Esse modelo suporta geracao/edicao de imagem com texto + imagem de entrada na API Gemini.

## Publicar

No Cloudflare Pages, publique `dist` e configure:

```text
VITE_API_URL=https://url-publica-do-backend
VITE_BASE_PATH=/
```

No servidor do backend, configure:

```text
GEMINI_API_KEY=sua_chave_real
PUBLIC_BASE_URL=https://url-publica-do-backend
```

Se o frontend estiver em HTTPS, use tambem backend HTTPS. Nao use `http://10.x.x.x:3000` como `VITE_API_URL` quando o site estiver aberto por Cloudflare Tunnel.

Mantenha `.env` fora do Git. Ele ja esta no `.gitignore`.
