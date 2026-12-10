import { describe, expect, test } from 'bun:test';
import { parseArgs } from './args';

describe('CLI Argument Parsing', () => {
  test('should identify a known command and pass the rest as args', () => {
    const parsed = parseArgs(['parse', 'html']);
    expect(parsed.command).toBe('parse');
    expect(parsed.args).toEqual(['html']);
  });

  test('should return help for unknown command', () => {
    const args = ['unknown'];
    const parsed = parseArgs(args);
    expect(parsed.command).toBe('help');
  });

  test('should return help if no command provided', () => {
    const args: string[] = [];
    const parsed = parseArgs(args);
    expect(parsed.command).toBe('help');
  });
});
