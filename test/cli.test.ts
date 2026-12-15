import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadFlags } from '../src/flags.ts';
import { fixture, cli } from './helpers.ts';

// Runs `list` in dir with a module hook that swaps the command's src/flags.ts for a wrapper
// recording, one JSON line per isEnabled call, the name and whether a context other than undefined was given.
function listEvaluations(dir: string): string[] {
  const flags = pathToFileURL(resolve('src/flags.ts')).href;
  const spy = join(dir, 'spy.mjs');
  const hook = join(dir, 'hook.mjs');
  const log = join(dir, 'evaluations.log');
  writeFileSync(spy, `import { appendFileSync } from 'node:fs';
import { loadFlags as load } from ${JSON.stringify(`${flags}?unspied`)};
export function loadFlags(path) {
  const flags = load(path);
  return { ...flags, isEnabled(name, context) {
    appendFileSync(${JSON.stringify(log)}, JSON.stringify({ name, contextGiven: context !== undefined }) + '\\n');
    return flags.isEnabled(name, context);
  } };
}
`);
  writeFileSync(hook, `import { registerHooks } from 'node:module';
registerHooks({ resolve(specifier, context, next) {
  const result = next(specifier, context);
  return result.url === ${JSON.stringify(flags)} ? { url: ${JSON.stringify(pathToFileURL(spy).href)}, format: 'module', shortCircuit: true } : result;
} });
`);
  const result = cli(['list'], dir, { ...process.env, NODE_OPTIONS: `--import=${pathToFileURL(hook).href}` });
  assert.equal(result.status, 0, result.stderr);
  return readFileSync(log, 'utf8').trim().split('\n');
}

test('CLI-1: flipitty eval reports the selected file library value', () => {
  fixture('{"yes":false,"no":true}', (_, dir) => {
    const selected = join(dir, 'other.json');
    writeFileSync(selected, '{"yes":true,"no":false}');
    for (const [flag, value, status] of [['yes', 'true', 0], ['no', 'false', 1]] as const) {
      const result = cli(['eval', flag, '--file', selected], dir);
      assert.equal(result.error, undefined);
      assert.equal(result.status, status);
      assert.equal(result.stdout, `${value}\n`);
      assert.equal(result.stderr, '');
    }
  });
});

test('CLI-2: answer statuses differ from usage, file and rule errors', () => {
  fixture('{"on":true,"off":false,"bad":5}', (path, dir) => {
    for (const [flag, status] of [['on', 0], ['off', 1]] as const) {
      const result = cli(['eval', flag], dir);
      assert.equal(result.status, status);
      assert.equal(result.stdout, `${status === 0}\n`);
      assert.equal(result.stderr, '');
    }
    const valid = join(dir, 'valid.json');
    const empty = join(dir, 'empty.json');
    writeFileSync(valid, '{"off":false}');
    writeFileSync(empty, '{}');
    for (const file of [valid, empty]) {
      assert.equal(cli(['list', '--file', file], dir).status, 0, file);
    }
    const invalidArguments = [
      [],
      ['ls'],
      ['list', 'extra'],
      ['list'],
      ['list', '--file', 'missing.json'],
      ['eval'],
      ['eval', 'on', '--file'],
      ['eval', 'on', 'extra'],
      ['eval', 'on', '--file', path, 'extra'],
      ['eval', 'on', '--file', 'missing.json'],
      ['eval', 'bad']
    ];
    for (const args of invalidArguments) {
      const result = cli(args, dir);
      assert.equal(result.status, 2, JSON.stringify(args));
      assert.equal(result.stdout, '');
      assert.ok(result.stderr.trim());
    }
    writeFileSync(path, '{');
    assert.equal(cli(['eval', 'on'], dir).status, 2);
  });
});

test('CLI-3: absent flag is off with a warning naming flag and file', () => {
  fixture('{}', (path, dir) => {
    for (const name of ['missing', 'xray', 'toString']) {
      const result = cli(['eval', name], dir);
      assert.equal(result.status, 1, name);
      assert.equal(result.stdout, 'false\n');
      assert.match(result.stderr, /Warning/);
      assert.ok(result.stderr.split(path).join('').includes(name), name);
      assert.ok(result.stderr.includes(path));
    }
  });
});

test('CLI-4: file option order, help and contextual diagnostics', () => {
  fixture('{"on":true,"bad":5,"--help":true}', (path, dir) => {
    assert.equal(cli(['eval', '--file', path, 'on'], dir).status, 0);
    const listable = join(dir, 'listable.json');
    writeFileSync(listable, '{"on":true}');
    for (const args of [['list', '--file', listable], ['--file', listable, 'list']]) {
      assert.equal(cli(args, dir).status, 0, JSON.stringify(args));
    }
    writeFileSync(join(dir, '-flags.json'), '{"dashed":true}');
    const joined = cli(['--file=-flags.json', 'list'], dir);
    assert.equal(joined.status, 0, '--file=-flags.json lists the file of that name');
    assert.equal(joined.stdout, 'dashed\ttrue\n', '--file=-flags.json lists the file of that name');
    const help = cli(['--help'], dir).stdout;
    assert.match(help, /Usage: flipitty eval[^]*flipitty list/);
    const helpWins = [
      ['eval', '--help'], ['eval', '-h'], ['list', '--help'], ['list', '-h'],
      ['evl', '--help'], ['eval', 'a', 'b', '--help'], ['--help', 'eval', '--file='], ['--file', '', '--help'],
      ['--help', '--']
    ];
    for (const args of helpWins) {
      const result = cli(args, dir);
      assert.equal(result.status, 0, JSON.stringify(args));
      assert.equal(result.stdout, help, JSON.stringify(args));
      assert.equal(result.stderr, '', JSON.stringify(args));
    }
    for (const [flag, file] of [['bad', path], ['on', 'missing.json']] as const) {
      const result = cli(['eval', flag, '--file', file], dir);
      assert.equal(result.status, 2);
      assert.ok(result.stderr.includes(flag));
      assert.ok(result.stderr.includes(file));
    }
    for (const args of [['get', 'on'], ['eval', ''], ['list', 'on'], ['list', '--file', listable, 'on'], ['evl', '--help', '--json']]) {
      const result = cli(args, dir);
      assert.equal(result.status, 2, JSON.stringify(args));
      assert.equal(result.stdout, '');
    }
    const usageMistakes = [
      { args: ['--help', '--file'], words: ['--file', 'value'] },
      { args: ['--file', '--help'], words: ['--file', 'value'] },
      { args: ['list', '--file', '-h'], words: ['--file', 'value'] },
      { args: ['--file', '-flags.json', 'list'], words: ['--file', 'value'] },
      { args: ['--', '--help'], words: ['unknown command', '"--help"'] },
      { args: ['list', '--', '--help'], words: ['extra argument', '"--help"'] }
    ];
    for (const { args, words } of usageMistakes) {
      const result = cli(args, dir);
      assert.equal(result.status, 2, JSON.stringify(args));
      assert.equal(result.stdout, '', JSON.stringify(args));
      const [diagnostic] = result.stderr.split('\n');
      for (const word of words) {
        assert.ok(diagnostic.includes(word), `${JSON.stringify(args)}: ${word}`);
      }
    }
    const afterDoubleDash = cli(['eval', '--', '--help'], dir);
    assert.equal(afterDoubleDash.status, 0, 'eval -- --help answers for the flag named --help');
    assert.equal(afterDoubleDash.stdout, 'true\n');
    assert.equal(afterDoubleDash.stderr, '');
  });
});

test('CLI-5: diagnostics are concise and separate usage from file errors', () => {
  fixture('{"bad":5}', (path, dir) => {
    const mistakes = [
      { args: ['evl', 'on'], words: ['unknown command', 'evl'] },
      { args: ['eval'], words: ['missing', 'flag'] },
      { args: ['eval', 'on', 'extra'], words: ['extra', 'argument'] },
      { args: ['eval', 'on', '--fiel'], words: ['unknown option', '--fiel'] },
      { args: ['eval', 'on', '--file'], words: ['--file', 'value'] },
      { args: ['eval', 'on', '--file='], words: ['--file', 'value'] },
      { args: ['eval', 'on', '--file', '--', '--help=x'], words: ['--file', 'value'] },
      { args: ['eval', 'on', '--help=x'], words: ['--help', 'value'] },
      { args: ['eval', 'on', '--help='], words: ['--help', 'value'] },
      { args: ['eval', 'on', '--help=x', '--help'], words: ['--help', 'value'] },
      { args: ['eval', 'on', '--help=x', '-h'], words: ['--help', 'value'] }
    ];
    for (const { args, words } of mistakes) {
      const result = cli(args, dir);
      assert.equal(result.status, 2, args.join(' '));
      assert.equal(result.stdout, '');
      assert.match(result.stderr, /^flipitty: /);
      assert.match(result.stderr, /Usage: flipitty eval/);
      assert.ok(!result.stderr.includes(dir));
      assert.doesNotMatch(result.stderr, /ERR_|Error:|TypeError|positional argument starting/);
      const [diagnostic] = result.stderr.split('\n');
      assert.ok(!diagnostic.includes('flags.json'), `${args.join(' ')} names no flags file`);
      for (const word of words) {
        assert.ok(diagnostic.includes(word), `${args.join(' ')}: ${word}`);
      }
    }
    const reasonFor = (file: string) => {
      const result = cli(['eval', 'bad', '--file', file], dir);
      assert.equal(result.status, 2);
      assert.equal(result.stdout, '');
      assert.equal(result.stderr.trim().split('\n').length, 1);
      assert.match(result.stderr, /^flipitty: /);
      assert.doesNotMatch(result.stderr, /Error:|ENOENT|ERR_/);
      assert.equal(result.stderr.split(file).length - 1, 1);
      const reason = result.stderr.split(file)[1].replace(/^\W+/, '').trim();
      assert.ok(reason, `${file} has a reason`);
      return reason;
    };
    const empty = join(dir, 'empty.json');
    writeFileSync(empty, '');
    const missingReason = reasonFor('missing.json');
    const directoryReason = reasonFor(dir);
    const invalidJsonReason = reasonFor(empty);
    const saysMissing = /not found|not exist|missing|no such/i;
    assert.match(missingReason, saysMissing, 'a missing file is reported as missing');
    assert.doesNotMatch(directoryReason, saysMissing, 'a directory is not reported as a missing file');
    assert.notEqual(directoryReason, invalidJsonReason, 'a directory is not reported as invalid JSON');
    assert.match(reasonFor(path), /\bbad\b\D*\b5\b\D*\bboolean\b/);
    writeFileSync(path, '{');
    const malformed = cli(['eval', 'on'], dir);
    assert.equal(malformed.status, 2);
    assert.equal(malformed.stderr.trim().split('\n').length, 1);
    assert.equal(malformed.stderr.split(path).length - 1, 1);
    assert.doesNotMatch(malformed.stderr, /SyntaxError|Error:/);
    writeFileSync(path, '{\n  "on": true,\n}');
    const misplaced = cli(['eval', 'on'], dir);
    assert.equal(misplaced.status, 2);
    assert.equal(misplaced.stderr.trim().split('\n').length, 1);
    assert.match(misplaced.stderr, /line 3 column 1\b/);
    writeFileSync(path, '{}');
    const absent = cli(['eval', 'missing'], dir);
    assert.match(absent.stderr, /^flipitty: /);
  });
});

test('CLI-6: help explains answers, statuses and default file', () => {
  fixture('{}', (_, dir) => {
    const result = cli(['--help'], dir);
    assert.equal(result.status, 0);
    assert.equal(result.stderr, '');
    for (const word of ['Usage:', 'flipitty eval', 'flipitty list', 'true', 'false', './flags.json', '--file']) {
      assert.ok(result.stdout.includes(word), word);
    }
    const lines = result.stdout.split('\n');
    const evalLine = lines.find(line => line.startsWith('eval '));
    const listLine = lines.find(line => line.startsWith('list '));
    assert.ok(evalLine && listLine, 'a line for each command');
    for (const [status, meaning] of [['0', 'on'], ['1', 'off'], ['2', 'error']]) {
      assert.match(evalLine, new RegExp(`\\b${status}\\b[^\\d\\n]*\\b${meaning}\\b`), `eval ${status} ${meaning}`);
    }
    for (const word of ['name', 'tab', 'true', 'false']) {
      assert.match(listLine, new RegExp(`\\b${word}\\b`), `list ${word}`);
    }
    assert.match(listLine, /\b0\b[^\d\n]*\blisted\b/, 'list 0 listed');
    assert.match(listLine, /\b2\b[^\d\n]*\berror\b/, 'list 2 error');
    assert.doesNotMatch(listLine, /\b1\b/, 'list does not use 1');
    assert.ok(result.stdout.trim().split('\n').length >= 3);

    const bare = cli([], dir);
    assert.equal(bare.status, 2);
    assert.equal(bare.stdout, '');
    assert.match(bare.stderr, /^flipitty: missing command\n/);
    assert.ok(bare.stderr.includes(result.stdout));
  });
});

test('CLI-7: flipitty list prints a name, a tab and the state of every flag', () => {
  fixture('{"search":false,"$schema":"x","new checkout":true,"10":true,"2":false}', (path, dir) => {
    const flags = loadFlags(path);
    const rows = flags.names().map(name => `${name}\t${flags.isEnabled(name)}\n`).join('');
    assert.equal(rows, '2\tfalse\n10\ttrue\nsearch\tfalse\nnew checkout\ttrue\n', 'library order differs from file and sorted order');
    const other = join(dir, 'other.json');
    writeFileSync(other, '{"other":true}');
    for (const [args, expected] of [
      [['list'], rows],
      [['list', '--file', other], 'other\ttrue\n'],
      [['--file', other, 'list'], 'other\ttrue\n']
    ] as const) {
      const result = cli([...args], dir);
      assert.equal(result.error, undefined);
      assert.equal(result.status, 0, args.join(' '));
      assert.equal(result.stdout, expected, args.join(' '));
      assert.equal(result.stderr, '', args.join(' '));
    }
    const calls = flags.names().map(name => JSON.stringify({ name, contextGiven: false }));
    assert.deepEqual(listEvaluations(dir), calls, 'each flag evaluated once, with no context');
    for (const body of ['{}', '{"$schema":"x"}']) {
      writeFileSync(path, body);
      const result = cli(['list'], dir);
      assert.equal(result.status, 0, body);
      assert.equal(result.stdout, '', body);
      assert.equal(result.stderr, '', body);
    }
  });
});

test('CLI-8: flipitty list fails whole, as eval does, on bad values, files and usage', () => {
  fixture('{"on":true,"bad":5,"off":false}', (path, dir) => {
    const listed = cli(['list'], dir);
    assert.equal(listed.status, 2);
    assert.equal(listed.stdout, '');
    assert.equal(listed.stderr, cli(['eval', 'bad'], dir).stderr);
    assert.equal(listed.stderr.trim().split('\n').length, 1);
    assert.ok(listed.stderr.split(path).join('').includes('"bad"'), 'names the flag');
    const empty = join(dir, 'empty.json');
    const array = join(dir, 'array.json');
    writeFileSync(empty, '');
    writeFileSync(array, '[]');
    for (const file of ['missing.json', dir, empty, array]) {
      const result = cli(['list', '--file', file], dir);
      assert.equal(result.status, 2, file);
      assert.equal(result.stdout, '', file);
      assert.match(result.stderr, /^flipitty: [^\n]*\n$/, file);
      assert.equal(result.stderr, cli(['eval', 'on', '--file', file], dir).stderr, file);
    }
    writeFileSync(path, '{"on":true}');
    const mistakes = [
      { args: ['list', 'extra'], words: ['extra argument', 'extra'] },
      { args: ['list', '--json'], words: ['unknown option', '--json'] },
      { args: ['list', '--file'], words: ['--file', 'value'] },
      { args: ['list', '--file='], words: ['--file', 'value'] },
      { args: ['list', '--help', 'extra', '--json'], words: ['unknown option', '--json'] },
      { args: ['ls'], words: ['unknown command', 'ls'] },
      { args: ['List'], words: ['unknown command', 'List'] },
      { args: ['lists'], words: ['unknown command', 'lists'] }
    ];
    for (const { args, words } of mistakes) {
      const result = cli(args, dir);
      assert.equal(result.status, 2, args.join(' '));
      assert.equal(result.stdout, '', args.join(' '));
      const [diagnostic, ...rest] = result.stderr.split('\n');
      assert.match(diagnostic, /^flipitty: /, args.join(' '));
      assert.match(rest.join('\n'), /flipitty list/, `${args.join(' ')} is followed by the help`);
      for (const word of words) {
        assert.ok(diagnostic.includes(word), `${args.join(' ')}: ${word}`);
      }
    }
    const help = cli(['--help'], dir).stdout;
    for (const args of [['list', 'extra', '--help'], ['ls', '--help'], ['ls', '-h', 'extra']]) {
      const result = cli(args, dir);
      assert.equal(result.status, 0, args.join(' '));
      assert.equal(result.stdout, help, args.join(' '));
      assert.equal(result.stderr, '', args.join(' '));
    }
  });
});

test('CLI-9: with several values not booleans, flipitty list names the first in the library order', () => {
  fixture('{}', (path, dir) => {
    for (const [body, first] of [
      ['{"ok":true,"s":"on","n":null,"k":7,"z":false}', 's'],
      ['{"9":"x","ok":true,"s":"on"}', '9'],
      ['{"s":"on","9":"x"}', '9']
    ]) {
      writeFileSync(path, body);
      const result = cli(['list'], dir);
      assert.equal(result.status, 2, body);
      assert.equal(result.stdout, '', body);
      assert.equal(result.stderr, cli(['eval', first], dir).stderr, `${body} names ${first} only`);
    }
  });
});
