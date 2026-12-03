import { spawn } from "node:child_process";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(projectRoot);
dotenv.config();
dotenv.config({ path: ".env.local", override: true });

const backendPort = Number(process.env.PORT ?? process.env.PHOTO_SERVER_PORT ?? 3000);
const healthUrl = `http://127.0.0.1:${backendPort}/api/health`;
const viteEntry = path.join(projectRoot, "node_modules", "vite", "bin", "vite.js");
const childProcesses = [];
let shuttingDown = false;
let viteProcess;

function startNode(args) {
  const child = spawn(process.execPath, args, {
    cwd: projectRoot,
    env: process.env,
    stdio: "inherit",
  });
  childProcesses.push(child);
  return child;
}

function stopOwnedProcesses() {
  if (shuttingDown) return;
  shuttingDown = true;
  childProcesses.forEach((child) => {
    if (child.exitCode === null && !child.killed) child.kill();
  });
}

process.on("SIGINT", stopOwnedProcesses);
process.on("SIGTERM", stopOwnedProcesses);

async function isApiReady() {
  try {
    const response = await fetch(healthUrl, { signal: AbortSignal.timeout(750) });
    return response.ok;
  } catch {
    return false;
  }
}

async function waitForApi(serverProcess) {
  const deadline = Date.now() + 30_000;
  while (!shuttingDown && Date.now() < deadline) {
    if (await isApiReady()) return true;
    if (serverProcess && serverProcess.exitCode !== null) return false;
    await delay(250);
  }
  return false;
}

const apiWasAlreadyRunning = await isApiReady();
let serverProcess;

if (!apiWasAlreadyRunning) {
  console.log(`Aguardando a API local na porta ${backendPort}...`);
  serverProcess = startNode(["--import", "tsx", "server/index.ts"]);
  const serverStarted = await waitForApi(serverProcess);
  if (!serverStarted) {
    if (!shuttingDown) console.error("A API nao iniciou em 30 segundos. O Vite nao foi iniciado.");
    stopOwnedProcesses();
    process.exitCode = 1;
  }
}

if (!shuttingDown && (apiWasAlreadyRunning || serverProcess?.exitCode === null)) {
  viteProcess = startNode([viteEntry, "--host", "0.0.0.0"]);
  viteProcess.on("exit", (code, signal) => {
    if (!shuttingDown) {
      shuttingDown = true;
      if (serverProcess?.exitCode === null && !serverProcess.killed) serverProcess.kill();
    }
    process.exitCode = code ?? (signal ? 1 : 0);
  });

  serverProcess?.on("exit", (code) => {
    if (!shuttingDown && viteProcess?.exitCode === null) {
      console.error(`A API foi encerrada com codigo ${code ?? "desconhecido"}.`);
      viteProcess.kill();
      process.exitCode = code ?? 1;
    }
  });
}
