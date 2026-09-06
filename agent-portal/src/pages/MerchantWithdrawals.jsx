import React, { useState, useEffect } from 'react';
import { Table, List, Button, Tag, Space, Typography, Input, Row, Col, Tooltip, Modal, Divider, App } from 'antd';
import { Download, FileSpreadsheet, ArrowUpFromLine, Filter, Activity, Clock, Coins, Zap, ShieldCheck } from 'lucide-react';
import { KpiCard } from '../components/FKComponents';
import { getMerchantWithdrawals } from '../api';
import { fmtBDT, fmtUSD, bdtToUsd, fmt } from '@fastkesh/shared/utils.js';
import dayjs from 'dayjs';

const { Text, Title } = Typography;

export default function MerchantWithdrawals() {
  const { message } = App.useApp();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedTxn, setSelectedTxn] = useState(null);

  const openDetailModal = (txn) => {
    setSelectedTxn(txn);
    setIsDetailModalOpen(true);
  };

  const load = async () => {
    setLoading(true);
    try {
      const res = await getMerchantWithdrawals();
      setData(Array.isArray(res) ? res : []);
    } catch {
      message.error('Failed to sync withdrawal ledger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filteredData = data.filter(d => 
    d.id?.toLowerCase().includes(search.toLowerCase()) || 
    d.merchantName?.toLowerCase().includes(search.toLowerCase()) ||
    d.accountNumber?.toLowerCase().includes(search.toLowerCase()) ||
    d.accountName?.toLowerCase().includes(search.toLowerCase())
  );

  const totalWithdrawals = data.reduce((acc, curr) => acc + (['APPROVED', 'COMPLETED'].includes(curr.status) ? parseFloat(curr.amount || 0) : 0), 0);
  const pendingWithdrawals = data.reduce((acc, curr) => acc + (curr.status === 'PENDING' ? parseFloat(curr.amount || 0) : 0), 0);
  const completedCount = data.filter(d => ['APPROVED', 'COMPLETED'].includes(d.status)).length;
  const successRate = data.length ? ((completedCount / data.length) * 100).toFixed(1) : '0.0';

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
             Dashboard <span style={{ opacity: 0.5 }}>/</span> Withdrawals
          </div>
          <Title level={2} style={{ margin: 0, fontWeight: 800, color: 'var(--fk-text-primary)', letterSpacing: '-0.02em', fontSize: 24 }}>Withdrawal Ledger</Title>
          <div style={{ fontSize: 13, color: 'var(--fk-text-muted)', marginTop: 4 }}>Complete audit trail of all cash payouts dispensed to end customers.</div>
        </div>
        <Space>
           <Button icon={<Download size={14} />} style={{ borderRadius: 6, fontWeight: 600, height: 38 }}>Download XLSX</Button>
        </Space>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <KpiCard
            title="Total Withdrawals"
            value={fmtBDT(totalWithdrawals)}
            icon={ArrowUpFromLine}
            iconColor="#1d4ed8"
            iconBg="rgba(29, 78, 216, 0.1)"
            trend={`≈ ${fmtUSD(bdtToUsd(totalWithdrawals))}`}
          />
        </Col>
        <Col span={6}>
          <KpiCard
            title="Pending Review"
            value={fmtBDT(pendingWithdrawals)}
            icon={Clock}
            iconColor="var(--fk-warning)"
            iconBg="rgba(245, 158, 11, 0.1)"
            trend={`≈ ${fmtUSD(bdtToUsd(pendingWithdrawals))}`}
          />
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
              placeholder="Withdrawal ID" 
              style={{ width: 200, borderRadius: 8, height: 40 }} 
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            <Input placeholder="Merchant ID" style={{ width: 200, borderRadius: 8, height: 40 }} />
            <Input placeholder="Account Number" style={{ width: 200, borderRadius: 8, height: 40 }} />
            <Input placeholder="Account Name" style={{ width: 200, borderRadius: 8, height: 40 }} />
          </Space>
          <Space>
            <Button type="primary" style={{ background: 'var(--fk-success)', borderRadius: 6, fontWeight: 600, height: 40, padding: '0 24px' }}>Apply</Button>
            <Button type="text" style={{ fontWeight: 600, height: 40 }}>Reset</Button>
          </Space>
        </div>
        <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--fk-border-light)' }}>
           <Space>
              <Button size="small" style={{ borderRadius: 20, fontSize: 12, padding: '0 12px', height: 28, color: 'var(--fk-text-muted)', border: '1px solid var(--fk-border)' }} icon={<Filter size={12} />}>Bank Destination</Button>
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
            const isAssigned = item.status === 'PENDING';
            const p = (item.bankName || '').toLowerCase();
            let pColor = '#64748b'; let pName = 'WD';
            if (p.includes('bkash')) { pColor = '#d1005e'; pName = 'bK'; }
            else if (p.includes('nagad')) { pColor = '#f97316'; pName = 'NG'; }
            else if (p.includes('rocket')) { pColor = '#8b5cf6'; pName = 'RK'; }
            else if (p.includes('brac')) { pColor = '#2563eb'; pName = 'BR'; }
            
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
                      <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--fk-text-main)' }}>{item.id?.substring(0, 8).toUpperCase() || item.merchantName}</div>
                      <div style={{ fontSize: 10, color: 'var(--fk-text-sub)', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                        <Clock size={10} /> {dayjs(item.createdAt).format('HH:mm:ss')} • {item.accountNumber} ({item.accountName})
                      </div>
                    </div>
                  </Space>
                  <div style={{ textAlign: 'right' }}>
                     <div style={{ fontSize: 13, fontWeight: 900, color: 'var(--fk-text-main)' }}>{fmtBDT(item.amount)}</div>
                     <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', fontWeight: 700 }}>≈ {fmtUSD(bdtToUsd(item.amount))}</div>
                     <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end', marginTop: 4 }}>
                       <Tag color={['COMPLETED', 'APPROVED'].includes(item.status) ? 'success' : (item.status === 'PENDING' ? 'warning' : 'default')} style={{ margin: 0, borderRadius: 4, fontSize: 9, fontWeight: 800, border: 'none', padding: '2px 6px' }}>
                         {item.status?.toUpperCase()}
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
              <div style={{ fontSize: 15, fontWeight: 900, color: 'var(--fk-text-main)' }}>Withdrawal Details</div>
              <div style={{ fontSize: 11, color: 'var(--fk-text-sub)', fontWeight: 500 }}>
                {selectedTxn?.id?.toUpperCase() || 'WD-N/A'}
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
                      <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--fk-text-muted)', textTransform: 'uppercase' }}>Payout Status</span>
                      <Tag color={['COMPLETED', 'APPROVED'].includes(selectedTxn.status) ? 'success' : (selectedTxn.status === 'PENDING' ? 'warning' : 'default')} style={{ margin: 0, borderRadius: 6, fontSize: 10, fontWeight: 800, padding: '4px 10px', border: 'none' }}>
                        {(selectedTxn.status || 'UNKNOWN').toUpperCase()}
                      </Tag>
                   </div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                      <div>
                         <div style={{ fontSize: 28, fontWeight: 900, color: 'var(--fk-text-primary)', letterSpacing: '-1px' }}>
                            {fmtBDT(selectedTxn.amount)}
                         </div>
                         <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>Cash Payout Amount ({selectedTxn.currency})</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                         <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--fk-text-muted)' }}>
                            {selectedTxn.bankName}
                         </div>
                         <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600 }}>Destination Provider</div>
                      </div>
                   </div>
                </div>
              </Col>

              <Col span={12}>
                <div style={{ padding: '0 4px' }}>
                   <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--fk-text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>Merchant Partner</div>
                   <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--fk-text-primary)' }}>{selectedTxn.merchantName || 'External Partner'}</div>
                   <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', fontWeight: 500 }}>ID: {selectedTxn.merchantId?.substring(0, 8) || 'N/A'}</div>
                </div>
              </Col>

              <Col span={12}>
                <div style={{ padding: '0 4px' }}>
                   <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--fk-text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>Customer Account</div>
                   <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--fk-text-primary)' }}>{selectedTxn.accountName || 'N/A'}</div>
                   <div style={{ fontSize: 10, color: 'var(--fk-text-muted)', fontWeight: 500 }}>{selectedTxn.accountNumber}</div>
                </div>
              </Col>

              <Col span={24}><Divider style={{ margin: '8px 0' }} /></Col>

              <Col span={24}>
                <div style={{ padding: '16px', background: 'var(--fk-surface-2)', borderRadius: 12, border: '1px dashed var(--fk-border)' }}>
                   <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--fk-text-muted)', textTransform: 'uppercase', marginBottom: 8 }}>Payout Timeline</div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Clock size={14} color="#94a3b8" />
                        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--fk-text-secondary)' }}>
                           {dayjs(selectedTxn.createdAt).format('MMM D, YYYY HH:mm:ss')}
                        </span>
                      </div>
                      {['COMPLETED', 'APPROVED'].includes(selectedTxn.status) && (
                        <Tag style={{ borderRadius: 4, fontSize: 9, fontWeight: 800, background: 'var(--fk-success-soft)', color: '#166534', border: 'none' }}>
                           FINALIZED
                        </Tag>
                      )}
                   </div>
                </div>
              </Col>

              <Col span={24}>
                <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
                   <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <ShieldCheck size={14} color="#10b981" />
                      <span style={{ fontSize: 11, color: '#10b981', fontWeight: 700 }}>Verified Settlement Logic</span>
                   </div>
                </div>
              </Col>
            </Row>
          </div>
        )}
      </Modal>
    </div>
  );
}
