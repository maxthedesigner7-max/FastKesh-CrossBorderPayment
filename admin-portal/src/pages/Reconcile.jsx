import React from 'react';
import { 
  ProForm, 
  ProFormList, 
  ProFormText, 
  ProFormDigit, 
  ProFormSelect,
  ProCard,
  StepsForm
} from '@ant-design/pro-components';
import { 
  Banknote, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight,
  Database,
  ShieldCheck
} from 'lucide-react';
import { Button, Typography, Row, Col, Space, Alert, Result, App } from 'antd';

const { Title, Text, Paragraph } = Typography;

export default function Reconcile() {
  const { message } = App.useApp();
  const [form] = ProForm.useForm();

  const handleFinish = async (values) => {
    try {
      const payload = values.deposits.map(r => ({ ...r, amount: parseFloat(r.amount) }));
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'}/api/internal/reconcile/bank-statement`, {
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      
      if (data.matched > 0) {
        message.success(`Successfully reconciled ${data.matched} deposits`);
      }
      if (data.unmatched > 0) {
        message.warning(`${data.unmatched} deposits could not be matched`);
      }
      return true;
    } catch (e) {
      message.error('Reconciliation failed: ' + e.message);
      return false;
    }
  };

  return (
    <Space direction="vertical" size={24} style={{ width: '100%' }}>
      <div style={{ marginBottom: 8 }}>
        <Title level={2} style={{ margin: 0 }}>Bank Reconciliation</Title>
        <Text type="secondary">Automated agent float crediting via statement ingestion</Text>
      </div>

      <Row gutter={[24, 24]}>
        <Col span={24}>
          <ProCard ghost gutter={16}>
            <Col span={8}>
              <ProCard bordered className="glass-panel" title="1. Agent Deposit">
                <Paragraph style={{ fontSize: 13, color: '#8899b4' }}>
                  Agents deposit USD to our bank with their reference (e.g., ASE-BD-0001).
                </Paragraph>
                <Banknote size={32} style={{ color: '#10b981', opacity: 0.5 }} />
              </ProCard>
            </Col>
            <Col span={8}>
              <ProCard bordered className="glass-panel" title="2. Statement Ingest">
                <Paragraph style={{ fontSize: 13, color: '#8899b4' }}>
                  Paste statement rows below. The engine matches reference to agent.
                </Paragraph>
                <FileText size={32} style={{ color: '#3b82f6', opacity: 0.5 }} />
              </ProCard>
            </Col>
            <Col span={8}>
              <ProCard bordered className="glass-panel" title="3. Atomic Credit">
                <Paragraph style={{ fontSize: 13, color: '#8899b4' }}>
                  System posts a ledger CREDIT entry. Float is updated instantly.
                </Paragraph>
                <ShieldCheck size={32} style={{ color: '#a78bfa', opacity: 0.5 }} />
              </ProCard>
            </Col>
          </ProCard>
        </Col>

        <Col span={24}>
          <ProCard title="Bank Statement Ingestion" bordered className="glass-panel">
            <ProForm
              form={form}
              onFinish={handleFinish}
              submitter={{
                searchConfig: {
                  submitText: '⚡ Execute Reconciliation',
                },
                render: (_, dom) => <div style={{ marginTop: 24 }}>{dom}</div>
              }}
              initialValues={{
                deposits: [{ currency: 'USD' }]
              }}
            >
              <ProFormList
                name="deposits"
                creatorButtonProps={{
                  position: 'bottom',
                  creatorButtonText: 'Add Statement Row',
                }}
                min={1}
                copyIconProps={false}
                itemRender={({ listDom, action }, { index }) => (
                  <ProCard
                    variant="borderless"
                    style={{ marginBottom: 8 }}
                    size="small"
                    extra={action}
                    styles={{ body: { { paddingBlockEnd: 0 } }}
                  >
                    {listDom}
                  </ProCard>
                )}
              >
                <Space align="start">
                  <ProFormText
                    name="reference"
                    label="Agent Reference"
                    placeholder="ASE-BD-0001"
                    rules={[{ required: true }]}
                    width="md"
                  />
                  <ProFormDigit
                    name="amount"
                    label="Amount"
                    placeholder="0.00"
                    rules={[{ required: true }]}
                    width="sm"
                  />
                  <ProFormSelect
                    name="currency"
                    label="Currency"
                    initialValue="USD"
                    options={['USD', 'EUR', 'GBP']}
                    width="xs"
                  />
                  <ProFormText
                    name="bankTxnId"
                    label="Bank Txn ID"
                    placeholder="BNK_123..."
                    rules={[{ required: true }]}
                    width="md"
                  />
                </Space>
              </ProFormList>
            </ProForm>
          </ProCard>
        </Col>
      </Row>
    </Space>
  );
}
