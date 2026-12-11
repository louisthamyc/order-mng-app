// PostToolUse hook: run ESLint on a .ts/.tsx/.js/.jsx file right after Claude edits it.
// Exit code 2 feeds the lint errors back to Claude so it can fix them.
const path = require("path");
const fs = require("fs");
const { spawnSync } = require("child_process");

let input = "";
process.stdin.on("data", (chunk) => (input += chunk));
process.stdin.on("end", () => {
  let filePath;
  try {
    filePath = JSON.parse(input).tool_input?.file_path;
  } catch {
    process.exit(0);
  }
  if (!filePath || !/\.(tsx?|jsx?)$/.test(filePath)) process.exit(0);

  const projectDir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const abs = path.resolve(projectDir, filePath);
  const rel = path.relative(projectDir, abs);
  if (rel.startsWith("..") || rel.split(path.sep).includes("node_modules") || !fs.existsSync(abs)) {
    process.exit(0);
  }

  const eslintBin = path.join(projectDir, "node_modules", "eslint", "bin", "eslint.js");
  if (!fs.existsSync(eslintBin)) process.exit(0);

  const result = spawnSync(process.execPath, [eslintBin, "--no-warn-ignored", "--max-warnings", "0", abs], {
    cwd: projectDir,
    encoding: "utf8",
  });

  if (result.status !== 0) {
    process.stderr.write(`ESLint found problems in ${rel}:\n${result.stdout}${result.stderr}`);
    process.exit(2);
  }
  process.exit(0);
});
