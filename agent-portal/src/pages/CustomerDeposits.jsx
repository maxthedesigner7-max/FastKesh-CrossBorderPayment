import React, { useState } from 'react';
import { List, Button, Tag, Space, Typography, Input, Select, Row, Col, Tooltip, Modal, Divider } from 'antd';
import { Download, FileSpreadsheet, ArrowDownToLine, Activity, Clock, Coins, Zap, ShieldCheck } from 'lucide-react';
import { KpiCard } from '../components/FKComponents';
import { getTransactions } from '../api';
import { fmtBDT, fmtUSD, bdtToUsd } from '@fastkesh/shared/utils.js';
import useServerTable from '@fastkesh/shared/useServerTable.js';
import useDebouncedValue from '@fastkesh/shared/useDebouncedValue.js';
import dayjs from 'dayjs';

const STATES = ['ALL', 'INIT', 'ASSIGNED', 'PENDING_MATCH', 'VERIFIED', 'COMPLETED', 'EXPIRED', 'DISPUTED'];
const OPEN_STATES = ['INIT', 'ASSIGNED', 'PENDING_MATCH', 'VERIFIED'];

const { Text } = Typography;

export default function CustomerDeposits() {
  const [search, setSearch] = useState('');
  const [state, setState] = useState('ALL');
  const q = useDebouncedValue(search.trim());

  const { rows, summary, loading, pagination } =
    useServerTable(getTransactions, { pageSize: 12, filters: { q, state } });

  // Volume and counts come from the server rollup over every assigned payment.
  const local = summary?.localByState || {};
  const counts = summary?.byState || {};
  const totalDeposits = Number(local.COMPLETED || 0);
  const pendingDeposits = OPEN_STATES.reduce((acc, st) => acc + Number(local[st] || 0), 0);
  const completedCount = counts.COMPLETED || 0;
  const totalCount = summary?.total || 0;
  const successRate = totalCount ? ((completedCount / totalCount) * 100).toFixed(1) : '0.0';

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
            value={totalCount}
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
              allowClear
              placeholder="Reference, provider or payment id"
              style={{ width: 280, borderRadius: 8, height: 40 }}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            <Select
              value={state}
              onChange={setState}
              style={{ width: 190, height: 40 }}
              options={STATES.map((v) => ({ value: v, label: v === 'ALL' ? 'All states' : v }))}
            />
          </Space>
          <Text style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 600 }}>
            {totalCount.toLocaleString()} assigned payment{totalCount === 1 ? '' : 's'}
          </Text>
        </div>
        <List
          dataSource={rows}
          loading={loading}
          pagination={pagination}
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
