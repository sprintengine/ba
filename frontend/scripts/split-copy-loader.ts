/**
 * Turbopack loader for `src/lib/copy/*.ts`: lets a whole area's words live in one file without every page loading all of
 * them. The bundler ships a module whole, so the file becomes a list of re-exports, one small module for each export
 * (`booking.ts?words=reviewStep`), and a page gets only the exports that it imports. TypeScript, tests and the mobile
 * app read the files as they are.
 */
import path from "node:path";
import ts from "typescript";

/** The names that a top-level statement declares. */
function declared(statement: ts.Statement): string[] {
  if (ts.isVariableStatement(statement)) {
    return statement.declarationList.declarations.map((d) => {
      if (!ts.isIdentifier(d.name)) throw new Error("Copy files can't destructure at the top level.");
      return d.name.text;
    });
  }
  return ts.isFunctionDeclaration(statement) && statement.name ? [statement.name.text] : [];
}

const isType = (s: ts.Statement) => ts.isTypeAliasDeclaration(s) || ts.isInterfaceDeclaration(s);
const isExported = (s: ts.Statement) =>
  ts.canHaveModifiers(s) && Boolean(ts.getModifiers(s)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword));

function identifiers(node: ts.Node, found = new Set<string>()): Set<string> {
  if (ts.isIdentifier(node)) found.add(node.text);
  ts.forEachChild(node, (child) => void identifiers(child, found));
  return found;
}

/** The file's list of re-exports, or the one module that holds the export called `only`. */
export function splitCopy(source: string, fileName: string, only: string | null): string {
  const file = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true);
  const self = `./${path.basename(fileName)}`;
  const from = (name: string) => JSON.stringify(`${self}?words=${name}`);
  const code = file.statements.filter((s) => !isType(s));
  const exported = new Map<string, ts.Statement>();
  const local = new Map<string, ts.Statement>();
  for (const statement of code) {
    if (ts.isImportDeclaration(statement)) continue;
    const [name, ...others] = declared(statement);
    if (!name || others.length > 0)
      throw new Error(`${self}: every top-level statement must declare one name.`);
    (isExported(statement) ? exported : local).set(name, statement);
  }
  if (!only) return [...exported.keys()].map((name) => `export { ${name} } from ${from(name)};`).join("\n");

  const main = exported.get(only);
  if (!main) throw new Error(`${self} has no export called ${only}.`);
  const siblings = new Set<string>();
  const locals = new Set<string>();
  const visit = (statement: ts.Statement) => {
    for (const name of identifiers(statement)) {
      if (exported.has(name) && name !== only) siblings.add(name);
      const helper = local.get(name);
      if (helper && !locals.has(name)) {
        locals.add(name);
        visit(helper);
      }
    }
  };
  visit(main);
  return [
    ...file.statements.filter((s) => ts.isImportDeclaration(s) || isType(s)).map((s) => s.getText()),
    ...[...siblings].map((name) => `import { ${name} } from ${from(name)};`),
    ...[...local].filter(([name]) => locals.has(name)).map(([, s]) => s.getText()),
    main.getText(),
  ].join("\n");
}

export default function splitCopyLoader(
  this: { resourceQuery: string; resourcePath: string },
  source: string,
): string {
  const only = new URLSearchParams(this.resourceQuery).get("words");
  return splitCopy(source, this.resourcePath, only);
}
