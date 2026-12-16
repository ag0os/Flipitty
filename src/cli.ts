#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { resolve } from 'node:path';
import { loadFlags } from './flags.ts';

const help = `Usage: flipitty eval <flag> [--file PATH]
       flipitty list [--file PATH]
eval prints true or false. Exit status: 0 on, 1 off, 2 error.
list prints each flag's name, a tab, then true or false. Exit status: 0 listed, 2 error.
Reads ./flags.json unless --file is given.`;
const missingFileValue = 'option "--file" needs a value';

function usageError(message: string): number {
  console.error(`flipitty: ${message}\n${help}`);
  return 2;
}

function commandError(command?: string): string | undefined {
  if (command === undefined) {
    return 'missing command';
  }
  if (command !== 'eval' && command !== 'list') {
    return `unknown command ${JSON.stringify(command)}`;
  }
  return undefined;
}

function extraError(extra?: string): string | undefined {
  return extra === undefined ? undefined : `extra argument ${JSON.stringify(extra)}`;
}

function flagError(flag?: string, extra?: string): string | undefined {
  return flag ? extraError(extra) : 'missing flag name';
}

function operandError([command, ...operands]: string[]): string | undefined {
  return command === 'list' ? extraError(operands[0]) : flagError(operands[0], operands[1]);
}

function argumentError(positionals: string[], file: string): string | undefined {
  return commandError(positionals[0]) ?? operandError(positionals) ?? (file ? undefined : missingFileValue);
}

function evaluateFlag(flag: string, file: string): number {
  const flags = loadFlags(file);
  if (!flags.has(flag)) {
    console.error(`flipitty: Warning: flag ${JSON.stringify(flag)} is absent from ${JSON.stringify(file)}`);
  }
  const enabled = flags.isEnabled(flag);
  console.log(enabled);
  return enabled ? 0 : 1;
}

// Every row is built before any is written, so a bad value leaves stdout empty.
function listFlags(file: string): number {
  const flags = loadFlags(file);
  const rows = flags.names().map(name => `${name}\t${flags.isEnabled(name)}\n`);
  process.stdout.write(rows.join(''));
  return 0;
}

// Node gives a value passed to --help and a value missing from --file one code; its message names the option.
function optionValueError(message: string): string {
  return message.includes('--help') ? 'option "--help" takes no value' : missingFileValue;
}

function reportError(failure: Error & { code?: string }): number {
  if (failure.code === 'ERR_PARSE_ARGS_UNKNOWN_OPTION') {
    const option = failure.message.match(/Unknown option '([^']+)'/)?.[1];
    return usageError(`unknown option ${JSON.stringify(option)}`);
  }
  if (failure.code === 'ERR_PARSE_ARGS_INVALID_OPTION_VALUE') {
    return usageError(optionValueError(failure.message));
  }
  console.error(`flipitty: ${failure.message}`);
  return 2;
}

// Fallow scores main's CRAP from an estimated coverage of none, as the tests run the command as a subprocess;
// measured coverage of those subprocesses shows every branch of main runs.
// fallow-ignore-next-line complexity
function main(): number {
  try {
    const { values, positionals } = parseArgs({
      allowPositionals: true,
      options: {
        file: { type: 'string', default: 'flags.json' },
        help: { type: 'boolean', short: 'h' }
      }
    });
    if (values.help) {
      console.log(help);
      return 0;
    }
    const problem = argumentError(positionals, values.file!);
    if (problem) {
      return usageError(problem);
    }
    const file = resolve(values.file!);
    return positionals[0] === 'list' ? listFlags(file) : evaluateFlag(positionals[1]!, file);
  } catch (error) {
    return reportError(error as Error & { code?: string });
  }
}

process.exitCode = main();
