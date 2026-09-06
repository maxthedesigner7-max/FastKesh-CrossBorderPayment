import React from 'react';
import { Typography, Row, Col, Card, List, Tag, Divider, Alert, Space } from 'antd';
import { Book, ArrowLeftRight, History, Zap, Code } from 'lucide-react';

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
        <Title level={1} style={{ fontWeight: 600, margin: 0, letterSpacing: '-0.02em' }}>Documentation</Title>
        <Paragraph style={{ fontSize: 16, color: 'var(--fk-text-muted)', marginTop: 8 }}>
          How to integrate FastKesh payments.
        </Paragraph>
      </div>

      <Row gutter={[32, 32]}>

        <Col xs={24} lg={6}>
          <Card className="fk-card" style={{ position: 'sticky', top: 20 }}>
            <div style={{ fontWeight: 600, fontSize: 12, color: 'var(--fk-text-muted)', marginBottom: 16 }}>On this page</div>
            <List
              size="small"
              dataSource={[
                { title: 'Getting started', id: 'started' },
                { title: 'API', id: 'api' },
                { title: 'Payment lifecycle', id: 'lifecycle' },
                { title: 'Webhooks', id: 'webhooks' },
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

            {/* Section: Getting started */}
            <section id="started">
              <Title level={2} style={{ fontWeight: 600, marginBottom: 20 }}>
                <Zap size={24} style={{ marginRight: 12, verticalAlign: 'middle', color: 'var(--fk-info)' }} />
                Getting started
              </Title>
              <Paragraph style={{ fontSize: 15, lineHeight: 1.8 }}>
                FastKesh lets you pay customers in emerging markets instantly. To begin, verify your business and generate your API key.
              </Paragraph>
              <Row gutter={16}>
                <Col span={12}>
                  <Card size="small" title="1. Verify your business">
                    <Text type="secondary" style={{ fontSize: 13 }}>Complete KYB in Settings to unlock higher limits and payout corridors.</Text>
                  </Card>
                </Col>
                <Col span={12}>
                  <Card size="small" title="2. Corridors">
                    <Text type="secondary" style={{ fontSize: 13 }}>We currently support BDT payouts (Bangladesh), with more markets on the way.</Text>
                  </Card>
                </Col>
              </Row>
            </section>

            <Divider />

            {/* Section: API */}
            <section id="api">
              <Title level={2} style={{ fontWeight: 600, marginBottom: 20 }}>
                <Code size={24} style={{ marginRight: 12, verticalAlign: 'middle', color: 'var(--fk-success)' }} />
                API
              </Title>
              <Paragraph>
                The REST API uses Bearer token auth — <code>Authorization: Bearer &lt;your key&gt;</code>.
              </Paragraph>
              <Card size="small" styles={{ body: { background: 'var(--fk-surface-2)', color: 'var(--fk-text-primary)', fontFamily: 'var(--fk-font-mono)', fontSize: 13, border: '1px solid var(--fk-border)', borderRadius: 8 } }}>
                <div># Create a payment</div>
                <div style={{ color: 'var(--fk-warning)' }}>POST /api/v1/payments</div>
                <div style={{ marginTop: 8 }}>{`{`}</div>
                <div style={{ paddingLeft: 16 }}>{`"amount": 150.00,`}</div>
                <div style={{ paddingLeft: 16 }}>{`"externalId": "order-10432",`}</div>
                <div style={{ paddingLeft: 16 }}>{`"targetCurrency": "BDT"`}</div>
                <div>{`}`}</div>
              </Card>
            </section>

            <Divider />

            {/* Section: Lifecycle */}
            <section id="lifecycle">
              <Title level={2} style={{ fontWeight: 600, marginBottom: 20 }}>
                <ArrowLeftRight size={24} style={{ marginRight: 12, verticalAlign: 'middle', color: 'var(--fk-warning)' }} />
                Payment lifecycle
              </Title>
              <Paragraph>
                A transaction moves through a fixed set of states.
              </Paragraph>
              <div style={{ position: 'relative', paddingLeft: 40, borderLeft: '2px solid var(--fk-border)' }}>
                <div style={{ marginBottom: 24 }}>
                  <Tag color="blue">INIT</Tag>
                  <div style={{ fontWeight: 600, marginTop: 4 }}>Quote locked</div>
                  <Text type="secondary" style={{ fontSize: 13 }}>The FX rate is held for 15 minutes while an agent is matched.</Text>
                </div>
                <div style={{ marginBottom: 24 }}>
                  <Tag color="cyan">ASSIGNED</Tag>
                  <div style={{ fontWeight: 600, marginTop: 4 }}>Agent matched</div>
                  <Text type="secondary" style={{ fontSize: 13 }}>An agent is assigned and awaiting the local payout.</Text>
                </div>
                <div style={{ marginBottom: 24 }}>
                  <Tag color="orange">VERIFIED</Tag>
                  <div style={{ fontWeight: 600, marginTop: 4 }}>Payout confirmed</div>
                  <Text type="secondary" style={{ fontSize: 13 }}>The agent confirmed the customer received the funds.</Text>
                </div>
                <div>
                  <Tag color="green">COMPLETED</Tag>
                  <div style={{ fontWeight: 600, marginTop: 4 }}>Settled</div>
                  <Text type="secondary" style={{ fontSize: 13 }}>The ledger records the settlement and your balance is credited.</Text>
                </div>
              </div>
            </section>

            <Divider />

            {/* Section: Webhooks */}
            <section id="webhooks">
              <Title level={2} style={{ fontWeight: 600, marginBottom: 20 }}>
                <History size={24} style={{ marginRight: 12, verticalAlign: 'middle', color: 'var(--fk-info)' }} />
                Webhooks
              </Title>
              <Paragraph>
                Set a webhook URL under Settings to get a POST every time a payment status changes.
              </Paragraph>
              <Alert
                message="Verify the signature"
                description="Every webhook carries an X-FastKesh-Signature header. Verify it against your webhook secret before trusting the payload."
                type="warning"
                showIcon
              />
            </section>

          </Space>
        </Col>
      </Row>

      <footer style={{ marginTop: 80, padding: '40px 0', borderTop: '1px solid var(--fk-border)', textAlign: 'center' }}>
        <Paragraph type="secondary">
          Need help with the API? Email dev@fastkesh.com
        </Paragraph>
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
