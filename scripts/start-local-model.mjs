import { spawn } from "node:child_process";
import { copyFile, readdir, access, writeFile } from "node:fs/promises";
import { constants } from "node:fs";
import { randomBytes } from "node:crypto";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const runtime = fileURLToPath(new URL("../.ragebait-runtime/", import.meta.url));
const library = join(runtime, "ollama", "lib", "ollama");
const executable = join(library, "llama-server.exe");
const model = join(runtime, "qwen3-4b-q4km.gguf");
const cuda = join(library, "cuda_v12");
const template = fileURLToPath(new URL("./qwen3-chat.jinja", import.meta.url));
const keyPath = join(runtime, "llama-api-key");

try {
  await access(model);
  await access(executable);
  try {
    await writeFile(keyPath, randomBytes(32).toString("hex"), { flag: "wx", mode: 0o600 });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  }
  for (const file of await readdir(cuda)) {
    if (!file.endsWith(".dll")) continue;
    try {
      await copyFile(join(cuda, file), join(library, file), constants.COPYFILE_EXCL);
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
  }
  const server = spawn(executable, [
    "--model", model, "--alias", "qwen3:4b", "--host", "127.0.0.1", "--port", "11435",
    "--ctx-size", "4096", "--gpu-layers", "auto", "--parallel", "1", "--reasoning", "off",
    "--reasoning-budget", "0", "--chat-template-file", template, "--api-key-file", keyPath, "--no-webui",
  ], { cwd: library, windowsHide: true, stdio: "inherit" });
  server.on("error", (error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
  server.on("close", (code) => { process.exitCode = code ?? 0; });
  process.on("SIGINT", () => server.kill());
  process.on("SIGTERM", () => server.kill());
} catch (error) {
  console.error(`Could not start the workspace-local model: ${error.message}`);
  process.exitCode = 1;
}
