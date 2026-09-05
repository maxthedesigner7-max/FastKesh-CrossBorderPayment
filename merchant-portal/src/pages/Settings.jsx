import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Row, Col, Typography, Tag } from 'antd';
import { 
  User, 
  Lock, 
  Key, 
  Coins, 
  ChevronRight,
  ShieldCheck,
  Bell,
  Globe
} from 'lucide-react';

const { Title, Text } = Typography;

const SETTINGS_CARDS = [
  {
    key: 'profile',
    path: '/settings/profile',
    icon: User,
    color: '#10b981',
    bg: '#f0fdf4',
    title: 'Account Profile',
    description: 'Update your name, phone number, avatar, and personal details.',
    badge: null,
  },
  {
    key: 'security',
    path: '/settings/security',
    icon: Lock,
    color: '#3b82f6',
    bg: '#eff6ff',
    title: 'Security & Authentication',
    description: 'Change password, manage two-factor authentication, and view active sessions.',
    badge: '2FA',
  },
  {
    key: 'api',
    path: '/settings/api',
    icon: Key,
    color: '#f59e0b',
    bg: '#fffbeb',
    title: 'API Configuration',
    description: 'Generate, view, and revoke platform API keys for server-to-server integrations.',
    badge: null,
  },
  {
    key: 'fx-rates',
    path: '/settings/fx-rates',
    icon: Coins,
    color: '#a855f7',
    bg: '#f3e8ff',
    title: 'FX Rate Management',
    description: 'Configure exchange rates for BDT and other active currency corridors.',
    badge: 'Live',
  },
];

const QUICK_LINKS = [
  { icon: ShieldCheck, label: 'Security Audit Log',  color: '#10b981' },
  { icon: Bell,        label: 'Notification Rules',  color: '#f59e0b' },
  { icon: Globe,       label: 'Regional Settings',   color: '#3b82f6' },
];

export default function Settings() {
  const navigate = useNavigate();

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto' }}>
      {/* Page Header */}
      <div style={{ marginBottom: 40 }}>
        <Title
          level={2}
          style={{ margin: 0, fontWeight: 700, color: 'var(--fk-text-primary)', letterSpacing: '-0.5px' }}
        >
          Settings
        </Title>
        <Text style={{ color: 'var(--fk-text-muted)', fontSize: 15 }}>
          Manage your account, security, integrations, and platform configuration.
        </Text>
      </div>

      {/* Main Settings Cards */}
      <Row gutter={[24, 24]}>
        {SETTINGS_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <Col key={card.key} xs={24} sm={12}>
              <div
                onClick={() => navigate(card.path)}
                style={{
                  background: 'var(--fk-surface)',
                  border: '1px solid var(--fk-border)',
                  borderRadius: 20,
                  padding: '28px 28px 24px',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  position: 'relative',
                  overflow: 'hidden',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.transform = 'translateY(-3px)';
                  e.currentTarget.style.boxShadow = '0 12px 32px rgba(0,0,0,0.08)';
                  e.currentTarget.style.borderColor = card.color;
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                  e.currentTarget.style.borderColor = '#e5e7eb';
                }}
              >
                {/* Decorative accent */}
                <div style={{
                  position: 'absolute',
                  top: 0, right: 0,
                  width: 120, height: 120,
                  borderRadius: '0 20px 0 120px',
                  background: card.bg,
                  opacity: 0.6,
                }} />

                <div style={{ position: 'relative' }}>
                  {/* Icon + Badge row */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
                    <div style={{
                      width: 52, height: 52,
                      borderRadius: 14,
                      background: card.bg,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      border: `1px solid ${card.color}22`,
                    }}>
                      <Icon size={26} color={card.color} />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {card.badge && (
                        <Tag
                          style={{
                            margin: 0,
                            borderRadius: 20,
                            fontSize: 11,
                            fontWeight: 600,
                            padding: '2px 10px',
                            background: card.bg,
                            color: card.color,
                            border: `1px solid ${card.color}44`,
                          }}
                        >
                          {card.badge}
                        </Tag>
                      )}
                      <ChevronRight size={20} color="#9ca3af" />
                    </div>
                  </div>

                  <Title level={4} style={{ margin: '0 0 8px', color: 'var(--fk-text-primary)', fontWeight: 600 }}>
                    {card.title}
                  </Title>
                  <Text style={{ color: 'var(--fk-text-muted)', fontSize: 14, lineHeight: 1.6 }}>
                    {card.description}
                  </Text>
                </div>
              </div>
            </Col>
          );
        })}
      </Row>

      {/* Divider */}
      <div style={{ height: 1, background: '#f3f4f6', margin: '40px 0 32px' }} />

      {/* Quick Links Section */}
      <div style={{ marginBottom: 8 }}>
        <Text style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>
          Coming Soon
        </Text>
      </div>
      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        {QUICK_LINKS.map((link) => {
          const Icon = link.icon;
          return (
            <Col key={link.label} xs={24} sm={8}>
              <div
                style={{
                  background: 'var(--fk-surface-2)',
                  border: '1px dashed #d1d5db',
                  borderRadius: 14,
                  padding: '18px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  opacity: 0.7,
                  cursor: 'not-allowed',
                }}
              >
                <div style={{
                  width: 36, height: 36,
                  borderRadius: 10,
                  background: '#fff',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  border: '1px solid var(--fk-border)',
                }}>
                  <Icon size={18} color={link.color} />
                </div>
                <Text style={{ color: 'var(--fk-text-muted)', fontWeight: 500 }}>{link.label}</Text>
              </div>
            </Col>
          );
        })}
      </Row>
    </div>
  );
}
