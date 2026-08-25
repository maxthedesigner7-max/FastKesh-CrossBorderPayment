import { theme } from 'antd';

export const antTheme = {
  algorithm: theme.defaultAlgorithm,
  token: {
    colorPrimary:         '#00b853',
    colorPrimaryHover:    '#009944',
    borderRadius:         12,
    borderRadiusLG:       16,
    fontFamily:           "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    fontSize:             13.5,
    colorBgContainer:     '#ffffff',
    colorBorder:          '#e2e8f0',
    colorBorderSecondary: '#f1f5f9',
    colorTextBase:        '#0f172a',
    colorTextSecondary:   '#64748b',
  },
  components: {
    Table: {
      borderColor:     '#f1f5f9',
      headerBg:        '#f8fafc',
      rowHoverBg:      '#f8fafc',
      headerColor:     '#64748b',
      headerFontWeight: 700,
    },
    Card:   { borderRadiusLG: 12, boxShadowTertiary: '0 4px 6px -1px rgb(0 0 0 / 0.1)' },
    Modal:  { borderRadiusLG: 14 },
    Button: { borderRadius: 8, fontWeight: 600 },
    Tag:    { borderRadiusSM: 4, fontWeight: 700 },
    Input:  { borderRadius: 8 },
    Select: { borderRadius: 8 },
  },
};
