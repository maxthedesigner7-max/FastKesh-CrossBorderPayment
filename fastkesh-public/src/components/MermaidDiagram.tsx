import { useEffect, useRef, useState } from 'react';
import type { Mermaid } from 'mermaid';

let mermaidPromise: Promise<Mermaid> | null = null;

function loadMermaid(): Promise<Mermaid> {
  if (!mermaidPromise) {
    mermaidPromise = import('mermaid').then((mod) => {
      const mermaid = mod.default;
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: 'base',
        fontFamily: 'Inter, system-ui, sans-serif',
        themeVariables: {
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: '14px',
          background: '#f4f9f5',
          primaryColor: '#ecfdf3',
          primaryTextColor: '#0c2117',
          primaryBorderColor: '#86d19f',
          secondaryColor: '#f7fee7',
          tertiaryColor: '#ffffff',
          lineColor: '#5b7a66',
          textColor: '#1e3329',
          mainBkg: '#ecfdf3',
          nodeBorder: '#86d19f',
          clusterBkg: '#f7fbf8',
          edgeLabelBackground: '#f4f9f5',
          actorBkg: '#ecfdf3',
          actorBorder: '#86d19f',
          actorTextColor: '#0c2117',
          signalColor: '#3d4f45',
          signalTextColor: '#1e3329',
          labelBoxBkgColor: '#ecfdf3',
          noteBkgColor: '#fefce8',
          noteTextColor: '#1e3329',
          noteBorderColor: '#d9c86a',
        },
      });
      return mermaid;
    });
  }
  return mermaidPromise;
}

let counter = 0;

export default function MermaidDiagram({ chart }: { chart: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const id = `mermaid-${(counter += 1)}`;
    loadMermaid()
      .then((mermaid) => mermaid.render(id, chart))
      .then(({ svg }) => {
        if (!cancelled && ref.current) ref.current.innerHTML = svg;
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [chart]);

  if (failed) {
    return (
      <pre className="doc-pre">
        <code>{chart}</code>
      </pre>
    );
  }

  return <div className="doc-mermaid" ref={ref} role="img" aria-label="Diagram" />;
}
