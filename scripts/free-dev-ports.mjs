import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const devPorts = new Set(["3000", "3001", "5173", "5174"]);
const currentPid = String(process.pid);
const projectRoot = process.cwd();

if (process.platform !== "win32") {
  process.exit(0);
}

await killOldProjectProcesses();
await killProcessesByPort();

async function killOldProjectProcesses() {
  const quotedProjectRoot = toPowerShellString(projectRoot);
  const script = `
$projectRoot = ${quotedProjectRoot}
$currentPid = ${currentPid}
Get-CimInstance Win32_Process |
  Where-Object {
    $_.ProcessId -ne $currentPid -and
    $_.CommandLine -and
    $_.CommandLine.Contains($projectRoot) -and
    ($_.Name -eq 'node.exe' -or $_.Name -eq 'npm.cmd' -or $_.Name -eq 'cmd.exe')
  } |
  ForEach-Object {
    Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
  }
`;

  try {
    await execFileAsync("powershell.exe", ["-NoProfile", "-Command", script], {
      windowsHide: true,
    });
  } catch {
    // Port cleanup below still catches the common stale server case.
  }
}

async function killProcessesByPort() {
  const script = `
$currentPid = ${currentPid}
$ports = @(${Array.from(devPorts).join(", ")})
Get-NetTCPConnection -LocalPort $ports -State Listen -ErrorAction SilentlyContinue |
  Select-Object -ExpandProperty OwningProcess -Unique |
  Where-Object { $_ -ne $currentPid } |
  ForEach-Object {
    Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue
  }
`;

  try {
    await execFileAsync("powershell.exe", ["-NoProfile", "-Command", script], {
      windowsHide: true,
    });
  } catch {
    // Processes may have already exited between lookup and stop.
  }
}

function toPowerShellString(value) {
  return `'${value.replaceAll("'", "''")}'`;
}
