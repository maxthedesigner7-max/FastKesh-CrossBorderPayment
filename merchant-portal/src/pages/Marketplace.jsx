import React from 'react';
import { Row, Col, Table, Tag, Button, Card, Space, Progress, Badge } from 'antd';
import { 
  TrendingUp, 
  Globe, 
  Zap, 
  ArrowRight, 
  Target, 
  ZapOff,
  Coins,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip,
  ResponsiveContainer, Legend
} from 'recharts';

const chartData = [
  { date: '01/06', volume: 4000, conv: 240 },
  { date: '02/06', volume: 3000, conv: 198 },
  { date: '03/06', volume: 2000, conv: 150 },
  { date: '04/06', volume: 2780, conv: 210 },
  { date: '05/06', volume: 1890, conv: 120 },
  { date: '06/06', volume: 2390, conv: 180 },
  { date: '07/06', volume: 3490, conv: 290 },
  { date: '08/06', volume: 4100, conv: 310 },
  { date: '09/06', volume: 4500, conv: 350 },
  { date: '10/06', volume: 4800, conv: 380 },
];

const corridors = [
  { id: '1110', name: 'Bangladesh - bKash (Mobile)', region: 'BD', status: 'HIGH_LIQUIDITY', payout: 'USD 20', conversion: 98.2 },
  { id: '1109', name: 'Bangladesh - Nagad (Mobile)', region: 'BD', status: 'STABLE', payout: 'USD 20', conversion: 97.5 },
  { id: '1107', name: 'USDT (TRC20) Settlement', region: 'GLOBAL', status: 'INSTANT', payout: 'USD 230', conversion: 99.9 },
  { id: '1104', name: 'BTC (Lightning) Vault', region: 'GLOBAL', status: 'MAINTENANCE', payout: 'USD 170', conversion: 95.0 },
  { id: '1103', name: 'Bangladesh - Rocket', region: 'BD', status: 'STABLE', payout: 'EUR 23', conversion: 96.8 },
  { id: '1102', name: 'USDC (ERC20) Settlement', region: 'GLOBAL', status: 'INSTANT', payout: 'USD 22', conversion: 99.4 },
];

export default function Marketplace() {
  return (
    <div className="fade-in">
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 900, color: 'var(--fk-text-primary)', margin: 0 }}>Corridor Marketplace</h1>
        <p style={{ color: 'var(--fk-text-muted)', fontSize: 13 }}>Explore active network corridors and performance metrics across the FastKesh ecosystem.</p>
      </div>

      {/* ══ CHART SECTION (Replicating Image) ══ */}
      <div className="fk-card" style={{ marginBottom: 24, padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(0,184,83,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <TrendingUp size={16} color="var(--fk-primary)" />
            </div>
            <span style={{ fontWeight: 800, fontSize: 14 }}>Network Performance (Last 10 Days)</span>
          </div>
          <Badge status="processing" color="var(--fk-primary)" text="Live Feed" />
        </div>
        
        <div style={{ height: 300, width: '100%' }}>
          <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="colorVol" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--fk-primary)" stopOpacity={0.1}/>
                  <stop offset="95%" stopColor="var(--fk-primary)" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <RTooltip 
                contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}
                itemStyle={{ fontSize: 12, fontWeight: 700 }}
              />
              <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ fontSize: 11, fontWeight: 700, paddingBottom: 20 }} />
              <Area type="monotone" name="Transaction Volume" dataKey="volume" stroke="var(--fk-primary)" strokeWidth={3} fillOpacity={1} fill="url(#colorVol)" />
              <Area type="monotone" name="Conversion Ratio" dataKey="conv" stroke="#3b82f6" strokeWidth={3} fill="transparent" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <Row gutter={[24, 24]}>
        {/* ══ NEW CORRIDORS (Left Column) ══ */}
        <Col xs={24} lg={12}>
          <div className="fk-card" style={{ height: '100%' }}>
            <div style={{ padding: '20px', borderBottom: '1px solid var(--fk-border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 800, fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.5px' }}>New Corridor Opportunities</span>
              <Button type="link" size="small" icon={<ChevronRight size={14} />}>Explore All</Button>
            </div>
            <div style={{ padding: '0' }}>
              <List
                dataSource={corridors}
                renderItem={item => (
                  <div key={item.id} style={{ 
                    padding: '16px 20px', 
                    borderBottom: '1px solid #f8fafc', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    transition: 'background 0.2s'
                  }} className="hover-bg">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                      <div style={{ width: 40, height: 40, borderRadius: 10, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {item.region === 'BD' ? <Globe size={18} color="#00b853" /> : <Coins size={18} color="#3b82f6" />}
                      </div>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--fk-text-primary)' }}>({item.id}) {item.name}</div>
                        <div style={{ fontSize: 11, color: 'var(--fk-text-muted)' }}>{item.region} • {item.status}</div>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 14, fontWeight: 900, color: 'var(--fk-text-primary)' }}>{item.payout}</div>
                      <div style={{ fontSize: 10, color: '#10b981', fontWeight: 700 }}>MIN. SETTLEMENT</div>
                    </div>
                  </div>
                )}
              />
            </div>
          </div>
        </Col>

        {/* ══ TOP PERFORMANCE (Right Column) ══ */}
        <Col xs={24} lg={12}>
          <div className="fk-card" style={{ height: '100%' }}>
            <div style={{ padding: '20px', borderBottom: '1px solid var(--fk-border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 800, fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.5px' }}>TOP Performance Index</span>
              <Badge count="LIVE" style={{ backgroundColor: '#00b853' }} />
            </div>
            <div style={{ padding: '20px' }}>
              {corridors.slice(0, 4).map(item => (
                <div key={item.id} style={{ marginBottom: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <ShieldCheck size={14} color="var(--fk-primary)" />
                      <span style={{ fontSize: 12, fontWeight: 700 }}>{item.name}</span>
                    </div>
                    <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--fk-primary)' }}>{item.conversion}% Success</span>
                  </div>
                  <Progress 
                    percent={item.conversion} 
                    showInfo={false} 
                    strokeColor={{ '0%': '#00b853', '100%': '#22c55e' }}
                    trailColor="#f1f5f9"
                    size={6}
                  />
                </div>
              ))}
              
              <div style={{ marginTop: 24, padding: '20px', background: 'var(--fk-surface-2)', borderRadius: 12, border: '1px dashed var(--fk-border)' }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 10px rgba(0,0,0,0.05)' }}>
                    <Zap size={16} color="#f59e0b" />
                  </div>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 800 }}>Optimization Suggestion</div>
                    <div style={{ fontSize: 11, color: 'var(--fk-text-muted)' }}>Switch to USDT settlement to increase efficiency by 4.2%</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Col>
      </Row>

      <style dangerouslySetInnerHTML={{ __html: `
        .hover-bg:hover {
          background: #f8fafc;
        }
      `}} />
    </div>
  );
}

// Dummy List component for simplicity
function List({ dataSource, renderItem }) {
  return (
    <div className="fk-list">
      {dataSource.map(renderItem)}
    </div>
  );
}
