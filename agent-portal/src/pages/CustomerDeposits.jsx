import React, { useState, useEffect } from 'react';
import { List, Button, Tag, Space, Typography, Input, Row, Col, Tooltip, Modal, Divider, App } from 'antd';
import { Download, FileSpreadsheet, ArrowDownToLine, Filter, Activity, Clock, Coins, Zap, ShieldCheck } from 'lucide-react';
import { KpiCard } from '../components/FKComponents';
import { getTransactions } from '../api';
import { fmtBDT, fmtUSD, bdtToUsd, fmt } from '@fastkesh/shared/utils.js';
import dayjs from 'dayjs';

const { Text } = Typography;

export default function CustomerDeposits() {
  const { message } = App.useApp();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await getTransactions();
      setData(Array.isArray(res) ? res : []);
    } catch {
      message.error("Couldn't load deposits");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filteredData = data.filter(d =>
    d.externalId?.toLowerCase().includes(search.toLowerCase()) ||
    d.merchantName?.toLowerCase().includes(search.toLowerCase()) ||
    d.customer?.toLowerCase().includes(search.toLowerCase())
  );

  const totalDeposits = data.reduce((acc, curr) => acc + (curr.state === 'COMPLETED' ? parseFloat(curr.localAmount || 0) : 0), 0);
  const pendingDeposits = data.reduce((acc, curr) => acc + (['INIT', 'ASSIGNED', 'VERIFIED'].includes(curr.state) ? parseFloat(curr.localAmount || 0) : 0), 0);
  const completedCount = data.filter(d => d.state === 'COMPLETED').length;
  const successRate = data.length ? ((completedCount / data.length) * 100).toFixed(1) : '0.0';

  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedTxn, setSelectedTxn] = useState(null);

  const openDetailModal = (txn) => {
    setSelectedTxn(txn);
    setIsDetailModalOpen(true);
  };

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
             Dashboard <span style={{ opacity: 0.5 }}>/</span> Deposits
          </div>
          <h1 className="fk-page-title" style={{ margin: 0 }}>Deposits</h1>
          <div style={{ fontSize: 13, color: 'var(--fk-text-muted)', marginTop: 4 }}>Every customer payment settled to a merchant.</div>
        </div>
        <Space>
           <Button icon={<Download size={14} />} style={{ borderRadius: 8, fontWeight: 600, height: 38 }}>Export</Button>
        </Space>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <KpiCard
            title="Total deposits"
            value={fmtUSD(bdtToUsd(totalDeposits))}
            icon={ArrowDownToLine}
            iconColor="var(--fk-success)"
            iconBg="var(--fk-success-soft)"
            subValue={`≈ ${fmtBDT(totalDeposits)}`}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KpiCard
            title="Pending review"
            value={fmtUSD(bdtToUsd(pendingDeposits))}
            icon={Clock}
            iconColor="var(--fk-warning)"
            iconBg="var(--fk-warning-soft)"
            subValue={`≈ ${fmtBDT(pendingDeposits)}`}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KpiCard
            title="Success rate"
            value={`${successRate}%`}
            icon={FileSpreadsheet}
            iconColor="var(--fk-info)"
            iconBg="var(--fk-info-soft)"
            subValue={`${completedCount} completed`}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KpiCard
            title="Total transactions"
            value={data.length}
            icon={Activity}
            iconColor="var(--fk-info)"
            iconBg="var(--fk-info-soft)"
            subValue="all time"
          />
        </Col>
      </Row>

      <div className="fk-card" style={{ padding: 0, borderRadius: 12, overflow: 'hidden' }}>
        <div style={{ padding: '20px', borderBottom: '1px solid var(--fk-border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <Space size="middle" wrap>
            <Input
              placeholder="Transaction ID"
              style={{ width: 200, borderRadius: 8, height: 40 }}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            <Input placeholder="Merchant ID" style={{ width: 200, borderRadius: 8, height: 40 }} />
            <Input placeholder="Bank transaction ID" style={{ width: 200, borderRadius: 8, height: 40 }} />
            <Input placeholder="Customer number" style={{ width: 200, borderRadius: 8, height: 40 }} />
          </Space>
          <Space>
            <Button type="primary" style={{ borderRadius: 8, fontWeight: 600, height: 40, padding: '0 24px' }}>Apply</Button>
            <Button type="text" style={{ fontWeight: 600, height: 40 }}>Reset</Button>
          </Space>
        </div>
        <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--fk-border-light)' }}>
           <Space>
              <Button size="small" style={{ borderRadius: 20, fontSize: 12, padding: '0 12px', height: 28, color: 'var(--fk-text-muted)', border: '1px solid var(--fk-border)' }} icon={<Filter size={12} />}>Payment method</Button>
              <Button size="small" style={{ borderRadius: 20, fontSize: 12, padding: '0 12px', height: 28, color: 'var(--fk-text-muted)', border: '1px solid var(--fk-border)' }}>Status</Button>
              <Button size="small" style={{ borderRadius: 20, fontSize: 12, padding: '0 12px', height: 28, color: 'var(--fk-text-muted)', border: '1px solid var(--fk-border)' }}>Date</Button>
              <Button type="link" size="small" style={{ fontSize: 12, color: 'var(--fk-info)' }}>More filters</Button>
           </Space>
        </div>
        <List
          dataSource={filteredData}
          loading={loading}
          pagination={{ pageSize: 12 }}
          renderItem={item => {
            const isAssigned = item.state === 'ASSIGNED';
            const p = (item.provider || '').toLowerCase();
            let pColor = 'var(--fk-text-muted)'; let pName = 'DT';
            if (p.includes('bkash')) { pColor = '#d1005e'; pName = 'bK'; }
            else if (p.includes('nagad')) { pColor = '#f97316'; pName = 'NG'; }
            else if (p.includes('rocket')) { pColor = '#8b5cf6'; pName = 'RK'; }

            return (
            <div
              style={{
                padding: '10px 20px',
                borderBottom: '1px solid var(--fk-border)',
                background: isAssigned ? 'var(--fk-warning-soft)' : 'transparent',
                borderLeft: isAssigned ? '3px solid var(--fk-warning)' : '3px solid transparent',
                transition: 'background 0.15s ease',
                cursor: 'pointer'
              }}
              className="terminal-row"
              onClick={() => openDetailModal(item)}
            >
               <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Space size={12}>
                    <div style={{
                      width: 32, height: 32, borderRadius: 8,
                      background: pColor, color: '#fff',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontWeight: 600, fontSize: 14, border: '1px solid var(--fk-border)'
                    }}>
                      {pName}
                    </div>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--fk-text-primary)' }}>{item.externalId || item.merchantName}</div>
                      <div style={{ fontSize: 10, color: 'var(--fk-text-secondary)', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                        <Clock size={10} /> {dayjs(item.createdAt).format('HH:mm:ss')} • {item.customer}
                      </div>
                    </div>
                  </Space>
                  <div style={{ textAlign: 'right' }}>
                     <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--fk-text-primary)', fontVariantNumeric: 'tabular-nums' }}>{fmtUSD(item.usdAmount)}</div>
                     <div style={{ fontSize: 9, color: 'var(--fk-text-muted)', fontWeight: 600 }}>≈ {fmtBDT(item.localAmount)}</div>
                     <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end', marginTop: 4 }}>
                       {item.commission > 0 && (
                         <Tooltip title="Your commission">
                           <div style={{
                             background: 'var(--fk-success-soft)',
                             color: 'var(--fk-success)',
                             fontSize: 9,
                             fontWeight: 600,
                             padding: '2px 6px',
                             borderRadius: 4,
                             display: 'flex',
                             alignItems: 'center',
                             gap: 4
                            }}>
                             <Coins size={10} />
                             +{fmtUSD(item.commission)}
                           </div>
                         </Tooltip>
                       )}
                       <Tag color={item.state === 'COMPLETED' ? 'success' : (item.state === 'ASSIGNED' ? 'warning' : 'default')} style={{ margin: 0, borderRadius: 6, fontSize: 10, fontWeight: 600, border: 'none', padding: '2px 8px' }}>
                         {item.state}
                       </Tag>
                     </div>
                  </div>
               </div>
            </div>
          )}}
        />
        <style dangerouslySetInnerHTML={{ __html: `
          .terminal-row:hover { background: var(--fk-surface-2) !important; }
        `}} />
      </div>

      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--fk-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--fk-border)' }}>
              <Activity size={18} color="var(--fk-text-secondary)" />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--fk-text-primary)' }}>Transaction details</div>
              <div style={{ fontSize: 11, color: 'var(--fk-text-secondary)', fontFamily: 'var(--fk-font-mono)' }}>
                {selectedTxn?.externalId?.toUpperCase() || 'TXN-N/A'}
              </div>
            </div>
          </div>
        }
        open={isDetailModalOpen}
        onCancel={() => {
          setIsDetailModalOpen(false);
          setSelectedTxn(null);
        }}
        footer={[
          <Button key="close" type="primary" onClick={() => setIsDetailModalOpen(false)} style={{ height: 40, borderRadius: 8, paddingInline: 24 }}>
            Done
          </Button>
        ]}
        width={500}
        centered
      >
        {selectedTxn && (
          <div style={{ marginTop: 24 }}>
            <Row gutter={[24, 24]}>
              <Col span={24}>
                <div style={{ background: 'var(--fk-surface-2)', borderRadius: 12, padding: 20, border: '1px solid var(--fk-border-light)' }}>
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                      <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--fk-text-muted)' }}>Status</span>
                      <Tag color={(selectedTxn.state === 'COMPLETED' || selectedTxn.status === 'COMPLETED') ? 'success' : (['ASSIGNED', 'VERIFIED', 'PENDING'].includes(selectedTxn.state || selectedTxn.status) ? 'warning' : 'default')} style={{ margin: 0, borderRadius: 6, fontSize: 11, fontWeight: 600, padding: '4px 10px', border: 'none' }}>
                        {selectedTxn.state || selectedTxn.status || 'Unknown'}
                      </Tag>
                   </div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                      <div>
                         <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--fk-text-primary)', letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}>
                            {fmtUSD(selectedTxn.usdAmount ?? bdtToUsd(selectedTxn.localAmount))}
                         </div>
                         <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>Amount (USD)</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                         <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--fk-text-secondary)', fontVariantNumeric: 'tabular-nums' }}>
                            ≈ {fmtBDT(selectedTxn.localAmount)}
                         </div>
                         <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>Local payout (BDT)</div>
                      </div>
                   </div>
                </div>
              </Col>

              <Col span={12}>
                <div style={{ padding: '0 4px' }}>
                   <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--fk-text-muted)', marginBottom: 6 }}>Merchant</div>
                   <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-primary)' }}>{selectedTxn.merchantName || 'Unknown merchant'}</div>
                   <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', fontWeight: 500, fontFamily: 'var(--fk-font-mono)' }}>ID: {selectedTxn.merchantId?.substring(0, 8) || 'N/A'}</div>
                </div>
              </Col>

              <Col span={12}>
                <div style={{ padding: '0 4px' }}>
                   <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--fk-text-muted)', marginBottom: 6 }}>Customer</div>
                   <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-primary)' }}>{selectedTxn.customer || 'Direct customer'}</div>
                   <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', fontWeight: 500 }}>Corridor: {selectedTxn.targetCurrency || selectedTxn.currency}</div>
                </div>
              </Col>

              <Col span={24}><Divider style={{ margin: '8px 0' }} /></Col>

              <Col span={12}>
                <div style={{ padding: '0 4px' }}>
                   <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--fk-text-muted)', marginBottom: 6 }}>Exchange rate</div>
                   <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Zap size={14} color="var(--fk-warning)" />
                      <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-text-primary)' }}>1 USD = {selectedTxn.fxRate || (selectedTxn.usdAmount > 0 ? ((selectedTxn.localAmount || selectedTxn.amount) / selectedTxn.usdAmount).toFixed(4) : 'N/A')}</span>
                   </div>
                </div>
              </Col>

              <Col span={12}>
                <div style={{ padding: '0 4px' }}>
                   <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--fk-text-muted)', marginBottom: 6 }}>Your commission</div>
                   <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Coins size={14} color="var(--fk-success)" />
                      <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--fk-success)' }}>+{fmtUSD(selectedTxn.commission)}</span>
                   </div>
                </div>
              </Col>

              <Col span={24}>
                <div style={{ padding: '16px', background: 'var(--fk-surface-2)', borderRadius: 10, border: '1px dashed var(--fk-border)' }}>
                   <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--fk-text-muted)', marginBottom: 8 }}>Delivery proof</div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--fk-text-secondary)', fontFamily: 'var(--fk-font-mono)' }}>
                         {selectedTxn.providerReference || 'Not submitted'}
                      </div>
                      <Tag style={{ borderRadius: 6, fontSize: 10, fontWeight: 600, background: 'var(--fk-border)', border: 'none' }}>
                         {selectedTxn.provider?.toUpperCase() || 'DIRECT'}
                      </Tag>
                   </div>
                </div>
              </Col>

              <Col span={24}>
                <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
                   <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Clock size={14} color="var(--fk-text-muted)" />
                      <span style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>Initiated: {dayjs(selectedTxn.createdAt || selectedTxn.time).format('MMM D, YYYY HH:mm')}</span>
                   </div>
                   {(selectedTxn.state === 'COMPLETED' || selectedTxn.status === 'COMPLETED') && (
                     <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <ShieldCheck size={14} color="var(--fk-success)" />
                        <span style={{ fontSize: 11, color: 'var(--fk-success)', fontWeight: 600 }}>Settled</span>
                     </div>
                   )}
                </div>
              </Col>
            </Row>
          </div>
        )}
      </Modal>
    </div>
  );
}
