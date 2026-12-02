import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vite-plus/test'

// SPEC §2 / ADR-0001: core stays pure so it can be extracted and unit-tested.
const CORE_DIR = import.meta.dirname
const FORBIDDEN = [
  /^next(\/|$)/,
  /^@prisma\/client(\/|$)/,
  /^@\/infra(\/|$)/,
  /(^|\/)infra(\/|$)/,
]

const IMPORT_SPECIFIER =
  /(?:\bfrom\s+|\bimport\s*\(\s*|\bimport\s+|\brequire\s*\(\s*)['"]([^'"]+)['"]/g

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return sourceFiles(path)
    return /\.(ts|tsx|mts|cts|js|jsx)$/.test(entry.name) &&
      !/\.test\.tsx?$/.test(entry.name)
      ? [path]
      : []
  })
}

function forbiddenImports(file: string): string[] {
  const source = readFileSync(file, 'utf8')
  return [...source.matchAll(IMPORT_SPECIFIER)]
    .map((match) => match[1])
    .filter((specifier) => FORBIDDEN.some((rule) => rule.test(specifier)))
    .map((specifier) => `${relative(CORE_DIR, file)} → ${specifier}`)
}

describe('core boundaries', () => {
  it('does not import next, @prisma/client or infra', () => {
    expect(sourceFiles(CORE_DIR).flatMap(forbiddenImports)).toEqual([])
  })
})
