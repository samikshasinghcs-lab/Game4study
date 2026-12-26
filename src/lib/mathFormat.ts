export type TutorDepth = 'simple' | 'foundational' | 'sat_problem' | 'comprehensive';

export type MathAtom =
  | { type: 'text'; value: string }
  | { type: 'frac'; num: MathAtom[]; den: MathAtom[] }
  | { type: 'sup'; value: MathAtom[] }
  | { type: 'sub'; value: MathAtom[] }
  | { type: 'sqrt'; value: MathAtom[] };

export type InlineNode =
  | { type: 'text'; value: string }
  | { type: 'strong'; children: InlineNode[] }
  | { type: 'em'; children: InlineNode[] }
  | { type: 'math'; atoms: MathAtom[]; display?: boolean };

export type MathBlock =
  | { type: 'heading'; children: InlineNode[] }
  | { type: 'paragraph'; children: InlineNode[] }
  | { type: 'display-math'; atoms: MathAtom[] }
  | { type: 'list'; ordered: boolean; items: Array<{ marker: string; children: InlineNode[] }> };

const LATEX_SYMBOLS: Array<[RegExp, string]> = [
  [/\\left\s*/g, ''],
  [/\\right\s*/g, ''],
  [/\\quad\b|\\qquad\b/g, '  '],
  [/\\,|\\;|\\:|\\!/g, ' '],
  [/\\times\b/g, '×'],
  [/\\div\b/g, '÷'],
  [/\\cdot\b/g, '·'],
  [/\\pm\b/g, '±'],
  [/\\mp\b/g, '∓'],
  [/\\leq?\b/g, '≤'],
  [/\\geq?\b/g, '≥'],
  [/\\neq?\b/g, '≠'],
  [/\\approx\b/g, '≈'],
  [/\\equiv\b/g, '≡'],
  [/\\infty\b/g, '∞'],
  [/\\pi\b/g, 'π'],
  [/\\theta\b/g, 'θ'],
  [/\\alpha\b/g, 'α'],
  [/\\beta\b/g, 'β'],
  [/\\gamma\b/g, 'γ'],
  [/\\delta\b/g, 'δ'],
  [/\\Delta\b/g, 'Δ'],
  [/\\sum\b/g, '∑'],
  [/\\prod\b/g, '∏'],
  [/\\degree\b|\\circ\b/g, '°'],
  [/\\rightarrow\b|\\to\b|\\implies\b|\\Rightarrow\b/g, '→'],
  [/\\leftrightarrow\b|\\iff\b|\\Leftrightarrow\b/g, '↔'],
  [/\\leftarrow\b/g, '←'],
  [/\\ldots\b|\\cdots\b/g, '…'],
  [/\\in\b/g, '∈'],
  [/\\notin\b/g, '∉'],
  [/\\subset\b/g, '⊂'],
  [/\\angle\b/g, '∠'],
  [/\\perp\b/g, '⊥'],
  [/\\parallel\b/g, '∥'],
  [/\\triangle\b/g, '△'],
  [/\\therefore\b/g, '∴'],
  [/\\because\b/g, '∵'],
  [/\\frac\s+(\d)\s+(\d)/g, '\\frac{$1}{$2}'],
  [/\\tfrac\b|\\dfrac\b/g, '\\frac'],
  [/\\text\{([^{}]*)\}/g, '$1'],
  [/\\mathrm\{([^{}]*)\}/g, '$1'],
  [/\\mathbf\{([^{}]*)\}/g, '$1'],
  [/\\mathit\{([^{}]*)\}/g, '$1'],
  [/\\operatorname\{([^{}]*)\}/g, '$1'],
  [/\\overline\{([^{}]*)\}/g, '$1'],
  [/\\boxed\{([^{}]*)\}/g, '$1'],
];

/**
 * Classifies how deep and long a tutor reply should be so ordinary
 * questions stay crisp and fast while explicit lesson requests get full depth.
 */
export function classifyTutorDepth(
  message: string,
  mode: 'teacher' | 'hint' | 'detective' | 'challenge',
  hasProblemContext = false,
): TutorDepth {
  if (mode === 'hint') return 'simple';
  if (mode === 'challenge') return 'sat_problem';

  const normalized = message.trim().toLowerCase();

  const comprehensivePattern =
    /\b(from scratch|full lesson|complete lesson|comprehensive|deep dive|in full detail|teach me everything|everything about|step-by-step course|master class|full guide|thoroughly explain)\b/;
  if (comprehensivePattern.test(normalized)) {
    return 'comprehensive';
  }

  // Follow-up or conceptual "why" about a single algebraic step
  const singleStepWhyPattern =
    /^(why do we|why did we|explain why we|why subtract|why add|why divide|why multiply|what does .* mean\??$)/;
  if (singleStepWhyPattern.test(normalized) && normalized.length < 100) {
    return 'foundational';
  }

  // Explicit problem-solving requests (solve, simplify, factor, find x, SAT problem)
  const problemPattern =
    /\b(solve|factor|simplify|evaluate|find the value|find x|find y|system of equations|quadratic|parabola|inequality|intercept|slope|tangent|polynomial|exponent equation|logarithm|word problem|practice problem|sat question)\b/;
  if (mode === 'detective' || hasProblemContext || problemPattern.test(normalized)) {
    // Keep simple conceptual detective questions brief unless there's an attached problem
    if (mode === 'detective' && !hasProblemContext && normalized.length < 60 && !/[=<>]/.test(normalized)) {
      return 'foundational';
    }
    return 'sat_problem';
  }

  // Foundational conceptual "why is X not Y" or fraction/ratio/operation explanations
  const foundationalPattern =
    /\b(why is .* not|why can't|why cannot|how do (you|i) (add|subtract|multiply|divide|solve|convert|find)|explain how|walk me through|common denominator|order of operations|negative numbers?|fractions?)\b/;
  if (
    foundationalPattern.test(normalized) &&
    !/^what is \d+\/\d+\??$/.test(normalized) &&
    !/^what is a (fraction|numerator|denominator|mean|median|mode|ratio|percent)\??$/.test(normalized)
  ) {
    return 'foundational';
  }

  return 'simple';
}

export function thinkingLevelForDepth(depth: TutorDepth): 'minimal' | 'low' {
  if (depth === 'sat_problem' || depth === 'comprehensive') return 'low';
  return 'minimal';
}

function isLikelyCurrencyAt(text: string, dollarIndex: number): boolean {
  const after = text.slice(dollarIndex + 1);
  // Matches $5, $12.50, $1,200 when NOT followed by algebraic operators or letters
  const match = after.match(/^(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)/);
  if (!match) return false;
  const endPos = dollarIndex + 1 + match[0].length;
  const nextChar = text[endPos] ?? '';
  // If immediately followed by math symbols or variables, treat as math delimiter
  if (/[a-zA-Z=+\-*/^_\\(]/.test(nextChar)) return false;
  // If there's whitespace then an operator like "+ 2 =", it's math like "$2 + 2 = 4$"
  const rest = text.slice(endPos);
  if (/^\s*[=+\-*/^<>≤≥≠×÷]/.test(rest)) return false;
  return true;
}

/**
 * Strips stray or unbalanced LaTeX delimiters while keeping legitimate currency ($5, $12.50).
 */
export function stripStrayDelimiters(raw: string): string {
  let text = raw
    .replace(/\r\n/g, '\n')
    .replace(/\\\[/g, '')
    .replace(/\\\]/g, '')
    .replace(/\\\(/g, '')
    .replace(/\\\)/g, '')
    .replace(/\$\$/g, '');

  let out = '';
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '$') {
      if (isLikelyCurrencyAt(text, i)) {
        out += ch;
      }
      // Otherwise drop the stray '$' delimiter
      continue;
    }
    out += ch;
  }

  return out;
}

function replaceLatexCommands(expr: string): string {
  let out = expr;
  for (const [pattern, replacement] of LATEX_SYMBOLS) {
    out = out.replace(pattern, replacement);
  }
  // Remove stray backslash before single punctuation like \% or \{ \}
  out = out.replace(/\\([%{}#$&_-])/g, '$1');
  // Replace unbraced spaces cleanly
  out = out.replace(/[ \t]{2,}/g, ' ');
  return out;
}

function readBracedGroup(input: string, start: number): { content: string; end: number } | null {
  if (input[start] !== '{') return null;
  let depth = 0;
  for (let i = start; i < input.length; i += 1) {
    if (input[i] === '{') depth += 1;
    else if (input[i] === '}') {
      depth -= 1;
      if (depth === 0) {
        return { content: input.slice(start + 1, i), end: i + 1 };
      }
    }
  }
  // Unbalanced brace: fall back safely to remainder
  return { content: input.slice(start + 1), end: input.length };
}

function skipSpaces(input: string, idx: number): number {
  let i = idx;
  while (i < input.length && (input[i] === ' ' || input[i] === '\t')) i += 1;
  return i;
}

function parsePlainWithSimpleFractions(text: string): MathAtom[] {
  if (!text) return [];
  const atoms: MathAtom[] = [];
  // Convert simple numeric fractions (e.g. 1/2, 5/6, 12/5) and parenthesized simple fractions (e.g. (x+6)/2)
  const fracRegex = /\(([^()]{1,18})\)\s*\/\s*(\d{1,3}|[a-zA-Z])(?![a-zA-Z0-9_/]|\.\d)|(?<![a-zA-Z0-9_/])(?<!\d\.)(\d{1,3}|[a-zA-Z])\s*\/\s*(\d{1,3}|[a-zA-Z])(?![a-zA-Z0-9_/]|\.\d)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = fracRegex.exec(text)) !== null) {
    // Avoid converting prose slashes like a/b when preceded/followed by letters of a word (handled by lookbehind/lookahead)
    if (match.index > lastIndex) {
      atoms.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }
    if (match[1] !== undefined && match[2] !== undefined) {
      atoms.push({
        type: 'frac',
        num: [{ type: 'text', value: match[1].trim() }],
        den: [{ type: 'text', value: match[2].trim() }],
      });
    } else {
      const rawNum = match[3] ?? '';
      const rawDen = match[4] ?? '';
      atoms.push({
        type: 'frac',
        num: [{ type: 'text', value: rawNum }],
        den: [{ type: 'text', value: rawDen }],
      });
    }
    lastIndex = fracRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    atoms.push({ type: 'text', value: text.slice(lastIndex) });
  }

  return atoms;
}

/**
 * Parses a math expression (without outer $ delimiters) into safe structured atoms.
 * Never throws on malformed expressions; falls back gracefully to readable plain text.
 */
export function parseMathExpression(raw: string): MathAtom[] {
  const cleaned = replaceLatexCommands(stripStrayDelimiters(raw)).trim();
  if (!cleaned) return [];

  const atoms: MathAtom[] = [];
  let buffer = '';
  let i = 0;

  const flushBuffer = () => {
    if (buffer) {
      atoms.push(...parsePlainWithSimpleFractions(buffer));
      buffer = '';
    }
  };

  while (i < cleaned.length) {
    if (cleaned.startsWith('\\frac', i) && !/[a-zA-Z]/.test(cleaned[i + 5] ?? '')) {
      const numStart = skipSpaces(cleaned, i + 5);
      const numGroup = readBracedGroup(cleaned, numStart);
      if (numGroup) {
        const denStart = skipSpaces(cleaned, numGroup.end);
        const denGroup = readBracedGroup(cleaned, denStart);
        if (denGroup) {
          flushBuffer();
          atoms.push({
            type: 'frac',
            num: parseMathExpression(numGroup.content),
            den: parseMathExpression(denGroup.content),
          });
          i = denGroup.end;
          continue;
        }
      }
      // Malformed \frac -> drop backslash command cleanly
      i += 5;
      continue;
    }

    if (cleaned.startsWith('\\sqrt', i) && !/[a-zA-Z]/.test(cleaned[i + 5] ?? '')) {
      let next = skipSpaces(cleaned, i + 5);
      // Optional root index like \sqrt[3]{8}
      let rootPrefix = '';
      if (cleaned[next] === '[') {
        const closeBracket = cleaned.indexOf(']', next);
        if (closeBracket !== -1) {
          rootPrefix = cleaned.slice(next + 1, closeBracket);
          next = skipSpaces(cleaned, closeBracket + 1);
        }
      }
      const radGroup = readBracedGroup(cleaned, next);
      if (radGroup) {
        flushBuffer();
        if (rootPrefix) {
          atoms.push({ type: 'sup', value: [{ type: 'text', value: rootPrefix }] });
        }
        atoms.push({
          type: 'sqrt',
          value: parseMathExpression(radGroup.content),
        });
        i = radGroup.end;
        continue;
      }
      flushBuffer();
      buffer += '√';
      i += 5;
      continue;
    }

    if (cleaned[i] === '^') {
      const next = skipSpaces(cleaned, i + 1);
      if (cleaned[next] === '{') {
        const group = readBracedGroup(cleaned, next);
        if (group) {
          flushBuffer();
          atoms.push({ type: 'sup', value: parseMathExpression(group.content) });
          i = group.end;
          continue;
        }
      }
      const tokenMatch = cleaned.slice(next).match(/^(-?\d+|[a-zA-Z])/);
      if (tokenMatch) {
        flushBuffer();
        atoms.push({ type: 'sup', value: [{ type: 'text', value: tokenMatch[1] }] });
        i = next + tokenMatch[1].length;
        continue;
      }
      i += 1;
      continue;
    }

    if (cleaned[i] === '_') {
      const next = skipSpaces(cleaned, i + 1);
      if (cleaned[next] === '{') {
        const group = readBracedGroup(cleaned, next);
        if (group) {
          flushBuffer();
          atoms.push({ type: 'sub', value: parseMathExpression(group.content) });
          i = group.end;
          continue;
        }
      }
      const tokenMatch = cleaned.slice(next).match(/^(\d+|[a-zA-Z])/);
      if (tokenMatch) {
        flushBuffer();
        atoms.push({ type: 'sub', value: [{ type: 'text', value: tokenMatch[1] }] });
        i = next + tokenMatch[1].length;
        continue;
      }
      i += 1;
      continue;
    }

    // Drop any leftover lone braces or unknown LaTeX backslashes gracefully
    if (cleaned[i] === '{' || cleaned[i] === '}') {
      i += 1;
      continue;
    }

    if (cleaned[i] === '\\') {
      const cmdMatch = cleaned.slice(i + 1).match(/^[a-zA-Z]+/);
      if (cmdMatch) {
        i += 1 + cmdMatch[0].length;
        continue;
      }
      i += 1;
      continue;
    }

    buffer += cleaned[i];
    i += 1;
  }

  flushBuffer();
  return atoms;
}

function hasMathSignals(text: string): boolean {
  return (
    /\\(?:frac|sqrt|times|div|cdot|pm|leq?|geq?|neq?|pi|approx|infty|to|rightarrow|text|mathrm)/.test(text) ||
    /\^|_|\b\d+\s*\/\s*\d+\b|\([a-zA-Z0-9+\-\s]+\)\s*\/\s*[a-zA-Z0-9]+/.test(text) ||
    /[=<>≤≥≠×÷±√π]/.test(text)
  );
}

function parsePlainSegmentWithMathAndEmphasis(segment: string): InlineNode[] {
  const nodes: InlineNode[] = [];
  // Bold **...**, italic *...*, inline code `...`
  const emRegex = /\*\*([^*]+)\*\*|\*([^*\n]+)\*|`([^`]+)`/g;
  let last = 0;
  let m: RegExpExecArray | null;

  const pushPlainText = (raw: string) => {
    if (!raw) return;
    const stripped = replaceLatexCommands(stripStrayDelimiters(raw));
    // Convert inline numeric fractions like 1/2, 2/5, 5/6 and parenthesized math like (x+6)/2 even outside $...$
    const inlineMathRegex =
      /\\frac\{[^{}]+\}\{[^{}]+\}|\\sqrt\{[^{}]+\}|\((?:[a-zA-Z0-9+\-·×\s]{1,18})\)\s*\/\s*(?:\d{1,3}|[a-zA-Z])(?![a-zA-Z0-9_/]|\.\d)|(?<![a-zA-Z0-9_/])(?<!\d\.)\d{1,3}\s*\/\s*\d{1,3}(?![a-zA-Z0-9_/]|\.\d)|\b[a-zA-Z]\^(?:\{[^{}]+\}|-?\d+|[a-zA-Z])|\b[a-zA-Z]_(?:\{[^{}]+\}|\d+|[a-zA-Z])/g;

    let pos = 0;
    let mm: RegExpExecArray | null;
    while ((mm = inlineMathRegex.exec(stripped)) !== null) {
      if (mm.index > pos) {
        nodes.push({ type: 'text', value: stripped.slice(pos, mm.index) });
      }
      nodes.push({ type: 'math', atoms: parseMathExpression(mm[0]) });
      pos = inlineMathRegex.lastIndex;
    }
    if (pos < stripped.length) {
      nodes.push({ type: 'text', value: stripped.slice(pos) });
    }
  };

  while ((m = emRegex.exec(segment)) !== null) {
    if (m.index > last) {
      pushPlainText(segment.slice(last, m.index));
    }
    if (m[1] !== undefined) {
      nodes.push({ type: 'strong', children: parseInline(m[1]) });
    } else if (m[2] !== undefined) {
      nodes.push({ type: 'em', children: parseInline(m[2]) });
    } else if (m[3] !== undefined) {
      const codeContent = m[3];
      if (hasMathSignals(codeContent)) {
        nodes.push({ type: 'math', atoms: parseMathExpression(codeContent) });
      } else {
        nodes.push({ type: 'text', value: codeContent });
      }
    }
    last = emRegex.lastIndex;
  }

  if (last < segment.length) {
    pushPlainText(segment.slice(last));
  }

  return nodes;
}

/**
 * Parses an inline line containing mixed prose, emphasis, LaTeX math, or unbalanced delimiters.
 */
export function parseInline(line: string): InlineNode[] {
  const nodes: InlineNode[] = [];
  // Normalize \( ... \) and \[ ... \] and $$ ... $$ inline to safe tokens first
  const normalized = line
    .replace(/\\\[([\s\S]*?)\\\]/g, (_m, inner: string) => `@@MATH_START@@${inner}@@MATH_END@@`)
    .replace(/\\\(([\s\S]*?)\\\)/g, (_m, inner: string) => `@@MATH_START@@${inner}@@MATH_END@@`)
    .replace(/\$\$([\s\S]*?)\$\$/g, (_m, inner: string) => `@@MATH_START@@${inner}@@MATH_END@@`);

  // Handle single $...$ math pairs carefully without breaking currency ($5 and $10)
  let processed = '';
  let i = 0;
  while (i < normalized.length) {
    if (normalized[i] === '$' && !isLikelyCurrencyAt(normalized, i)) {
      const closeIdx = normalized.indexOf('$', i + 1);
      if (closeIdx !== -1 && closeIdx - i <= 140) {
        const inner = normalized.slice(i + 1, closeIdx);
        // Only treat as math span if it looks like math and doesn't span across a sentence
        if (inner.trim() && !/\.\s+[A-Z]/.test(inner)) {
          processed += `@@MATH_START@@${inner}@@MATH_END@@`;
          i = closeIdx + 1;
          continue;
        }
      }
      // Unbalanced single '$' like "$(x + 6) / 2 = 5" -> drop delimiter and parse remainder cleanly
      i += 1;
      continue;
    }
    processed += normalized[i];
    i += 1;
  }

  const tokenRegex = /@@MATH_START@@([\s\S]*?)@@MATH_END@@/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(processed)) !== null) {
    if (match.index > last) {
      nodes.push(...parsePlainSegmentWithMathAndEmphasis(processed.slice(last, match.index)));
    }
    const inner = match[1].trim();
    if (inner) {
      nodes.push({ type: 'math', atoms: parseMathExpression(inner) });
    }
    last = tokenRegex.lastIndex;
  }

  if (last < processed.length) {
    nodes.push(...parsePlainSegmentWithMathAndEmphasis(processed.slice(last)));
  }

  return nodes;
}

/**
 * Parses a full tutor response into structured blocks (headings, paragraphs,
 * numbered/bulleted steps, and display math equations) with zero raw LaTeX delimiters.
 */
export function parseMathBlocks(rawText: string): MathBlock[] {
  const input = rawText.replace(/\r\n/g, '\n').trim();
  if (!input) return [];

  // Put multi-line display math blocks ($$...$$ or \[...\]) onto clean standalone segments
  const splitDisplay = input
    .replace(/\$\$\s*([\s\S]*?)\s*\$\$/g, '\n\n@@DISPLAY@@$1@@END_DISPLAY@@\n\n')
    .replace(/\\\[\s*([\s\S]*?)\s*\\\]/g, '\n\n@@DISPLAY@@$1@@END_DISPLAY@@\n\n');

  const blocks: MathBlock[] = [];
  const rawLines = splitDisplay.split('\n');

  let paragraphLines: string[] = [];
  let listState: { ordered: boolean; items: Array<{ marker: string; children: InlineNode[] }> } | null = null;

  const flushParagraph = () => {
    if (paragraphLines.length > 0) {
      const joined = paragraphLines.join(' ').trim();
      if (joined) {
        blocks.push({ type: 'paragraph', children: parseInline(joined) });
      }
      paragraphLines = [];
    }
  };

  const flushList = () => {
    if (listState && listState.items.length > 0) {
      blocks.push({ type: 'list', ordered: listState.ordered, items: listState.items });
    }
    listState = null;
  };

  for (const rawLine of rawLines) {
    const line = rawLine.trim();

    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }

    const displayMatch = line.match(/^@@DISPLAY@@([\s\S]*?)@@END_DISPLAY@@$/);
    if (displayMatch) {
      flushParagraph();
      flushList();
      const expr = displayMatch[1].trim();
      if (expr) {
        blocks.push({ type: 'display-math', atoms: parseMathExpression(expr) });
      }
      continue;
    }

    const headingMatch = line.match(/^#{1,3}\s+(.+)$/);
    if (headingMatch) {
      flushParagraph();
      flushList();
      blocks.push({ type: 'heading', children: parseInline(headingMatch[1].trim()) });
      continue;
    }

    const orderedMatch = line.match(/^(\d+)[.)]\s+(.+)$/);
    if (orderedMatch) {
      flushParagraph();
      if (!listState || !listState.ordered) {
        flushList();
        listState = { ordered: true, items: [] };
      }
      listState.items.push({ marker: `${orderedMatch[1]}.`, children: parseInline(orderedMatch[2].trim()) });
      continue;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      flushParagraph();
      if (!listState || listState.ordered) {
        flushList();
        listState = { ordered: false, items: [] };
      }
      listState.items.push({ marker: '•', children: parseInline(bulletMatch[1].trim()) });
      continue;
    }

    // Standalone short math line (e.g. "x + 6 = 10" or "x = 4") inside a solution
    if (
      paragraphLines.length === 0 &&
      !listState &&
      line.length <= 42 &&
      hasMathSignals(line) &&
      !/[a-zA-Z]{4,}/.test(stripStrayDelimiters(line).replace(/\\(?:frac|sqrt|times|div|cdot|leq?|geq?|neq?|pi)/g, ''))
    ) {
      blocks.push({ type: 'display-math', atoms: parseMathExpression(line) });
      continue;
    }

    if (listState) {
      // Continuation line of the last list item
      const lastItem = listState.items[listState.items.length - 1];
      lastItem.children.push({ type: 'text', value: ' ' }, ...parseInline(line));
      continue;
    }

    paragraphLines.push(line);
  }

  flushParagraph();
  flushList();

  return blocks;
}

/**
 * Helper to flatten rendered AST back to visible text (for tests verifying zero raw delimiters).
 */
export function flattenAtomsText(atoms: MathAtom[]): string {
  return atoms
    .map((atom) => {
      switch (atom.type) {
        case 'text':
          return atom.value;
        case 'frac':
          return `(${flattenAtomsText(atom.num)}/${flattenAtomsText(atom.den)})`;
        case 'sup':
          return flattenAtomsText(atom.value);
        case 'sub':
          return flattenAtomsText(atom.value);
        case 'sqrt':
          return `√(${flattenAtomsText(atom.value)})`;
      }
    })
    .join('');
}

export function flattenBlocksText(blocks: MathBlock[]): string {
  const flatInline = (nodes: InlineNode[]): string =>
    nodes
      .map((n) => {
        if (n.type === 'text') return n.value;
        if (n.type === 'math') return flattenAtomsText(n.atoms);
        return flatInline(n.children);
      })
      .join('');

  return blocks
    .map((b) => {
      if (b.type === 'display-math') return flattenAtomsText(b.atoms);
      if (b.type === 'heading' || b.type === 'paragraph') return flatInline(b.children);
      return b.items.map((item) => `${item.marker} ${flatInline(item.children)}`).join('\n');
    })
    .join('\n');
}
