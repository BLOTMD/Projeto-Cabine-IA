# Cabine IA com Gemini

Frontend Vite + TypeScript para uma cabine de fotos com IA. O frontend pode ser publicado no Cloudflare Pages. O backend Node/Express continua separado, porque a chave do Gemini precisa ficar somente no servidor.

## Requisitos

- Node.js instalado
- Backend publicado em HTTPS
- Chave do Gemini configurada somente no backend
- Camera permitida no navegador

## Instalar

```bash
npm install
```

## Configurar ambiente

Arquivo `.env` para desenvolvimento/build do frontend:

```env
VITE_API_URL=https://seu-backend-aqui.com
VITE_BASE_PATH=/
```

Para testar localmente com o backend da sua maquina:

```env
VITE_API_URL=http://localhost:3000
VITE_BASE_PATH=/
```

Arquivo `.env` do backend:

```env
GEMINI_API_KEY=sua_chave_gemini_aqui
GEMINI_MODEL=gemini-2.5-flash
GEMINI_IMAGE_MODEL=gemini-2.5-flash-image
PUBLIC_BASE_URL=https://seu-backend-aqui.com
PUBLIC_HOST=seu-backend-aqui.com
PORT=3000
AI_PROVIDER=gemini
AI_MOCK_MODE=false
```

Nunca coloque `GEMINI_API_KEY` no frontend ou no Cloudflare Pages. O Pages hospeda arquivos estaticos e nao protege segredos de frontend.

## Rodar localmente

Para rodar backend e frontend juntos:

```bash
npm run dev:all
```

Abra:

```text
http://localhost:5173
```

## Publicar no Cloudflare Pages

No painel do Cloudflare Pages, conecte o repositorio e use:

```text
Build command: npm run build
Build output directory: dist
Root directory: /
```

Em Settings -> Environment variables, configure:

```text
VITE_API_URL=https://seu-backend-aqui.com
VITE_BASE_PATH=/
```

O arquivo `wrangler.toml` tambem aponta o output para `dist`, entao o deploy por terminal pode ser feito com:

```bash
npm run deploy:cloudflare
```

Para testar o build no ambiente local do Cloudflare:

```bash
npm run preview:cloudflare
```

## Backend

O Cloudflare Pages publica apenas o frontend estatico. Este projeto ainda precisa de um backend separado para:

- guardar `GEMINI_API_KEY`;
- chamar o Gemini;
- salvar imagens geradas;
- servir a pagina de download do QR Code.

Opcoes praticas para o backend:

- manter o backend Node/Express em um servidor/VPS com HTTPS;
- publicar em Render, Railway, Fly.io ou serviço equivalente;
- usar Cloudflare Tunnel apontando para o backend local durante testes.

Depois de publicar o backend, coloque a URL HTTPS dele em `VITE_API_URL`.

Se usar Cloudflare Tunnel, exponha tambem o backend. Exemplo:

```bash
cloudflared tunnel --url http://localhost:3000
```

Depois configure:

```env
VITE_API_URL=https://backend-alguma-coisa.trycloudflare.com
PUBLIC_BASE_URL=https://backend-alguma-coisa.trycloudflare.com
```

`VITE_API_URL` e usado pelo frontend para chamar `/api/generate-ai-photo` e `/api/photos`.
`PUBLIC_BASE_URL` e usado pelo backend para devolver links publicos de `/download` e `/uploads` para o QR Code.

Sem `PUBLIC_BASE_URL`, o backend volta ao modo antigo e monta URLs com `PUBLIC_HOST` e `PORT`.

## Camera no Cloudflare

Cloudflare Pages usa HTTPS, entao a camera pode funcionar no dominio `*.pages.dev` ou em dominio proprio. Se a camera nao abrir, verifique a permissao do navegador e se o site realmente esta em HTTPS.

## GitHub Pages opcional

O workflow de GitHub Pages continua existindo em:

```text
.github/workflows/deploy.yml
```

Ele usa `VITE_BASE_PATH=/Projeto-Cabine-IA/` somente durante o build do GitHub Pages. Para Cloudflare Pages, mantenha `VITE_BASE_PATH=/`.

URL esperada no GitHub Pages:

```text
https://blotmd.github.io/Projeto-Cabine-IA/
```

## Fluxo

```text
Camera
-> captura da foto
-> escolha do estilo
-> POST ${VITE_API_URL}/api/generate-ai-photo
-> backend melhora o prompt com Gemini
-> backend envia imagem + prompt final para Gemini
-> backend salva em server/uploads/
-> frontend mostra a imagem final
-> QR Code aponta para pagina de download do backend
```

## Gemini

O Gemini melhora o prompt do estilo escolhido e gera a imagem final no backend.

Se `GEMINI_API_KEY` nao estiver configurada ou se Gemini falhar, o frontend usa o processamento local como fallback.

Servicos responsaveis:

```text
server/geminiPromptService.ts
server/geminiImageService.ts
```

## Build

```bash
npm run build
```
