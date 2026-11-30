import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { ESLint } from 'eslint';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Follow Git's maintained-file inventory, including new files and excluding local/build data. */
export function maintainedSourceFiles(root) {
  const listed = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], {
    cwd: root, encoding: 'utf8',
  });
  return [...new Set(listed.split('\0'))].filter(name => /\.(?:js|mjs|cjs|html)$/.test(name)
    && fs.existsSync(path.join(root, name))).sort();
}

/** Keep classic scripts in one scope; module scripts retain their own bindings. */
export function inlineJavaScript(source) {
  const modules = [];
  const classicLines = [];
  let classic = '', scriptIndex = 0;
  for (const match of source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    scriptIndex++;
    const attributes = match[1];
    if (/(?:^|\s)src\s*=/i.test(attributes)) continue;
    const typeAttribute = attributes.match(/(?:^|\s)type\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const type = (typeAttribute?.[1] || typeAttribute?.[2] || typeAttribute?.[3] || '').toLowerCase();
    if (type && !['module', 'text/javascript', 'application/javascript'].includes(type)) continue;
    const code = match[2];
    const start = match.index + match[0].indexOf('>') + 1;
    const line = source.slice(0, start).split('\n').length;
    const columnOffset = start - (source.lastIndexOf('\n', start - 1) + 1);
    const locations = code.split('\n').map((_, index) => ({ line: line + index, columnOffset: index ? 0 : columnOffset }));
    if (type === 'module') modules.push({ suffix: `.inline-${scriptIndex}.mjs`, source: code, locations });
    else {
      // A newline ends line comments; a semicolon preserves separate-script
      // parsing boundaries without losing their shared global bindings.
      classic += code + '\n;\n';
      classicLines.push(...locations, locations.at(-1));
    }
  }
  if (classic) modules.unshift({ suffix: '.inline.js', source: classic, locations: classicLines });
  return modules;
}

export async function lintMaintainedSource(root = projectRoot) {
  const files = maintainedSourceFiles(root);
  const eslint = new ESLint({ cwd: root });
  const scripts = files.filter(name => !name.endsWith('.html'));
  const results = scripts.length ? await eslint.lintFiles(scripts) : [];
  let inlineCount = 0;
  for (const name of files.filter(name => name.endsWith('.html'))) {
    for (const inline of inlineJavaScript(fs.readFileSync(path.join(root, name), 'utf8'))) {
      const checked = await eslint.lintText(inline.source, { filePath: name + inline.suffix });
      for (const result of checked) {
        result.filePath = path.join(root, name);
        for (const message of result.messages) {
          for (const [lineKey, columnKey] of [['line', 'column'], ['endLine', 'endColumn']]) {
            const location = inline.locations[message[lineKey] - 1];
            if (!location) continue;
            message[lineKey] = location.line;
            if (message[columnKey]) message[columnKey] += location.columnOffset;
          }
        }
      }
      results.push(...checked);
      inlineCount++;
    }
  }
  return { eslint, results, scriptCount: scripts.length, inlineCount };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { eslint, results, scriptCount, inlineCount } = await lintMaintainedSource();
  const formatter = await eslint.loadFormatter('stylish');
  const formatted = formatter.format(results);
  if (formatted) process.stdout.write(formatted);
  const errors = results.reduce((sum, result) => sum + result.errorCount, 0);
  console.log(`Linted ${scriptCount} maintained JavaScript files and ${inlineCount} inline script scopes; ${errors} errors.`);
  process.exitCode = errors ? 1 : 0;
}
