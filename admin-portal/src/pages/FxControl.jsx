import React, { useState, useEffect, useCallback } from 'react';
import { Row, Col, Typography, Button, Tag, InputNumber, Select, Drawer, Space, App } from 'antd';
import { RefreshCw, TrendingUp, TrendingDown, Landmark, Calculator, Info, ShieldCheck, Activity, ArrowRightLeft } from 'lucide-react';
import { getFxRates, updateFxRate } from '../api';

const { Title, Text } = Typography;
const { Option } = Select;

/* ── KPI Card Component ── */
function KpiCard({ title, value, icon: Icon, iconBg, iconColor }) {
  return (
    <div className="fk-card" style={{ padding: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 600, marginBottom: 4 }}>
            {title}
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--fk-text-primary)' }}>{value}</div>
        </div>
        <div style={{ width: 44, height: 44, borderRadius: 12, background: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={22} color={iconColor} />
        </div>
      </div>
    </div>
  );
}

/* ── Currency Row Component ── */
const CurrencyRow = ({ currency, name, flag, via, base, spread, trend }) => {
  const effective = (parseFloat(base) || 0) + (parseFloat(spread) || 0);
  const spreadPct = (parseFloat(base) > 0) 
    ? ((parseFloat(spread) / parseFloat(base)) * 100).toFixed(2) 
    : '0.00';
  const isUp = trend === 'up';

  return (
    <div className="fk-card" style={{ marginBottom: 16, padding: '24px 32px' }}>
      <Row align="middle">
        <Col span={6}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span style={{ fontSize: 32 }}>{flag}</span>
            <div>
              <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--fk-text-primary)' }}>{currency}</div>
              <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', fontWeight: 500 }}>{name}</div>
              <Tag style={{ marginTop: 6, background: 'var(--fk-surface-2)', border: 'none', fontWeight: 700, fontSize: 10 }}>{via}</Tag>
            </div>
          </div>
        </Col>
        
        <Col span={13}>
          <div style={{ display: 'flex', gap: 40, borderLeft: '1px solid var(--fk-border-light)', paddingLeft: 40 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--fk-text-muted)', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 4 }}>
                <Landmark size={12} /> Base Rate
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--fk-text-primary)', marginTop: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                {parseFloat(base).toFixed(4)}
                {isUp ? <TrendingUp size={14} color="var(--fk-success)" /> : <TrendingDown size={14} color="var(--fk-danger)" />}
              </div>
            </div>
            
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--fk-text-muted)', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 4 }}>
                Spread Margin
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--fk-warning)', marginTop: 4 }}>
                {parseFloat(spread).toFixed(4)} <span style={{ fontSize: 12, fontWeight: 600, opacity: 0.6 }}>({spreadPct}%)</span>
              </div>
            </div>

            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--fk-text-muted)', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 4 }}>
                <ShieldCheck size={12} /> Effective Rate
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--fk-success)', marginTop: 4 }}>{effective.toFixed(4)}</div>
            </div>
          </div>
        </Col>

        <Col span={5} style={{ textAlign: 'right', borderLeft: '1px solid var(--fk-border-light)' }}>
           <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--fk-text-muted)', textTransform: 'uppercase' }}>$100.00 Yields</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--fk-text-primary)', marginTop: 4 }}>
                {(100 * effective).toLocaleString(undefined, {minimumFractionDigits: 2})} {currency}
              </div>
           </div>
        </Col>
      </Row>
    </div>
  );
};

export default function FxControl() {
  const { message } = App.useApp();
  const [rates, setRates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Live Converter State
  const [convertAmount, setConvertAmount] = useState(1000);
  const [targetCurrency, setTargetCurrency] = useState('BDT');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getFxRates();
      setRates(Array.isArray(res) ? res : []);
    } catch (e) {
      message.error('Failed to sync rates');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSaveSpreads = async (currency, newSpread) => {
    setSubmitting(true);
    try {
      await updateFxRate(currency, { spread: newSpread });
      message.success(`Spread for ${currency} updated successfully`);
      load(); // Refresh data
    } catch (e) {
      message.error(e.message || 'Failed to update spread');
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => { load(); }, [load]);

  // Converter Logic
  const selectedRateData = rates.find(r => r.currency === targetCurrency) || { baseRate: 110, spread: 2 };
  const baseRateNum = parseFloat(selectedRateData.baseRate) || 0;
  const spreadNum = parseFloat(selectedRateData.spread) || 0;
  const effectiveRate = baseRateNum + spreadNum;
  const convertedAmount = convertAmount * effectiveRate;
  const spreadProfit = convertAmount * spreadNum;

  return (
    <div className="fade-in">
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <Title level={2} style={{ margin: 0, fontWeight: 800, color: 'var(--fk-text-primary)', letterSpacing: '-0.02em', fontSize: 20 }}>FX & Treasury Control</Title>
          <Text style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>Global liquidity management and cross-border spread control.</Text>
        </div>
        <Space>
          <Button icon={<RefreshCw size={14} />} onClick={load} loading={loading}>Sync Market Rates</Button>
          <Button type="primary" icon={<Calculator size={14} />} onClick={() => setDrawerVisible(true)}>Adjust Spreads</Button>
        </Space>
      </div>

      {/* ── Stats Row ── */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col span={8}><KpiCard title="Active Corridors" value="1 Region (BD)" icon={Landmark} iconBg="var(--fk-success-soft)" iconColor="var(--fk-success)" /></Col>
        <Col span={8}><KpiCard title="Avg. Spread Margin" value="2.00 BDT" icon={TrendingUp} iconBg="#eff6ff" iconColor="var(--fk-info)" /></Col>
        <Col span={8}><KpiCard title="Market Data Status" value="Live: BDT/USD" icon={Activity} iconBg="#fffbeb" iconColor="var(--fk-warning)" /></Col>
      </Row>

      <Row gutter={[16, 16]}>
        {/* ── Live Preview Calculator ── */}
        <Col span={8}>
          <div className="fk-card" style={{ padding: '24px', background: '#0f172a', color: '#fff' }}>
             <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--fk-surface-2)', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 8 }}>
               <Info size={16} color="var(--fk-info)" /> Transparency Preview Tool
             </div>
             
             <div style={{ marginBottom: 16 }}>
               <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', textTransform: 'uppercase', fontWeight: 600, marginBottom: 8 }}>You Send (USD)</div>
               <InputNumber 
                 style={{ width: '100%', borderRadius: 8, fontSize: 16 }} 
                 size="large" 
                 value={convertAmount} 
                 onChange={setConvertAmount} 
                 prefix="$" 
                 min={1}
               />
             </div>

             <div style={{ display: 'flex', justifyContent: 'center', margin: '16px 0' }}>
               <div style={{ background: 'rgba(255,255,255,0.1)', padding: 8, borderRadius: '50%' }}>
                 <ArrowRightLeft size={16} color="#94a3b8" />
               </div>
             </div>

             <div style={{ marginBottom: 24 }}>
               <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', textTransform: 'uppercase', fontWeight: 600, marginBottom: 8 }}>Recipient Gets</div>
               <div style={{ display: 'flex', gap: 8 }}>
                 <InputNumber 
                   style={{ width: '100%', borderRadius: 8, fontSize: 16, background: 'rgba(255,255,255,0.05)', border: 'none', color: 'var(--fk-success)' }} 
                   size="large" 
                   value={convertedAmount.toFixed(2)} 
                   readOnly 
                 />
                 <Select value={targetCurrency} onChange={setTargetCurrency} size="large" style={{ width: 100 }}>
                   <Option value="BDT">BDT</Option>
                 </Select>
               </div>
             </div>

             <div style={{ background: 'rgba(0,0,0,0.2)', padding: '16px', borderRadius: 8 }}>
               <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--fk-text-muted)', marginBottom: 8 }}>
                 <span>Applied Exchange Rate</span>
                 <span style={{ fontWeight: 600, color: 'var(--fk-surface-2)' }}>1 USD = {effectiveRate.toFixed(4)} {targetCurrency}</span>
               </div>
               <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--fk-text-muted)' }}>
                 <span>Network Profit (Spread)</span>
                 <span style={{ fontWeight: 600, color: 'var(--fk-info)' }}>+${spreadProfit.toFixed(2)} USD</span>
               </div>
             </div>
          </div>
        </Col>

        {/* ── Rates List ── */}
        <Col span={16}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {rates.length > 0 ? rates.filter(r => r.currency === 'BDT').map(rate => {
              const meta = {
                'BDT': { flag: '🇧🇩', name: 'Bangladeshi Taka', via: 'VIA BKASH' }
              }[rate.currency] || { flag: '🏳️', name: 'Unknown Currency', via: 'GENERIC' };

              return (
                <CurrencyRow 
                  key={rate.currency}
                  currency={rate.currency} 
                  flag={meta.flag} 
                  name={meta.name} 
                  via={meta.via} 
                  base={rate.baseRate} 
                  spread={rate.spread} 
                  trend="up"
                />
              );
            }) : (
              <div className="fk-card" style={{ padding: '40px', textAlign: 'center', color: 'var(--fk-text-muted)' }}>
                No active currency corridors found.
              </div>
            )}
          </div>
        </Col>
      </Row>

      {/* ── Spread Adjustment Drawer ── */}
      <Drawer
        title={<div style={{ fontWeight: 800 }}>Adjust Network Spreads</div>}
        placement="right"
        onClose={() => setDrawerVisible(false)}
        open={drawerVisible}
        width={400}
        extra={
          <Space>
            <Button onClick={() => setDrawerVisible(false)}>Cancel</Button>
            <Button type="primary" loading={submitting} onClick={() => setDrawerVisible(false)}>Done</Button>
          </Space>
        }
      >
        <div style={{ marginBottom: 24 }}>
          <Text type="secondary">Modify the profit margin (spread) added to the base market rate for each corridor.</Text>
        </div>

        {rates.filter(r => r.currency === 'BDT').map(rate => (
          <div key={rate.currency} style={{ background: 'var(--fk-surface-2)', padding: 16, borderRadius: 12, marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div style={{ fontWeight: 700, fontSize: 14 }}>{rate.currency} Corridor</div>
              <Tag color="blue" style={{ margin: 0 }}>Base: {parseFloat(rate.baseRate).toFixed(2)}</Tag>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600, marginBottom: 4 }}>SPREAD VALUE</div>
                <InputNumber 
                  style={{ width: '100%' }}
                  value={rate.spread}
                  step={0.1}
                  precision={4}
                  onChange={(val) => handleSaveSpreads(rate.currency, val)}
                />
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 600, marginBottom: 4 }}>MARGIN</div>
                <div style={{ fontWeight: 800, color: 'var(--fk-success)' }}>
                  { (parseFloat(rate.baseRate) > 0) ? ((rate.spread / rate.baseRate) * 100).toFixed(2) : '0.00' }%
                </div>
              </div>
            </div>
          </div>
        ))}
      </Drawer>
    </div>
  );
}
