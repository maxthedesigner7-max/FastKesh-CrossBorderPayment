import { theme } from 'antd';

/**
 * makeAntTheme(mode) — Ant Design ConfigProvider theme for the FastKesh portals.
 * `mode` is 'light' | 'dark' (the *resolved* mode, not 'system').
 * Institutional / bank-grade: deep-blue accent, cool slate neutrals.
 * Values are kept in sync with shared/src/styles/tokens.css.
 */
const BLUE = '#2457d6';
const BLUE_DARK = '#5b8def';

const light = {
  colorPrimary: BLUE,
  colorInfo: BLUE,
  colorSuccess: '#16a34a',
  colorWarning: '#d97706',
  colorError: '#dc2626',
  colorBgLayout: '#f7f8fa',
  colorBgContainer: '#ffffff',
  colorBgElevated: '#ffffff',
  colorBorder: '#e2e8f0',
  colorBorderSecondary: '#edf1f5',
  colorText: '#0f172a',
  colorTextSecondary: '#475569',
  colorTextTertiary: '#94a3b8',
};

const dark = {
  colorPrimary: BLUE_DARK,
  colorInfo: BLUE_DARK,
  colorSuccess: '#3dd07e',
  colorWarning: '#e0982f',
  colorError: '#ef5b5b',
  colorBgLayout: '#0d111a',
  colorBgContainer: '#151a24',
  colorBgElevated: '#1b2230',
  colorBorder: '#293241',
  colorBorderSecondary: '#212936',
  colorText: '#e6edf5',
  colorTextSecondary: '#9fb0c3',
  colorTextTertiary: '#6b7a8d',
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
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      fontSize: 14,
      controlHeight: 36,
      wireframe: false,
    },
    components: {
      Table: {
        borderColor: p.colorBorderSecondary,
        headerBg: isDark ? '#1b2230' : '#f1f4f8',
        rowHoverBg: isDark ? '#1b2230' : '#f4f6f9',
        headerColor: p.colorTextSecondary,
        headerSplitColor: 'transparent',
        cellPaddingBlock: 12,
      },
      Card: { borderRadiusLG: 12 },
      Modal: { borderRadiusLG: 14 },
      Button: { borderRadius: 8, fontWeight: 500, primaryShadow: 'none' },
      Tag: { borderRadiusSM: 6, fontWeight: 600 },
      Input: { borderRadius: 8, activeShadow: `0 0 0 3px ${isDark ? 'rgba(91,141,239,0.24)' : 'rgba(36,87,214,0.16)'}` },
      Select: { borderRadius: 8 },
      Segmented: { borderRadius: 8 },
      Alert: { borderRadiusLG: 10 },
    },
  };
}

/** Legacy default export kept for any straggler imports — always light. */
export const antTheme = makeAntTheme('light');
