import React from 'react';
import { Typography, Row, Col, Card, List, Tag, Divider, Alert, Space, Progress } from 'antd';
import { Users, Coins, Zap, TrendingUp, Award } from 'lucide-react';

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
          background: 'var(--fk-success-soft)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 16px'
        }}>
          <Award size={32} color="var(--fk-success)" />
        </div>
        <Title level={1} style={{ fontWeight: 600, margin: 0, letterSpacing: '-0.02em' }}>Agent guide</Title>
        <Paragraph style={{ fontSize: 16, color: 'var(--fk-text-muted)', marginTop: 8 }}>
          How float, swaps, earnings and your trust score work.
        </Paragraph>
      </div>

      <Row gutter={[32, 32]}>

        <Col xs={24} lg={6}>
          <Card className="fk-card" style={{ position: 'sticky', top: 20 }}>
            <div style={{ fontWeight: 600, fontSize: 12, color: 'var(--fk-text-muted)', marginBottom: 16 }}>On this page</div>
            <List
              size="small"
              dataSource={[
                { title: 'Your role', id: 'role' },
                { title: 'Managing float', id: 'float' },
                { title: 'Processing swaps', id: 'processing' },
                { title: 'Earnings & payouts', id: 'earnings' },
                { title: 'Trust score', id: 'trust' },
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

            {/* Section: Role */}
            <section id="role">
              <Title level={2} style={{ fontWeight: 600, marginBottom: 20 }}>
                <Users size={24} style={{ marginRight: 12, verticalAlign: 'middle', color: 'var(--fk-success)' }} />
                Your role
              </Title>
              <Paragraph style={{ fontSize: 15, lineHeight: 1.8 }}>
                As a FastKesh agent, you provide local liquidity: you pay customers their local currency and confirm each payout in the platform.
              </Paragraph>
              <Alert
                message="Your responsibility"
                description="Make sure customers receive the right local amount, then confirm the payout in the platform to release the merchant's settlement."
                type="success"
                showIcon
              />
            </section>

            <Divider />

            {/* Section: Float */}
            <section id="float">
              <Title level={2} style={{ fontWeight: 600, marginBottom: 20 }}>
                <Coins size={24} style={{ marginRight: 12, verticalAlign: 'middle', color: 'var(--fk-warning)' }} />
                Managing float
              </Title>
              <Paragraph>
                Your float is your pre-funded USD balance. It goes down as you fulfil payouts and back up when you top up.
              </Paragraph>
              <Row gutter={16}>
                <Col span={12}>
                  <Card size="small" title="Top-ups" style={{ height: '100%' }}>
                    <Text type="secondary" style={{ fontSize: 13 }}>Request a float top-up when your balance is low. Once an admin confirms your bank transfer, your USD balance is credited.</Text>
                  </Card>
                </Col>
                <Col span={12}>
                  <Card size="small" title="Withdrawals" style={{ height: '100%' }}>
                    <Text type="secondary" style={{ fontSize: 13 }}>You can withdraw your earned commission and remaining float to your registered bank account at any time.</Text>
                  </Card>
                </Col>
              </Row>
            </section>

            <Divider />

            {/* Section: Processing */}
            <section id="processing">
              <Title level={2} style={{ fontWeight: 600, marginBottom: 20 }}>
                <Zap size={24} style={{ marginRight: 12, verticalAlign: 'middle', color: 'var(--fk-danger)' }} />
                Processing swaps
              </Title>
              <Paragraph>
                When a merchant starts a payment in your corridor, the system matches it to you based on your available float and trust score.
              </Paragraph>
              <List
                grid={{ gutter: 16, column: 3 }}
                dataSource={[
                  { step: '1', title: 'Notification', desc: 'You get a real-time alert for a new assignment.' },
                  { step: '2', title: 'Pay the customer', desc: 'Confirm the customer has received the local payout.' },
                  { step: '3', title: 'Submit proof', desc: 'Enter the provider reference (e.g. bKash transaction ID) to complete it.' },
                ]}
                renderItem={item => (
                  <List.Item>
                    <Card size="small" style={{ borderRadius: 12 }}>
                      <Tag color="green">Step {item.step}</Tag>
                      <div style={{ fontWeight: 600, margin: '8px 0' }}>{item.title}</div>
                      <Text type="secondary" style={{ fontSize: 12 }}>{item.desc}</Text>
                    </Card>
                  </List.Item>
                )}
              />
            </section>

            <Divider />

            {/* Section: Trust Score */}
            <section id="trust">
              <Title level={2} style={{ fontWeight: 600, marginBottom: 20 }}>
                <TrendingUp size={24} style={{ marginRight: 12, verticalAlign: 'middle', color: 'var(--fk-info)' }} />
                Trust & performance score
              </Title>
              <Paragraph>
                Higher-performing agents get priority routing and more transaction volume.
              </Paragraph>
              <Card size="small" style={{ background: 'var(--fk-surface-2)' }}>
                <Row gutter={32} align="middle">
                  <Col span={12}>
                    <div style={{ marginBottom: 8, fontWeight: 600 }}>Response speed</div>
                    <Progress percent={98} size="small" strokeColor="var(--fk-success)" />
                    <div style={{ marginTop: 16, marginBottom: 8, fontWeight: 600 }}>Verification accuracy</div>
                    <Progress percent={100} size="small" strokeColor="var(--fk-success)" />
                  </Col>
                  <Col span={12}>
                    <List size="small" dataSource={[
                      'Successful confirmation: +0.01 score',
                      'Delayed response: -0.02 score',
                      'Disputed confirmation: -0.10 score'
                    ]} renderItem={item => <List.Item style={{ fontSize: 13 }}>• {item}</List.Item>} />
                  </Col>
                </Row>
              </Card>
            </section>

          </Space>
        </Col>
      </Row>

      <footer style={{ marginTop: 80, padding: '40px 0', borderTop: '1px solid var(--fk-border)', textAlign: 'center' }}>
        <Paragraph type="secondary">
          Need help with a specific transaction? Contact agent support at agents@fastkesh.com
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
