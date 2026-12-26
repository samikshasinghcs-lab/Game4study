import { Fragment, type ReactNode } from 'react';
import {
  parseMathBlocks,
  type InlineNode,
  type MathAtom,
  type MathBlock,
} from '../lib/mathFormat.ts';

function renderAtoms(atoms: MathAtom[], keyPrefix: string): ReactNode[] {
  return atoms.map((atom, idx) => {
    const key = `${keyPrefix}-${idx}`;
    switch (atom.type) {
      case 'text':
        return <Fragment key={key}>{atom.value}</Fragment>;
      case 'frac':
        return (
          <span
            key={key}
            className="mx-0.5 inline-flex flex-col items-center justify-center align-middle leading-none"
          >
            <span className="border-b border-current px-1 pb-[1px] text-[0.82em] font-semibold">
              {renderAtoms(atom.num, `${key}-n`)}
            </span>
            <span className="px-1 pt-[1px] text-[0.82em] font-semibold">
              {renderAtoms(atom.den, `${key}-d`)}
            </span>
          </span>
        );
      case 'sup':
        return (
          <sup key={key} className="ml-[0.5px] text-[0.72em] font-semibold leading-none">
            {renderAtoms(atom.value, `${key}-sup`)}
          </sup>
        );
      case 'sub':
        return (
          <sub key={key} className="ml-[0.5px] text-[0.72em] leading-none">
            {renderAtoms(atom.value, `${key}-sub`)}
          </sub>
        );
      case 'sqrt':
        return (
          <span key={key} className="inline-flex items-baseline whitespace-nowrap">
            <span className="mr-[1px] font-semibold leading-none">√</span>
            <span className="border-t border-current px-1 pt-[1px] leading-tight">
              {renderAtoms(atom.value, `${key}-rad`)}
            </span>
          </span>
        );
    }
  });
}

function renderInline(nodes: InlineNode[], keyPrefix: string): ReactNode[] {
  return nodes.map((node, idx) => {
    const key = `${keyPrefix}-${idx}`;
    switch (node.type) {
      case 'text':
        return <Fragment key={key}>{node.value}</Fragment>;
      case 'strong':
        return (
          <strong key={key} className="font-bold text-[#1F1C3D]">
            {renderInline(node.children, `${key}-b`)}
          </strong>
        );
      case 'em':
        return (
          <em key={key} className="italic">
            {renderInline(node.children, `${key}-i`)}
          </em>
        );
      case 'math':
        return (
          <span
            key={key}
            className="mx-0.5 inline-flex flex-wrap items-center rounded-md bg-[#F6F2FF] px-1.5 py-0.5 font-medium text-[#2A205C] break-words"
          >
            {renderAtoms(node.atoms, `${key}-m`)}
          </span>
        );
    }
  });
}

function renderBlock(block: MathBlock, idx: number): ReactNode {
  const key = `blk-${idx}`;
  switch (block.type) {
    case 'heading':
      return (
        <h4 key={key} className="font-display text-sm font-bold text-[#26234C]">
          {renderInline(block.children, key)}
        </h4>
      );
    case 'paragraph':
      return (
        <p key={key} className="leading-relaxed text-[#26234C] break-words">
          {renderInline(block.children, key)}
        </p>
      );
    case 'display-math':
      return (
        <div
          key={key}
          className="my-1.5 overflow-x-auto rounded-xl border border-[#E6DDFB] bg-[#FAF7FF] px-3.5 py-2 text-center font-medium text-[#2A205C]"
        >
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            {renderAtoms(block.atoms, key)}
          </span>
        </div>
      );
    case 'list':
      if (block.ordered) {
        return (
          <ol key={key} className="space-y-2 pl-0.5">
            {block.items.map((item, itemIdx) => (
              <li key={`${key}-${itemIdx}`} className="flex items-start gap-2.5 leading-relaxed text-[#26234C]">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EFE9FF] text-[11px] font-bold text-[#5235B0]">
                  {item.marker.replace('.', '')}
                </span>
                <span className="min-w-0 flex-1 break-words">
                  {renderInline(item.children, `${key}-${itemIdx}`)}
                </span>
              </li>
            ))}
          </ol>
        );
      }
      return (
        <ul key={key} className="space-y-1.5 pl-1">
          {block.items.map((item, itemIdx) => (
            <li key={`${key}-${itemIdx}`} className="flex items-start gap-2 leading-relaxed text-[#26234C]">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#6344C6]" />
              <span className="min-w-0 flex-1 break-words">
                {renderInline(item.children, `${key}-${itemIdx}`)}
              </span>
            </li>
          ))}
        </ul>
      );
  }
}

export function MathText({
  text,
  className = '',
  inline = false,
}: {
  text: string;
  className?: string;
  inline?: boolean;
}) {
  const blocks = parseMathBlocks(text);
  if (inline) {
    return (
      <span className={`break-words ${className}`}>
        {blocks.map((block, idx) => {
          const key = `inl-${idx}`;
          if (block.type === 'display-math') {
            return (
              <span key={key} className="inline-flex flex-wrap items-center gap-0.5 font-medium">
                {renderAtoms(block.atoms, key)}
              </span>
            );
          }
          if (block.type === 'paragraph' || block.type === 'heading') {
            return (
              <Fragment key={key}>
                {idx > 0 ? ' ' : ''}
                {renderInline(block.children, key)}
              </Fragment>
            );
          }
          return (
            <Fragment key={key}>
              {block.items.map((item, i) => (
                <Fragment key={`${key}-${i}`}>
                  {i > 0 ? ' ' : ''}
                  {renderInline(item.children, `${key}-${i}`)}
                </Fragment>
              ))}
            </Fragment>
          );
        })}
      </span>
    );
  }
  return <div className={`space-y-2.5 text-sm break-words ${className}`}>{blocks.map(renderBlock)}</div>;
}
