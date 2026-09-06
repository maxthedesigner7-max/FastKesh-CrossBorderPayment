import React from 'react';
import { Typography, Row, Col, Card, List, Tag, Divider, Alert, Space } from 'antd';
import {
  Book,
  ShieldCheck,
  ArrowLeftRight,
  Users,
  Store,
  Globe,
  Lock,
  History,
  Zap,
  Activity
} from 'lucide-react';

const { Title, Paragraph, Text } = Typography;

export default function Documentation() {
  return (
    <div className="fade-in" style={{ maxWidth: 1200, margin: '0 auto', padding: '0 20px' }}>

      {/* ── Header ── */}
      <div style={{ marginBottom: 40, textAlign: 'center' }}>
        <div style={{
          width: 60,
          height: 60,
          borderRadius: 16,
          background: 'var(--fk-primary-bg)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 16px'
        }}>
          <Book size={32} color="var(--fk-primary)" />
        </div>
        <Title level={1} style={{ fontWeight: 600, margin: 0, letterSpacing: '-0.02em' }}>Admin guide</Title>
        <Paragraph style={{ fontSize: 16, color: 'var(--fk-text-muted)', marginTop: 8 }}>
          How merchants, agents, transactions and the ledger fit together.
        </Paragraph>
      </div>

      <Row gutter={[32, 32]}>

        {/* ── Sidebar navigation ── */}
        <Col xs={24} lg={6}>
          <Card className="fk-card" style={{ position: 'sticky', top: 20 }}>
            <div style={{ fontWeight: 600, fontSize: 12, color: 'var(--fk-text-muted)', marginBottom: 16 }}>On this page</div>
            <List
              size="small"
              dataSource={[
                { title: 'Overview', id: 'overview' },
                { title: 'Merchants', id: 'merchants' },
                { title: 'Agents', id: 'agents' },
                { title: 'Transaction lifecycle', id: 'transactions' },
                { title: 'Ledger', id: 'financials' },
                { title: 'Security', id: 'security' },
              ]}
              renderItem={item => (
                <div
                  key={item.id}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 8,
                    cursor: 'pointer',
                    fontSize: 14,
                    fontWeight: 600,
                    color: 'var(--fk-text-secondary)',
                    transition: 'all 0.2s'
                  }}
                  className="doc-nav-item"
                  onClick={() => document.getElementById(item.id)?.scrollIntoView({ behavior: 'smooth' })}
                >
                  {item.title}
                </div>
              )}
            />
          </Card>
        </Col>

        {/* ── Main content ── */}
        <Col xs={24} lg={18}>
          <Space direction="vertical" size={60} style={{ width: '100%' }}>

            {/* Section: Overview */}
            <section id="overview">
              <Title level={2} style={{ fontWeight: 600, marginBottom: 20 }}>
                <Globe size={24} style={{ marginRight: 12, verticalAlign: 'middle' }} />
                Overview
              </Title>
              <Paragraph style={{ fontSize: 15, lineHeight: 1.8 }}>
                FastKesh is a cross-border payment platform that connects global merchants to local payout markets.
                The <Text strong>settlement engine</Text> converts an international transfer into local currency
                through a distributed network of liquidity providers (agents).
              </Paragraph>
              <Alert
                message="In short"
                description="Instant settlement, no counterparty risk through ledger-locked transactions, and a full audit trail for every financial movement."
                type="info"
                showIcon
                icon={<Zap size={16} />}
              />
            </section>

            <Divider />

            {/* Section: Merchants */}
            <section id="merchants">
              <Title level={2} style={{ fontWeight: 600, marginBottom: 20 }}>
                <Store size={24} style={{ marginRight: 12, verticalAlign: 'middle' }} />
                Merchants
              </Title>
              <Paragraph>
                Merchants drive volume on the platform. They integrate the checkout to collect payments globally.
              </Paragraph>
              <Row gutter={16}>
                <Col span={12}>
                  <Card size="small" title="Onboarding" style={{ height: '100%' }}>
                    <List size="small" dataSource={[
                      'Application review: verify business identity.',
                      'Currency configuration: set allowed payout corridors.',
                      'Volume caps: manage risk with daily limits.'
                    ]} renderItem={item => <List.Item style={{ fontSize: 13 }}>• {item}</List.Item>} />
                  </Card>
                </Col>
                <Col span={12}>
                  <Card size="small" title="Integration" style={{ height: '100%' }}>
                    <List size="small" dataSource={[
                      'API key generation: secure merchant-to-platform auth.',
                      'Webhook configuration: real-time status updates.',
                      'Checkout UI: customisable payment pages.'
                    ]} renderItem={item => <List.Item style={{ fontSize: 13 }}>• {item}</List.Item>} />
                  </Card>
                </Col>
              </Row>
            </section>

            <Divider />

            {/* Section: Agents */}
            <section id="agents">
              <Title level={2} style={{ fontWeight: 600, marginBottom: 20 }}>
                <Users size={24} style={{ marginRight: 12, verticalAlign: 'middle' }} />
                Agents
              </Title>
              <Paragraph>
                Agents are the local fulfilment nodes. They hold a USD float in the system and use it to buy local currency from customers.
              </Paragraph>
              <div style={{ background: 'var(--fk-surface-2)', padding: 24, borderRadius: 12 }}>
                <Row gutter={24}>
                  <Col span={8} style={{ textAlign: 'center' }}>
                    <Title level={4} style={{ margin: 0 }}>Float</Title>
                    <Text type="secondary">Pre-funded USD balance used to settle merchant payouts.</Text>
                  </Col>
                  <Col span={8} style={{ textAlign: 'center' }}>
                    <Title level={4} style={{ margin: 0 }}>Success score</Title>
                    <Text type="secondary">Reputation metric based on speed and reliability (+0.01 / -0.05).</Text>
                  </Col>
                  <Col span={8} style={{ textAlign: 'center' }}>
                    <Title level={4} style={{ margin: 0 }}>Commission</Title>
                    <Text type="secondary">Agents earn a share of the transaction spread on every swap.</Text>
                  </Col>
                </Row>
              </div>
            </section>

            <Divider />

            {/* Section: Transactions */}
            <section id="transactions">
              <Title level={2} style={{ fontWeight: 600, marginBottom: 20 }}>
                <ArrowLeftRight size={24} style={{ marginRight: 12, verticalAlign: 'middle' }} />
                Transaction lifecycle
              </Title>
              <Paragraph>
                A state machine drives the settlement process so funds can't be lost mid-flight.
              </Paragraph>
              <div style={{ position: 'relative', paddingLeft: 40, borderLeft: '2px solid var(--fk-border)' }}>
                <div style={{ marginBottom: 30 }}>
                  <Tag color="blue" style={{ marginBottom: 8 }}>INIT</Tag>
                  <Title level={5} style={{ margin: 0 }}>Transaction created</Title>
                  <Text type="secondary">Merchant initiates. FX rate is locked. Payment page generated.</Text>
                </div>
                <div style={{ marginBottom: 30 }}>
                  <Tag color="cyan" style={{ marginBottom: 8 }}>ASSIGNED</Tag>
                  <Title level={5} style={{ margin: 0 }}>Agent matched</Title>
                  <Text type="secondary">The matcher picks the best available agent by float and score.</Text>
                </div>
                <div style={{ marginBottom: 30 }}>
                  <Tag color="orange" style={{ marginBottom: 8 }}>VERIFIED</Tag>
                  <Title level={5} style={{ margin: 0 }}>Payment confirmed</Title>
                  <Text type="secondary">Agent confirms receipt of the local cash (bKash, bank, etc.).</Text>
                </div>
                <div>
                  <Tag color="green" style={{ marginBottom: 8 }}>COMPLETED</Tag>
                  <Title level={5} style={{ margin: 0 }}>Settlement executed</Title>
                  <Text type="secondary">The ledger records 5 entries. Merchant is paid, agent earns commission.</Text>
                </div>
              </div>
            </section>

            <Divider />

            {/* Section: Ledger */}
            <section id="financials">
              <Title level={2} style={{ fontWeight: 600, marginBottom: 20 }}>
                <Activity size={24} style={{ marginRight: 12, verticalAlign: 'middle' }} />
                Ledger
              </Title>
              <Paragraph>
                The platform uses an immutable ledger. No "balance" column is ever updated directly.
              </Paragraph>
              <Card size="small" styles={{ body: { background: 'var(--fk-surface-2)', color: 'var(--fk-text-primary)', fontFamily: 'var(--fk-font-mono)', fontSize: 12 } }}>
                <div>-- Entry 1: CREDIT Agent BDT (customer cash)</div>
                <div>-- Entry 2: DEBIT Agent USD float (principal)</div>
                <div>-- Entry 3: CREDIT Merchant USD (payout)</div>
                <div>-- Entry 4: CREDIT Agent USD (commission)</div>
                <div>-- Entry 5: CREDIT Platform USD (revenue)</div>
              </Card>
              <Paragraph style={{ marginTop: 16 }}>
                These 5 entries are wrapped in a single <Text code>@Transactional</Text> block. One failure rolls back all of them.
              </Paragraph>
            </section>

            <Divider />

            {/* Section: Security */}
            <section id="security">
              <Title level={2} style={{ fontWeight: 600, marginBottom: 20 }}>
                <Lock size={24} style={{ marginRight: 12, verticalAlign: 'middle' }} />
                Security
              </Title>
              <Row gutter={20}>
                <Col span={12}>
                  <div style={{ display: 'flex', gap: 16 }}>
                    <ShieldCheck color="var(--fk-success)" size={20} />
                    <div>
                      <div style={{ fontWeight: 600 }}>MFA enforcement</div>
                      <Text type="secondary" style={{ fontSize: 13 }}>Multi-factor authentication is required for every admin account and sensitive financial operation.</Text>
                    </div>
                  </div>
                </Col>
                <Col span={12}>
                  <div style={{ display: 'flex', gap: 16 }}>
                    <History color="var(--fk-info)" size={20} />
                    <div>
                      <div style={{ fontWeight: 600 }}>Audit trail</div>
                      <Text type="secondary" style={{ fontSize: 13 }}>Every API call and configuration change is written to the immutable audit journal.</Text>
                    </div>
                  </div>
                </Col>
              </Row>
            </section>

          </Space>
        </Col>
      </Row>

      <footer style={{ marginTop: 80, padding: '40px 0', borderTop: '1px solid var(--fk-border)', textAlign: 'center' }}>
        <Paragraph type="secondary">
          Need more help? Contact the FastKesh team at support@fastkesh.com
        </Paragraph>
        <Space split={<Divider type="vertical" />}>
          <a href="#">Privacy Policy</a>
          <a href="#">Terms of Service</a>
          <a href="#">System Status</a>
        </Space>
      </footer>

      <style dangerouslySetInnerHTML={{ __html: `
        .doc-nav-item:hover {
          background: var(--fk-surface-2);
          color: var(--fk-primary);
        }
      `}} />
    </div>
  );
}
