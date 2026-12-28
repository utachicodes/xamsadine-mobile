/* eslint-env node */
/**
 * Fails when the app references a Convex function the backend does not expose.
 *
 * tsc cannot catch this here (see AGENTS.md): convex/_generated imports server
 * modules that live in the web repo, so `api` is effectively `any`.
 *
 *   node scripts/check-convex-contract.js <path-to-web>/convex
 *
 * Checks that every `api.module.fn` in app code exists, is public, and is
 * called with the matching hook (query / mutation / action). It does not check
 * argument or return shapes, or auth provider ids.
 */
const fs = require("fs");
const path = require("path");
const ts = require("typescript");

const APP_DIRS = ["app", "contexts", "lib", "components", "constants", "hooks"];
const SKIP = new Set(["node_modules", "_generated", "__tests__"]);

/** How the caller uses the reference -> the function kind it needs. */
const CALLERS = {
  useQuery: "query",
  usePaginatedQuery: "query",
  useMutation: "mutation",
  useAction: "action",
  query: "query",
  mutation: "mutation",
  action: "action",
};

function sourceFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (SKIP.has(entry.name)) return [];
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return /\.tsx?$/.test(entry.name) && !entry.name.endsWith(".d.ts") ? [full] : [];
  });
}

function parse(file) {
  return ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
}

/** Map of "module.fn" -> builder name, e.g. "query" or "internalMutation". */
function backendFunctions(convexDir) {
  const found = new Map();
  for (const file of sourceFiles(convexDir)) {
    const modulePath = path.relative(convexDir, file).replace(/\.tsx?$/, "").split(path.sep);
    for (const statement of parse(file).statements) {
      if (!ts.isVariableStatement(statement)) continue;
      if (!statement.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) continue;
      for (const { name, initializer } of statement.declarationList.declarations) {
        if (!ts.isIdentifier(name) || !initializer || !ts.isCallExpression(initializer)) continue;
        if (!ts.isIdentifier(initializer.expression)) continue;
        found.set([...modulePath, name.text].join("."), initializer.expression.text);
      }
    }
  }
  return found;
}

/** "a.b" for the expression `api.a.b`, otherwise null. */
function apiPath(node) {
  const parts = [];
  while (ts.isPropertyAccessExpression(node)) {
    parts.unshift(node.name.text);
    node = node.expression;
  }
  return ts.isIdentifier(node) && node.text === "api" && parts.length > 1 ? parts.join(".") : null;
}

function appReferences(root) {
  const refs = [];
  for (const file of APP_DIRS.flatMap((d) => sourceFiles(path.join(root, d)))) {
    const source = parse(file);
    const visit = (node) => {
      const name = ts.isPropertyAccessExpression(node) ? apiPath(node) : null;
      if (!name) return ts.forEachChild(node, visit);
      let caller;
      const call = node.parent;
      if (ts.isCallExpression(call) && call.arguments[0] === node) {
        const callee = call.expression;
        caller = ts.isIdentifier(callee)
          ? callee.text
          : ts.isPropertyAccessExpression(callee)
            ? callee.name.text
            : undefined;
      }
      const line = source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
      refs.push({ name, caller, where: `${path.relative(root, file)}:${line}` });
    };
    visit(source);
  }
  return refs;
}

function checkContract(root, convexDir) {
  const backend = backendFunctions(convexDir);
  if (backend.size === 0) throw new Error(`No Convex functions found in ${convexDir}`);
  const refs = appReferences(root);
  const problems = [];
  for (const { name, caller, where } of refs) {
    const builder = backend.get(name);
    const need = Object.prototype.hasOwnProperty.call(CALLERS, caller) ? CALLERS[caller] : null;
    if (!builder) problems.push(`${where} api.${name} does not exist in the backend`);
    else if (builder.startsWith("internal"))
      problems.push(`${where} api.${name} is ${builder}: clients cannot call it`);
    else if (need && builder !== need)
      problems.push(`${where} api.${name} is a ${builder} but is used with ${caller}`);
  }
  return { refs, problems };
}

module.exports = { checkContract };

if (require.main === module) {
  const convexDir = process.argv[2];
  if (!convexDir) {
    console.error("usage: node scripts/check-convex-contract.js <web>/convex");
    process.exit(2);
  }
  const { refs, problems } = checkContract(path.resolve(__dirname, ".."), path.resolve(convexDir));
  problems.forEach((p) => console.error(p));
  console.log(`${refs.length} Convex references checked, ${problems.length} problem(s)`);
  process.exit(problems.length ? 1 : 0);
}
