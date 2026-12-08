import { Check, Copy, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Card, Select, Textarea } from '../../design/primitives';
import { copyText } from '../../services/clipboard';
import { ToolLayout } from '../../shell/ToolLayout';
import './json-format.css';

const SAMPLE =
  '{"id":1024,"name":"toolbox","tags":["desktop","tauri"],"enabled":true,"stats":{"runs":42,"rating":4.8},"owner":null}';

/** 超过这个长度就关闭着色：几万个 span 会让输入卡顿，纯文本照样能用 */
const HIGHLIGHT_LIMIT = 120_000;

type Indent = '2' | '4' | 'tab';

const INDENT_VALUE: Record<Indent, string | number> = { '2': 2, '4': 4, tab: '\t' };

interface ParseError {
  message: string;
  line: number;
  column: number;
}

/**
 * 把 JSON.parse 的英文报文转成「第几行第几列」。
 * V8 的格式是 `Unexpected token } in JSON at position 42 (line 3 column 5)`，
 * position 是字符下标，行列要自己算——不同引擎的报文略有差异，算不出来就只显示原文。
 */
function toParseError(input: string, error: unknown): ParseError {
  const raw = error instanceof Error ? error.message : String(error);
  const position = Number(raw.match(/position (\d+)/)?.[1] ?? -1);
  const message = raw.replace(/\s*in JSON at position \d+.*$/s, '').trim();

  if (position < 0) return { message: raw, line: 0, column: 0 };

  const before = input.slice(0, position);
  return {
    message,
    line: before.split('\n').length,
    column: position - before.lastIndexOf('\n'),
  };
}

type TokenKind = 'key' | 'string' | 'number' | 'literal' | 'plain';

/** 轻量词法着色。不追求 JSON 全语法校验，只保证引号内的内容不会被误切 */
function tokenizeJson(text: string): Array<{ text: string; kind: TokenKind }> {
  const pattern = /"(?:[^"\\]|\\.)*"|true|false|null|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;
  const tokens: Array<{ text: string; kind: TokenKind }> = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ text: text.slice(lastIndex, match.index), kind: 'plain' });
    }

    const value = match[0];
    let kind: TokenKind;

    if (value.startsWith('"')) {
      // 后面紧跟冒号的字符串是键，否则是值
      kind = /^\s*:/.test(text.slice(match.index + value.length)) ? 'key' : 'string';
    } else if (value === 'true' || value === 'false' || value === 'null') {
      kind = 'literal';
    } else {
      kind = 'number';
    }

    tokens.push({ text: value, kind });
    lastIndex = match.index + value.length;
  }

  if (lastIndex < text.length) tokens.push({ text: text.slice(lastIndex), kind: 'plain' });
  return tokens;
}

export default function JsonFormatView() {
  const [input, setInput] = useState('');
  const [indent, setIndent] = useState<Indent>('2');
  const [copyState, setCopyState] = useState<'idle' | 'ok' | 'fail'>('idle');
  const copyTimer = useRef<number | null>(null);

  // 输入即格式化：手动点按钮的工具有一半时间浪费在「改一个字符再点一次」上
  const result = useMemo(() => {
    if (!input.trim()) return { output: '', error: null as ParseError | null };
    try {
      const parsed: unknown = JSON.parse(input);
      return { output: JSON.stringify(parsed, null, INDENT_VALUE[indent]), error: null as ParseError | null };
    } catch (error) {
      return { output: '', error: toParseError(input, error) };
    }
  }, [input, indent]);

  const tokens = useMemo(
    () => (result.output.length > HIGHLIGHT_LIMIT ? null : tokenizeJson(result.output)),
    [result.output],
  );

  useEffect(
    () => () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    },
    [],
  );

  const handleCopy = async () => {
    // 失败必须说出口：静默失败会让用户以为复制成功了，粘贴出来才发现是旧内容
    const ok = await copyText(result.output);
    setCopyState(ok ? 'ok' : 'fail');
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopyState('idle'), 1500);
  };

  return (
    <ToolLayout
      title="JSON 格式化"
      description="粘贴即校验，结果按词法着色。内容不离开本机。"
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => setInput(SAMPLE)}>
            <Sparkles size={14} aria-hidden />
            示例
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setInput('')} disabled={!input}>
            <Trash2 size={14} aria-hidden />
            清空
          </Button>
        </>
      }
    >
      <div className="json">
        <Card className="json__pane">
          <div className="json__head">
            <span className="json__label">输入</span>
            <span className="json__meta">{input.length.toLocaleString()} 字符</span>
          </div>

          <Textarea
            mono
            className="json__input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={'{"paste": "json here"}'}
            spellCheck={false}
            aria-label="JSON 输入"
          />

          {result.error ? (
            <p className="json__error">
              第 {result.error.line} 行 第 {result.error.column} 列：{result.error.message}
            </p>
          ) : (
            <p className={input.trim() ? 'json__ok' : 'json__hint'}>{input.trim() ? '解析通过' : '等待输入'}</p>
          )}
        </Card>

        <Card className="json__pane">
          <div className="json__head">
            <span className="json__label">输出</span>
            <div className="json__tools">
              <Select
                value={indent}
                onChange={(event) => setIndent(event.target.value as Indent)}
                aria-label="缩进"
                className="json__indent"
              >
                <option value="2">2 空格</option>
                <option value="4">4 空格</option>
                <option value="tab">Tab</option>
              </Select>
              <Button variant="secondary" size="sm" onClick={handleCopy} disabled={!result.output}>
                {copyState === 'ok' ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
                {copyState === 'ok' ? '已复制' : copyState === 'fail' ? '复制失败' : '复制'}
              </Button>
            </div>
          </div>

          <pre className="json__output">
            {result.output === '' ? (
              <span className="json__placeholder">格式化结果会显示在这里</span>
            ) : tokens ? (
              tokens.map((token, index) => (
                <span key={index} className={`tok-${token.kind}`}>
                  {token.text}
                </span>
              ))
            ) : (
              result.output
            )}
          </pre>

          <span className="json__meta">{result.output ? `${result.output.length.toLocaleString()} 字符` : ''}</span>
        </Card>
      </div>
    </ToolLayout>
  );
}
