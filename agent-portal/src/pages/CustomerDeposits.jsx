import React, { useState, useEffect } from 'react';
import { Table, List, Button, Tag, Space, Typography, Input, Row, Col, Tooltip, Modal, Divider, App } from 'antd';
import { Search, Download, FileSpreadsheet, ArrowDownToLine, Filter, Activity, Clock, Coins, Zap, ShieldCheck } from 'lucide-react';
import { KpiCard } from '../components/FKComponents';
import { getTransactions } from '../api';
import { fmtBDT, fmtUSD, bdtToUsd, fmt } from '@fastkesh/shared/utils.js';
import dayjs from 'dayjs';

const { Text, Title } = Typography;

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
      message.error('Failed to sync deposit ledger');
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

  // Columns removed in favor of List view

  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedTxn, setSelectedTxn] = useState(null);

  const openDetailModal = (txn) => {
    setSelectedTxn(txn);
    setIsDetailModalOpen(true);
  };

  return (
    <div className="fade-in">
      {/* ... (rest of header) */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
             Dashboard <span style={{ opacity: 0.5 }}>/</span> Deposits
          </div>
          <Title level={2} style={{ margin: 0, fontWeight: 800, color: 'var(--fk-text-primary)', letterSpacing: '-0.02em', fontSize: 24 }}>Deposit Ledger</Title>
          <div style={{ fontSize: 13, color: 'var(--fk-text-muted)', marginTop: 4 }}>Complete audit trail of all customer payments and deposits to merchants.</div>
        </div>
        <Space>
           <Button icon={<Download size={14} />} style={{ borderRadius: 6, fontWeight: 600, height: 38 }}>Download XLSX</Button>
        </Space>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <div className="fk-card" style={{ padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '100%' }}>
            <div>
              <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>Total Deposits</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--fk-text-primary)' }}>{fmtBDT(totalDeposits)}</span>
                <span style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>/ {fmtUSD(bdtToUsd(totalDeposits))}</span>
              </div>
            </div>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(16,185,129,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ArrowDownToLine size={20} color="#10b981" />
            </div>
          </div>
        </Col>
        <Col span={6}>
          <div className="fk-card" style={{ padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '100%' }}>
            <div>
              <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>Pending Review</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--fk-text-primary)' }}>{fmtBDT(pendingDeposits)}</span>
                <span style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>/ {fmtUSD(bdtToUsd(pendingDeposits))}</span>
              </div>
            </div>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(245,158,11,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Clock size={20} color="var(--fk-warning)" />
            </div>
          </div>
        </Col>
        <Col span={6}>
          <KpiCard 
            title="Success Rate" 
            value={`${successRate}%`} 
            icon={FileSpreadsheet} 
            iconColor="var(--fk-info)" 
            iconBg="rgba(59, 130, 246, 0.1)" 
            trend="+Stable" 
          />
        </Col>
        <Col span={6}>
          <KpiCard 
            title="Total Count" 
            value={data.length} 
            icon={Activity} 
            iconColor="#6366f1" 
            iconBg="rgba(99, 102, 241, 0.1)" 
            trend="+Active" 
          />
        </Col>
      </Row>

      <div className="fk-card" style={{ padding: 0, borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ padding: '20px', borderBottom: '1px solid var(--fk-border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Space size="middle">
            <Input 
              placeholder="Transaction ID" 
              style={{ width: 200, borderRadius: 8, height: 40 }} 
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            <Input placeholder="Merchant ID" style={{ width: 200, borderRadius: 8, height: 40 }} />
            <Input placeholder="Bank Transaction ID" style={{ width: 200, borderRadius: 8, height: 40 }} />
            <Input placeholder="Customer Number" style={{ width: 200, borderRadius: 8, height: 40 }} />
          </Space>
          <Space>
            <Button type="primary" style={{ background: 'var(--fk-success)', borderRadius: 6, fontWeight: 600, height: 40, padding: '0 24px' }}>Apply</Button>
            <Button type="text" style={{ fontWeight: 600, height: 40 }}>Reset</Button>
          </Space>
        </div>
        <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--fk-border-light)' }}>
           <Space>
              <Button size="small" style={{ borderRadius: 20, fontSize: 12, padding: '0 12px', height: 28, color: 'var(--fk-text-muted)', border: '1px solid var(--fk-border)' }} icon={<Filter size={12} />}>Payment Method</Button>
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
            let pColor = '#64748b'; let pName = 'DT';
            if (p.includes('bkash')) { pColor = '#d1005e'; pName = 'bK'; }
            else if (p.includes('nagad')) { pColor = '#f97316'; pName = 'NG'; }
            else if (p.includes('rocket')) { pColor = '#8b5cf6'; pName = 'RK'; }
            
            return (
            <div 
              style={{ 
                padding: '10px 20px', 
                borderBottom: '1px solid var(--fk-border)', 
                background: isAssigned ? '#fffbeb' : 'transparent',
                borderLeft: isAssigned ? '3px solid var(--fk-warning)' : '3px solid transparent',
                transition: 'all 0.2s ease',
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
                      fontWeight: 800, fontSize: 14, border: '1px solid rgba(0,0,0,0.05)' 
                    }}>
                      {pName}
                    </div>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--fk-text-main)' }}>{item.externalId || item.merchantName}</div>
                      <div style={{ fontSize: 10, color: 'var(--fk-text-sub)', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                        <Clock size={10} /> {dayjs(item.createdAt).format('HH:mm:ss')} • {item.customer}
                      </div>
                    </div>
                  </Space>
                  <div style={{ textAlign: 'right' }}>
                     <div style={{ fontSize: 13, fontWeight: 900, color: 'var(--fk-text-main)' }}>{fmtBDT(item.localAmount)}</div>
                     <div style={{ fontSize: 9, color: 'var(--fk-text-muted)', fontWeight: 700 }}>≈ {fmtUSD(item.usdAmount)}</div>
                     <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end', marginTop: 4 }}>
                       {item.commission > 0 && (
                         <Tooltip title="Your Commission Cut">
                           <div style={{ 
                             background: 'rgba(34, 197, 94, 0.08)', 
                             color: 'var(--fk-primary)', 
                             fontSize: 9, 
                             fontWeight: 800, 
                             padding: '2px 6px', 
                             borderRadius: 4,
                             border: '1px solid rgba(34, 197, 94, 0.1)',
                             display: 'flex',
                             alignItems: 'center',
                             gap: 4
                            }}>
                             <Coins size={10} />
                             +{fmtUSD(item.commission)}
                           </div>
                         </Tooltip>
                       )}
                       <Tag color={item.state === 'COMPLETED' ? 'success' : (item.state === 'ASSIGNED' ? 'warning' : 'default')} style={{ margin: 0, borderRadius: 4, fontSize: 9, fontWeight: 800, border: 'none', padding: '2px 6px' }}>
                         {item.state?.toUpperCase()}
                       </Tag>
                     </div>
                  </div>
               </div>
            </div>
          )}}
        />
        <style dangerouslySetInnerHTML={{ __html: `
          .terminal-row:hover { background: var(--fk-surface-2) !important; transform: translateX(2px); }
        `}} />
      </div>

      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--fk-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--fk-border)' }}>
              <Activity size={18} color="var(--fk-text-main)" />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 900, color: 'var(--fk-text-main)' }}>Transaction Details</div>
              <div style={{ fontSize: 11, color: 'var(--fk-text-sub)', fontWeight: 500 }}>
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
          <Button key="close" type="primary" onClick={() => setIsDetailModalOpen(false)} style={{ background: 'var(--fk-text-main)', border: 'none', height: 40, borderRadius: 8, fontWeight: 700, paddingInline: 24 }}>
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
                <div style={{ background: 'var(--fk-surface-2)', borderRadius: 16, padding: 20, border: '1px solid var(--fk-border-light)' }}>
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                      <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--fk-text-muted)', textTransform: 'uppercase' }}>Fulfillment Status</span>
                      <Tag color={(selectedTxn.state === 'COMPLETED' || selectedTxn.status === 'COMPLETED') ? 'success' : (['ASSIGNED', 'VERIFIED', 'PENDING'].includes(selectedTxn.state || selectedTxn.status) ? 'warning' : 'default')} style={{ margin: 0, borderRadius: 6, fontSize: 10, fontWeight: 800, padding: '4px 10px', border: 'none' }}>
                        {(selectedTxn.state || selectedTxn.status || 'UNKNOWN').toUpperCase()}
                      </Tag>
                   </div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                      <div>
                         <div style={{ fontSize: 28, fontWeight: 900, color: 'var(--fk-text-primary)', letterSpacing: '-1px' }}>
                            {fmtBDT(selectedTxn.localAmount)}
                         </div>
                         <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>Local Payout Amount (BDT)</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                         <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--fk-text-muted)' }}>
                            {fmtUSD(selectedTxn.usdAmount)}
                         </div>
                         <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>Principal (USD)</div>
                      </div>
                   </div>
                </div>
              </Col>

              <Col span={12}>
                <div style={{ padding: '0 4px' }}>
                   <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--fk-text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>Merchant Partner</div>
                   <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--fk-text-primary)' }}>{selectedTxn.merchantName || 'External Partner'}</div>
                   <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', fontWeight: 500 }}>M-ID: {selectedTxn.merchantId?.substring(0, 8) || 'N/A'}</div>
                </div>
              </Col>

              <Col span={12}>
                <div style={{ padding: '0 4px' }}>
                   <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--fk-text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>Customer Account</div>
                   <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--fk-text-primary)' }}>{selectedTxn.customer || 'Direct User'}</div>
                   <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', fontWeight: 500 }}>Corridor: {selectedTxn.targetCurrency || selectedTxn.currency}</div>
                </div>
              </Col>

              <Col span={24}><Divider style={{ margin: '8px 0' }} /></Col>

              <Col span={12}>
                <div style={{ padding: '0 4px' }}>
                   <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--fk-text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>Exchange Logistics</div>
                   <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Zap size={14} color="var(--fk-warning)" />
                      <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--fk-text-primary)' }}>1 USD = {selectedTxn.fxRate || (selectedTxn.usdAmount > 0 ? ((selectedTxn.localAmount || selectedTxn.amount) / selectedTxn.usdAmount).toFixed(4) : 'N/A')}</span>
                   </div>
                </div>
              </Col>

              <Col span={12}>
                <div style={{ padding: '0 4px' }}>
                   <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--fk-text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>Earning Yield</div>
                   <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Coins size={14} color="#10b981" />
                      <span style={{ fontSize: 13, fontWeight: 700, color: '#10b981' }}>+{fmtUSD(selectedTxn.commission)}</span>
                   </div>
                </div>
              </Col>

              <Col span={24}>
                <div style={{ padding: '16px', background: 'var(--fk-surface-2)', borderRadius: 12, border: '1px dashed var(--fk-border)' }}>
                   <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--fk-text-muted)', textTransform: 'uppercase', marginBottom: 8 }}>Logistics Proof (External Reference)</div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--fk-text-secondary)', fontFamily: 'var(--fk-font-mono)' }}>
                         {selectedTxn.providerReference || 'NO_PROOF_SUBMITTED'}
                      </div>
                      <Tag style={{ borderRadius: 4, fontSize: 9, fontWeight: 800, background: '#e2e8f0', border: 'none' }}>
                         {selectedTxn.provider?.toUpperCase() || 'DIRECT'}
                      </Tag>
                   </div>
                </div>
              </Col>

              <Col span={24}>
                <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
                   <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Clock size={14} color="#94a3b8" />
                      <span style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>Initiated: {dayjs(selectedTxn.createdAt || selectedTxn.time).format('MMM D, YYYY HH:mm')}</span>
                   </div>
                   {(selectedTxn.state === 'COMPLETED' || selectedTxn.status === 'COMPLETED') && (
                     <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <ShieldCheck size={14} color="#10b981" />
                        <span style={{ fontSize: 11, color: '#10b981', fontWeight: 700 }}>Settled Atomic Swap</span>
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
