import React from 'react';
import { Typography, Row, Col, Card, Tabs, List, Tag, Divider, Alert, Space } from 'antd';
import { 
  Book, 
  Terminal, 
  ShieldCheck, 
  ArrowLeftRight, 
  Users, 
  Store, 
  Cpu, 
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
        <Title level={1} style={{ fontWeight: 800, margin: 0, letterSpacing: '-0.03em' }}>Documentation Hub</Title>
        <Paragraph style={{ fontSize: 16, color: 'var(--fk-text-muted)', marginTop: 8 }}>
          The complete guide to administering the FastKesh Cross-Border Settlement Engine.
        </Paragraph>
      </div>

      <Row gutter={[32, 32]}>
        
        {/* ── Sidebar Navigation (Conceptual) ── */}
        <Col xs={24} lg={6}>
          <Card className="fk-card" style={{ position: 'sticky', top: 20 }}>
            <div style={{ fontWeight: 800, fontSize: 12, color: 'var(--fk-text-muted)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 16 }}>Table of Contents</div>
            <List
              size="small"
              dataSource={[
                { title: 'System Overview', id: 'overview' },
                { title: 'Merchant Operations', id: 'merchants' },
                { title: 'Agent Management', id: 'agents' },
                { title: 'Transaction Lifecycle', id: 'transactions' },
                { title: 'Ledger & Financials', id: 'financials' },
                { title: 'Security & Compliance', id: 'security' },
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

        {/* ── Main Content ── */}
        <Col xs={24} lg={18}>
          <Space direction="vertical" size={60} style={{ width: '100%' }}>
            
            {/* Section: Overview */}
            <section id="overview">
              <Title level={2} style={{ fontWeight: 800, marginBottom: 20 }}>
                <Globe size={24} style={{ marginRight: 12, verticalAlign: 'middle' }} />
                Platform Overview
              </Title>
              <Paragraph style={{ fontSize: 15, lineHeight: 1.8 }}>
                FastKesh is a next-generation cross-border payment platform designed to bridge the gap between global merchants and local payout markets. 
                Our core innovation is the <Text strong>Atomic Swap Engine</Text>, which ensures that international transfers are instantly converted 
                into local currency through a distributed network of liquidity providers (Agents).
              </Paragraph>
              <Alert 
                message="Core Value Proposition"
                description="Instant settlement, zero counterparty risk through ledger-locked transactions, and enterprise-grade auditing for all financial movements."
                type="info"
                showIcon
                icon={<Zap size={16} />}
              />
            </section>

            <Divider />

            {/* Section: Merchants */}
            <section id="merchants">
              <Title level={2} style={{ fontWeight: 800, marginBottom: 20 }}>
                <Store size={24} style={{ marginRight: 12, verticalAlign: 'middle' }} />
                Merchant Operations
              </Title>
              <Paragraph>
                Merchants are the primary drivers of volume on the platform. They integrate our checkout experience to collect payments globally.
              </Paragraph>
              <Row gutter={16}>
                <Col span={12}>
                  <Card size="small" title="Onboarding" style={{ height: '100%' }}>
                    <List size="small" dataSource={[
                      'Application Review: Verify business identity.',
                      'Currency Configuration: Set allowed payout corridors.',
                      'Volume Caps: Manage risk with daily limits.'
                    ]} renderItem={item => <List.Item style={{ fontSize: 13 }}>• {item}</List.Item>} />
                  </Card>
                </Col>
                <Col span={12}>
                  <Card size="small" title="Integration" style={{ height: '100%' }}>
                    <List size="small" dataSource={[
                      'API Key Generation: Secure merchant-to-platform auth.',
                      'Webhook Configuration: Real-time status updates.',
                      'Checkout UI: Customizable payment pages.'
                    ]} renderItem={item => <List.Item style={{ fontSize: 13 }}>• {item}</List.Item>} />
                  </Card>
                </Col>
              </Row>
            </section>

            <Divider />

            {/* Section: Agents */}
            <section id="agents">
              <Title level={2} style={{ fontWeight: 800, marginBottom: 20 }}>
                <Users size={24} style={{ marginRight: 12, verticalAlign: 'middle' }} />
                Agent Management
              </Title>
              <Paragraph>
                Agents act as the local fulfillment nodes. They maintain a USD float in our system to "purchase" local currency from customers.
              </Paragraph>
              <div style={{ background: 'var(--fk-surface-2)', padding: 24, borderRadius: 12 }}>
                <Row gutter={24}>
                  <Col span={8} textAlign="center">
                    <Title level={4} style={{ margin: 0 }}>Float Pool</Title>
                    <Text type="secondary">Pre-funded USD balance used to settle merchant payouts.</Text>
                  </Col>
                  <Col span={8} textAlign="center">
                    <Title level={4} style={{ margin: 0 }}>Success Score</Title>
                    <Text type="secondary">Reputation metric based on speed and reliability (+0.01/-0.05).</Text>
                  </Col>
                  <Col span={8} textAlign="center">
                    <Title level={4} style={{ margin: 0 }}>Commissions</Title>
                    <Text type="secondary">Agents earn 25% of the transaction spread on every swap.</Text>
                  </Col>
                </Row>
              </div>
            </section>

            <Divider />

            {/* Section: Transactions */}
            <section id="transactions">
              <Title level={2} style={{ fontWeight: 800, marginBottom: 20 }}>
                <ArrowLeftRight size={24} style={{ marginRight: 12, verticalAlign: 'middle' }} />
                Transaction Lifecycle
              </Title>
              <Paragraph>
                The state machine manages the "Atomic Swap" process to prevent fund loss.
              </Paragraph>
              <div style={{ position: 'relative', paddingLeft: 40, borderLeft: '2px solid #e2e8f0' }}>
                <div style={{ marginBottom: 30 }}>
                  <Tag color="blue" style={{ marginBottom: 8 }}>INIT</Tag>
                  <Title level={5} style={{ margin: 0 }}>Transaction Created</Title>
                  <Text type="secondary">Merchant initializes. FX rate is locked. Payment page generated.</Text>
                </div>
                <div style={{ marginBottom: 30 }}>
                  <Tag color="cyan" style={{ marginBottom: 8 }}>ASSIGNED</Tag>
                  <Title level={5} style={{ margin: 0 }}>Agent Matched</Title>
                  <Text type="secondary">Algorithm selects best available agent based on float and score.</Text>
                </div>
                <div style={{ marginBottom: 30 }}>
                  <Tag color="orange" style={{ marginBottom: 8 }}>VERIFIED</Tag>
                  <Title level={5} style={{ margin: 0 }}>Payment Confirmed</Title>
                  <Text type="secondary">Agent verifies receipt of local cash (e.g., bKash, Bank).</Text>
                </div>
                <div>
                  <Tag color="green" style={{ marginBottom: 8 }}>COMPLETED</Tag>
                  <Title level={5} style={{ margin: 0 }}>Atomic Swap Executed</Title>
                  <Text type="secondary">Ledger records 5 entries. Merchant is paid. Agent earns commission.</Text>
                </div>
              </div>
            </section>

            <Divider />

            {/* Section: Ledger */}
            <section id="financials">
              <Title level={2} style={{ fontWeight: 800, marginBottom: 20 }}>
                <Terminal size={24} style={{ marginRight: 12, verticalAlign: 'middle' }} />
                Ledger & Financials
              </Title>
              <Paragraph>
                The Platform follows an immutable Ledger system. No "balance" columns are updated directly.
              </Paragraph>
              <Card size="small" styles={{ body: { background: '#0f172a', color: 'var(--fk-text-muted)', fontFamily: 'monospace', fontSize: 12 } }}>
                <div>-- Entry 1: CREDIT Agent BDT (Customer Cash)</div>
                <div>-- Entry 2: DEBIT Agent USD Float (Principal)</div>
                <div>-- Entry 3: CREDIT Merchant USD (Payout)</div>
                <div>-- Entry 4: CREDIT Agent USD (Commission)</div>
                <div>-- Entry 5: CREDIT Platform USD (Revenue)</div>
              </Card>
              <Paragraph style={{ marginTop: 16 }}>
                This 5-step heartbeat is wrapped in a single <Text code>@Transactional</Text> block. One failure = Full rollback.
              </Paragraph>
            </section>

            <Divider />

            {/* Section: Security */}
            <section id="security">
              <Title level={2} style={{ fontWeight: 800, marginBottom: 20 }}>
                <Lock size={24} style={{ marginRight: 12, verticalAlign: 'middle' }} />
                Security & Compliance
              </Title>
              <Row gutter={20}>
                <Col span={12}>
                  <div style={{ display: 'flex', gap: 16 }}>
                    <ShieldCheck color="var(--fk-success)" size={20} />
                    <div>
                      <div style={{ fontWeight: 700 }}>MFA Enforcement</div>
                      <Text type="secondary" style={{ fontSize: 13 }}>Multi-factor authentication is required for all administrative accounts and sensitive financial operations.</Text>
                    </div>
                  </div>
                </Col>
                <Col span={12}>
                  <div style={{ display: 'flex', gap: 16 }}>
                    <History color="#6366f1" size={20} />
                    <div>
                      <div style={{ fontWeight: 700 }}>Audit Trail</div>
                      <Text type="secondary" style={{ fontSize: 13 }}>Every click, API call, and configuration change is logged in the immutable audit journal.</Text>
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
          Need further assistance? Contact the FastKesh Engineering Team at support@fastkesh.com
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
