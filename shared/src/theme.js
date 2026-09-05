import { theme } from 'antd';

/**
 * makeAntTheme(mode) — Ant Design ConfigProvider theme for the FastKesh portals.
 * `mode` is 'light' | 'dark' (the *resolved* mode, not 'system').
 * Values are kept in sync with shared/src/styles/tokens.css.
 */
const GREEN = '#00b853';
const GREEN_DARK = '#22c55e';

const light = {
  colorPrimary: GREEN,
  colorBgLayout: '#f6f8fa',
  colorBgContainer: '#ffffff',
  colorBgElevated: '#ffffff',
  colorBorder: '#e5e7eb',
  colorBorderSecondary: '#eef0f2',
  colorText: '#1a1f26',
  colorTextSecondary: '#55606d',
  colorTextTertiary: '#8a94a1',
};

const dark = {
  colorPrimary: GREEN_DARK,
  colorBgLayout: '#0b0f14',
  colorBgContainer: '#12171e',
  colorBgElevated: '#161c24',
  colorBorder: '#262d38',
  colorBorderSecondary: '#1e242e',
  colorText: '#e6edf3',
  colorTextSecondary: '#9aa7b4',
  colorTextTertiary: '#6b7885',
};

export function makeAntTheme(mode = 'light') {
  const isDark = mode === 'dark';
  const p = isDark ? dark : light;
  return {
    algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      ...p,
      borderRadius: 8,
      borderRadiusLG: 12,
      borderRadiusSM: 6,
      fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      fontSize: 13.5,
      controlHeight: 34,
      wireframe: false,
    },
    components: {
      Table: {
        borderColor: p.colorBorderSecondary,
        headerBg: isDark ? '#171d26' : '#f7f8fa',
        rowHoverBg: isDark ? '#171d26' : '#f7f8fa',
        headerColor: p.colorTextTertiary,
        headerSplitColor: 'transparent',
      },
      Card: { borderRadiusLG: 12 },
      Modal: { borderRadiusLG: 14 },
      Button: { borderRadius: 8, fontWeight: 600, primaryShadow: 'none' },
      Tag: { borderRadiusSM: 4, fontWeight: 700 },
      Input: { borderRadius: 8, activeShadow: `0 0 0 3px ${isDark ? 'rgba(34,197,94,0.22)' : 'rgba(0,184,83,0.16)'}` },
      Select: { borderRadius: 8 },
      Segmented: { borderRadius: 8 },
    },
  };
}

/** Legacy default export kept for any straggler imports — always light. */
export const antTheme = makeAntTheme('light');
