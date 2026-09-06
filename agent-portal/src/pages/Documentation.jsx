import React from 'react';
import { Typography, Row, Col, Card, List, Tag, Divider, Alert, Space, Progress } from 'antd';
import { 
  Book, 
  Terminal, 
  ShieldCheck, 
  ArrowLeftRight, 
  Users, 
  Cpu, 
  Globe, 
  Lock, 
  History, 
  Zap,
  Coins,
  TrendingUp,
  Award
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
          background: 'var(--fk-success-soft)', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          margin: '0 auto 16px' 
        }}>
          <Award size={32} color="var(--fk-success)" />
        </div>
        <Title level={1} style={{ fontWeight: 800, margin: 0, letterSpacing: '-0.03em' }}>Agent Partner Hub</Title>
        <Paragraph style={{ fontSize: 16, color: 'var(--fk-text-muted)', marginTop: 8 }}>
          The official guide for FastKesh Liquidity Partners and Branch Managers.
        </Paragraph>
      </div>

      <Row gutter={[32, 32]}>
        
        <Col xs={24} lg={6}>
          <Card className="fk-card" style={{ position: 'sticky', top: 20 }}>
            <div style={{ fontWeight: 800, fontSize: 12, color: 'var(--fk-text-muted)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 16 }}>Agent Guides</div>
            <List
              size="small"
              dataSource={[
                { title: 'The Agent Role', id: 'role' },
                { title: 'Managing Float', id: 'float' },
                { title: 'Processing Swaps', id: 'processing' },
                { title: 'Earnings & Payouts', id: 'earnings' },
                { title: 'Trust Score', id: 'trust' },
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
              <Title level={2} style={{ fontWeight: 800, marginBottom: 20 }}>
                <Users size={24} style={{ marginRight: 12, verticalAlign: 'middle', color: 'var(--fk-success)' }} />
                The Agent Role
              </Title>
              <Paragraph style={{ fontSize: 15, lineHeight: 1.8 }}>
                As a FastKesh Agent, you are a critical pillar of the cross-border network. You provide local liquidity by accepting cash from recipients and verifying payouts in real-time.
              </Paragraph>
              <Alert 
                message="Your Responsibility"
                description="Your primary task is to ensure that recipients receive their local currency accurately and that you verify the payment within our platform to trigger the Atomic Swap."
                type="success"
                showIcon
              />
            </section>

            <Divider />

            {/* Section: Float */}
            <section id="float">
              <Title level={2} style={{ fontWeight: 800, marginBottom: 20 }}>
                <Coins size={24} style={{ marginRight: 12, verticalAlign: 'middle', color: 'var(--fk-warning)' }} />
                Managing Liquidity (Float)
              </Title>
              <Paragraph>
                Your "Float" is your pre-funded USD balance. This balance decreases as you fulfill swaps and increases when you top up.
              </Paragraph>
              <Row gutter={16}>
                <Col span={12}>
                  <Card size="small" title="Top-ups" style={{ height: '100%' }}>
                    <Text type="secondary" style={{ fontSize: 13 }}>Submit a Deposit Request when your float is low. Once the admin confirms your bank transfer, your USD balance will be instantly credited.</Text>
                  </Card>
                </Col>
                <Col span={12}>
                  <Card size="small" title="Withdrawals" style={{ height: '100%' }}>
                    <Text type="secondary" style={{ fontSize: 13 }}>You can withdraw your earned commissions and principal float at any time to your registered bank account.</Text>
                  </Card>
                </Col>
              </Row>
            </section>

            <Divider />

            {/* Section: Processing */}
            <section id="processing">
              <Title level={2} style={{ fontWeight: 800, marginBottom: 20 }}>
                <Zap size={24} style={{ marginRight: 12, verticalAlign: 'middle', color: 'var(--fk-danger)' }} />
                Processing Swaps
              </Title>
              <Paragraph>
                When a merchant initiates a payment in your corridor, our algorithm matches it to you based on your available float and trust score.
              </Paragraph>
              <List
                grid={{ gutter: 16, column: 3 }}
                dataSource={[
                  { step: '1', title: 'Notification', desc: 'Receive real-time push alert for a new assignment.' },
                  { step: '2', title: 'Verify Cash', desc: 'Confirm the recipient has received the local payout.' },
                  { step: '3', title: 'Submit Proof', desc: 'Enter the provider reference (e.g. bKash Txn ID) to complete.' },
                ]}
                renderItem={item => (
                  <List.Item>
                    <Card size="small" style={{ borderRadius: 12 }}>
                      <Tag color="green">Step {item.step}</Tag>
                      <div style={{ fontWeight: 700, margin: '8px 0' }}>{item.title}</div>
                      <Text type="secondary" style={{ fontSize: 12 }}>{item.desc}</Text>
                    </Card>
                  </List.Item>
                )}
              />
            </section>

            <Divider />

            {/* Section: Trust Score */}
            <section id="trust">
              <Title level={2} style={{ fontWeight: 800, marginBottom: 20 }}>
                <TrendingUp size={24} style={{ marginRight: 12, verticalAlign: 'middle', color: '#6366f1' }} />
                Trust & Performance Score
              </Title>
              <Paragraph>
                High-performing agents receive priority routing and higher transaction volume.
              </Paragraph>
              <Card size="small" style={{ background: 'var(--fk-surface-2)' }}>
                <Row gutter={32} align="middle">
                  <Col span={12}>
                    <div style={{ marginBottom: 8, fontWeight: 600 }}>Response Speed</div>
                    <Progress percent={98} size="small" strokeColor="var(--fk-success)" />
                    <div style={{ marginTop: 16, marginBottom: 8, fontWeight: 600 }}>Verification Accuracy</div>
                    <Progress percent={100} size="small" strokeColor="var(--fk-success)" />
                  </Col>
                  <Col span={12}>
                    <List size="small" dataSource={[
                      'Successful Verify: +0.01 Score',
                      'Delayed Response: -0.02 Score',
                      'Disputed Verification: -0.10 Score'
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
          Need help with a specific transaction? Contact the Agent Support Desk at agents@fastkesh.com
        </Paragraph>
      </footer>

      <style dangerouslySetInnerHTML={{ __html: `
        .doc-nav-item:hover {
          background: var(--fk-surface-2);
          color: var(--fk-success);
        }
      `}} />
    </div>
  );
}
