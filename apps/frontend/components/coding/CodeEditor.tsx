"use client";

/** The JavaScript editor of the coding pages. */

import { memo } from "react";
import CodeMirror, { EditorView, Prec } from "@uiw/react-codemirror";
import { javascript } from "@codemirror/lang-javascript";

const theme = EditorView.theme(
  {
    "&": { backgroundColor: "transparent", height: "100%", fontSize: "13px" },
    ".cm-gutters": { backgroundColor: "transparent", borderRight: "0", color: "var(--subtle-foreground)", paddingLeft: "8px" },
    ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "var(--chart-grid)" },
    ".cm-scroller": { fontFamily: "var(--font-jbmono), ui-monospace, monospace", lineHeight: "1.65" },
    ".cm-content": { padding: "14px 0" },
    "&.cm-focused": { outline: "none" },
  },
  { dark: true },
);
// highest precedence so these colours win over the built-in dark theme
const extensions = [javascript(), Prec.highest(theme), EditorView.contentAttributes.of({ "aria-label": "Code editor" })];
const setup = { foldGutter: false };
const readOnlySetup = { foldGutter: false, highlightActiveLine: false, highlightActiveLineGutter: false };

export const CodeEditor = memo(function CodeEditor({ value, onChange, readOnly = false }: { value: string; onChange: (code: string) => void; readOnly?: boolean }) {
  return <CodeMirror value={value} onChange={onChange} readOnly={readOnly} theme="dark" extensions={extensions} basicSetup={readOnly ? readOnlySetup : setup} height="100%" className="h-full" />;
});
