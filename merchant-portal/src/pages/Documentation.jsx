import React from 'react';
import { Typography, Row, Col, Card, Tabs, List, Tag, Divider, Alert, Space } from 'antd';
import { 
  Book, 
  Terminal, 
  ShieldCheck, 
  ArrowLeftRight, 
  Store, 
  Cpu, 
  Globe, 
  Lock, 
  History, 
  Zap,
  Code,
  CreditCard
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
          background: 'rgba(99, 102, 241, 0.1)', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          margin: '0 auto 16px' 
        }}>
          <Book size={32} color="#6366f1" />
        </div>
        <Title level={1} style={{ fontWeight: 800, margin: 0, letterSpacing: '-0.03em' }}>Merchant Documentation</Title>
        <Paragraph style={{ fontSize: 16, color: 'var(--fk-text-muted)', marginTop: 8 }}>
          Everything you need to integrate and scale your cross-border payments.
        </Paragraph>
      </div>

      <Row gutter={[32, 32]}>
        
        <Col xs={24} lg={6}>
          <Card className="fk-card" style={{ position: 'sticky', top: 20 }}>
            <div style={{ fontWeight: 800, fontSize: 12, color: 'var(--fk-text-muted)', letterSpacing: '1px', marginBottom: 16 }}>Documentation Sections</div>
            <List
              size="small"
              dataSource={[
                { title: 'Getting Started', id: 'started' },
                { title: 'API Integration', id: 'api' },
                { title: 'Payment Lifecycle', id: 'lifecycle' },
                { title: 'Webhooks', id: 'webhooks' },
                { title: 'Settlements', id: 'settlements' },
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

        <Col xs={24} lg={18}>
          <Space direction="vertical" size={60} style={{ width: '100%' }}>
            
            {/* Section: Getting Started */}
            <section id="started">
              <Title level={2} style={{ fontWeight: 800, marginBottom: 20 }}>
                <Zap size={24} style={{ marginRight: 12, verticalAlign: 'middle', color: '#6366f1' }} />
                Getting Started
              </Title>
              <Paragraph style={{ fontSize: 15, lineHeight: 1.8 }}>
                FastKesh allows you to send money to emerging markets instantly. To begin, you need to verify your business profile and generate your Production API Keys.
              </Paragraph>
              <Row gutter={16}>
                <Col span={12}>
                  <Card size="small" title="1. Identity Verification">
                    <Text type="secondary" style={{ fontSize: 13 }}>Complete your KYC profile in Settings to unlock higher transaction limits and regional corridors.</Text>
                  </Card>
                </Col>
                <Col span={12}>
                  <Card size="small" title="2. Corridors">
                    <Text type="secondary" style={{ fontSize: 13 }}>Choose which countries you want to send money to. We currently support BDT, NGN, and GHS payout markets.</Text>
                  </Card>
                </Col>
              </Row>
            </section>

            <Divider />

            {/* Section: API */}
            <section id="api">
              <Title level={2} style={{ fontWeight: 800, marginBottom: 20 }}>
                <Code size={24} style={{ marginRight: 12, verticalAlign: 'middle', color: 'var(--fk-success)' }} />
                API Integration
              </Title>
              <Paragraph>
                Our RESTful API uses Bearer Token authentication. All requests should be made to our secure endpoint.
              </Paragraph>
              <Card size="small" styles={{ body: { background: 'var(--fk-surface-2)', color: 'var(--fk-text-primary)', fontFamily: 'var(--fk-font-mono)', fontSize: 13, border: '1px solid var(--fk-border)', borderRadius: 8 } }}>
                <div># Create a new payment request</div>
                <div style={{ color: 'var(--fk-warning)' }}>POST /api/v1/payments</div>
                <div style={{ marginTop: 8 }}>{`{`}</div>
                <div style={{ paddingLeft: 16 }}>{`"amount": 150.00,`}</div>
                <div style={{ paddingLeft: 16 }}>{`"currency": "USD",`}</div>
                <div style={{ paddingLeft: 16 }}>{`"targetCurrency": "BDT",`}</div>
                <div style={{ paddingLeft: 16 }}>{`"recipient": { "name": "John Doe", "phone": "+88017..." }`}</div>
                <div>{`}`}</div>
              </Card>
            </section>

            <Divider />

            {/* Section: Lifecycle */}
            <section id="lifecycle">
              <Title level={2} style={{ fontWeight: 800, marginBottom: 20 }}>
                <ArrowLeftRight size={24} style={{ marginRight: 12, verticalAlign: 'middle', color: 'var(--fk-warning)' }} />
                Payment Lifecycle
              </Title>
              <Paragraph>
                Transactions follow a deterministic state flow to ensure security and speed.
              </Paragraph>
              <div style={{ position: 'relative', paddingLeft: 40, borderLeft: '2px solid #e2e8f0' }}>
                <div style={{ marginBottom: 24 }}>
                  <Tag color="blue">INITIALIZED</Tag>
                  <div style={{ fontWeight: 700, marginTop: 4 }}>Quote Locked</div>
                  <Text type="secondary" style={{ fontSize: 13 }}>The FX rate is guaranteed for 15 minutes while the agent is being matched.</Text>
                </div>
                <div style={{ marginBottom: 24 }}>
                  <Tag color="orange">PENDING_VERIFICATION</Tag>
                  <div style={{ fontWeight: 700, marginTop: 4 }}>Agent Processing</div>
                  <Text type="secondary" style={{ fontSize: 13 }}>An agent has been assigned and is verifying the local payout receipt.</Text>
                </div>
                <div>
                  <Tag color="green">SUCCESS</Tag>
                  <div style={{ fontWeight: 700, marginTop: 4 }}>Settled</div>
                  <Text type="secondary" style={{ fontSize: 13 }}>Funds have been delivered. Settlement record created in the ledger.</Text>
                </div>
              </div>
            </section>

            <Divider />

            {/* Section: Webhooks */}
            <section id="webhooks">
              <Title level={2} style={{ fontWeight: 800, marginBottom: 20 }}>
                <History size={24} style={{ marginRight: 12, verticalAlign: 'middle', color: '#6366f1' }} />
                Webhook Notifications
              </Title>
              <Paragraph>
                Configure webhooks in your dashboard to receive real-time updates when a payment status changes.
              </Paragraph>
              <Alert 
                message="Security"
                description="All webhooks are signed with an X-FastKesh-Signature header. Ensure you verify this signature to prevent spoofing."
                type="warning"
                showIcon
              />
            </section>

          </Space>
        </Col>
      </Row>

      <footer style={{ marginTop: 80, padding: '40px 0', borderTop: '1px solid var(--fk-border)', textAlign: 'center' }}>
        <Paragraph type="secondary">
          Need API support? Join our Slack community or email dev@fastkesh.com
        </Paragraph>
      </footer>

      <style dangerouslySetInnerHTML={{ __html: `
        .doc-nav-item:hover {
          background: var(--fk-surface-2);
          color: #6366f1;
        }
      `}} />
    </div>
  );
}
