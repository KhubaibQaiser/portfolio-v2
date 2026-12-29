import { execFileSync } from "node:child_process";
import { cpSync, existsSync, readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const runtime = fileURLToPath(new URL("../lambda-runtime/", import.meta.url));
const { dependencies } = JSON.parse(
  readFileSync(path.join(runtime, "package.json"), "utf8"),
) as {
  dependencies: Record<string, string>;
};

// OpenNext's install hook catches npm errors and can still emit a broken Lambda.
// Resolve the same locked Linux tree once for both servers, failing on any error.
export function installServerDependencies(): void {
  execFileSync(
    "npm",
    ["ci", "--os=linux", "--cpu=arm64", "--ignore-scripts", "--no-audit", "--no-fund"],
    {
      cwd: runtime,
      stdio: "inherit",
    },
  );
}

export function verifyServerDependencies(server: string): void {
  const root = realpathSync(server);
  const resolve = createRequire(path.join(root, "index.mjs")).resolve;
  for (const id of [
    "@swc/helpers/_/_interop_require_default",
    ...Object.keys(dependencies),
  ]) {
    // Unless checked, Node can walk up into the checkout's node_modules,
    // which isn't included in the generated Lambda ZIP.
    const resolved = realpathSync(resolve(id));
    if (!resolved.startsWith(root + path.sep)) {
      throw new Error(
        `Missing bundled dependency ${id} in ${root} (resolved outside the Lambda)`,
      );
    }
  }
}

export function packageServerDependencies(appDir: string): void {
  const server = path.join(appDir, ".open-next", "server-functions", "default");
  if (!existsSync(path.join(server, "index.mjs"))) {
    throw new Error(`Missing OpenNext server entry point in ${server}`);
  }
  cpSync(path.join(runtime, "node_modules"), path.join(server, "node_modules"), {
    recursive: true,
    dereference: true,
  });
  verifyServerDependencies(server);
}
