import React, { useState, useEffect } from 'react';
import { 
  Card, 
  Row, 
  Col, 
  Statistic, 
  Spin, 
  Typography, 
  Segmented, 
  Space, 
  Badge,
  Empty,
  App
} from 'antd';
import { 
  TrendingUp, 
  BarChart3, 
  PieChart as PieIcon, 
  Clock, 
  Globe, 
  Zap, 
  ArrowUpRight, 
  Layers,
  Activity
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar
} from 'recharts';
import { getAnalytics } from '../api';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

const COLORS = ['#10b981', '#6366f1', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function Insights() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('30D');
  const { message } = App.useApp();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await getAnalytics();
      setData(res);
    } catch (error) {
      message.error('Failed to load terminal analytics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return (
    <div style={{ height: '80vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <Spin size="large" />
      <Text style={{ marginTop: 24, color: 'var(--fk-text-muted)', fontWeight: 800, letterSpacing: '2px' }}>CRUNCHING DATA NODES...</Text>
    </div>
  );

  if (!data) return <Empty description="No analytics data available" />;

  // Format Volume Trends for Recharts
  const volumeData = Object.entries(data?.volumeTrends || {})
    .map(([date, amount]) => ({ date: dayjs(date).format('MMM DD'), amount }))
    .sort((a, b) => dayjs(a.date).unix() - dayjs(b.date).unix());

  if (volumeData.length === 0) {
    volumeData.push({ date: dayjs().format('MMM DD'), amount: 0 });
  }

  // Format Corridor Data
  const corridorData = Object.entries(data?.corridorDist || {})
    .map(([name, value]) => ({ name, value }));

  // Format Status Data
  const statusData = Object.entries(data?.statusCounts || {})
    .map(([name, value]) => ({ name, value }));

  return (
    <div className="fade-in" style={{ paddingBottom: 40 }}>
      
      {/* Header */}
      <div style={{ marginBottom: 32, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 className="fk-page-title" style={{ margin: 0 }}>Terminal Insights</h2>
          <div style={{ fontSize: 13, color: 'var(--fk-text-muted)', fontWeight: 500 }}>Advanced throughput analytics and corridor performance</div>
        </div>
        <Segmented 
          options={['7D', '30D', '90D', 'ALL']} 
          value={timeRange} 
          onChange={setTimeRange}
          style={{ padding: 4, borderRadius: 10, fontWeight: 700 }}
        />
      </div>

      {/* Top Stats */}
      <Row gutter={[24, 24]} style={{ marginBottom: 32 }}>
        <Col xs={24} sm={12} lg={6}>
          <div className="fk-card" style={{ padding: '24px' }}>
            <Statistic 
              title={<Space><TrendingUp size={14} color="var(--fk-primary)" /> <span style={{ fontWeight: 800, fontSize: 11, color: 'var(--fk-text-muted)', textTransform: 'uppercase' }}>Total Operational Volume</span></Space>}
              value={data.totalVolume}
              precision={2}
              prefix="৳"
              valueStyle={{ fontWeight: 900, color: 'var(--fk-text-main)', letterSpacing: '-1px' }}
            />
            <div style={{ marginTop: 12, fontSize: 12, color: '#10b981', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
              <ArrowUpRight size={14} /> +12.5% vs last month
            </div>
          </div>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <div className="fk-card" style={{ padding: '24px' }}>
            <Statistic 
              title={<Space><Clock size={14} color="#6366f1" /> <span style={{ fontWeight: 800, fontSize: 11, color: 'var(--fk-text-muted)', textTransform: 'uppercase' }}>Avg Settlement</span></Space>}
              value={data.avgSettlementTime}
              suffix="MIN"
              valueStyle={{ fontWeight: 900, color: 'var(--fk-text-main)', letterSpacing: '-1px' }}
            />
            <div style={{ marginTop: 12, fontSize: 12, color: '#6366f1', fontWeight: 700 }}>
               Real-time network speed
            </div>
          </div>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <div className="fk-card" style={{ padding: '24px' }}>
            <Statistic 
              title={<Space><Globe size={14} color="#f59e0b" /> <span style={{ fontWeight: 800, fontSize: 11, color: 'var(--fk-text-muted)', textTransform: 'uppercase' }}>Active Corridors</span></Space>}
              value={corridorData.length}
              valueStyle={{ fontWeight: 900, color: 'var(--fk-text-main)', letterSpacing: '-1px' }}
            />
            <div style={{ marginTop: 12, fontSize: 12, color: '#f59e0b', fontWeight: 700 }}>
               Across {corridorData.length} countries
            </div>
          </div>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <div className="fk-card" style={{ padding: '24px' }}>
            <Statistic 
              title={<Space><Zap size={14} color="#ec4899" /> <span style={{ fontWeight: 800, fontSize: 11, color: 'var(--fk-text-muted)', textTransform: 'uppercase' }}>Success Rate</span></Space>}
              value={98.2}
              suffix="%"
              valueStyle={{ fontWeight: 900, color: 'var(--fk-text-main)', letterSpacing: '-1px' }}
            />
            <div style={{ marginTop: 12, fontSize: 12, color: '#ec4899', fontWeight: 700 }}>
               High-performance rails
            </div>
          </div>
        </Col>
      </Row>

      <Row gutter={[24, 24]}>
        {/* Main Chart: Volume Trends */}
        <Col xs={24} lg={16}>
          <div className="fk-card" style={{ padding: '32px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
              <Space size={12}>
                 <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(16, 185, 129, 0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <BarChart3 size={18} color="var(--fk-primary)" />
                 </div>
                 <div>
                    <div style={{ fontSize: 13, fontWeight: 900, color: 'var(--fk-text-main)' }}>Volume Velocity</div>
                    <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 500 }}>BDT throughput over the last 30 intervals</div>
                 </div>
              </Space>
            </div>
            
            <div style={{ height: 320, width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={volumeData}>
                  <defs>
                    <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--fk-primary)" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="var(--fk-primary)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis 
                    dataKey="date" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 600 }}
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 600 }}
                  />
                  <Tooltip 
                    contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.05)', fontWeight: 700 }} 
                  />
                  <Area 
                    type="monotone" 
                    dataKey="amount" 
                    stroke="var(--fk-primary)" 
                    strokeWidth={3}
                    fillOpacity={1} 
                    fill="url(#colorAmount)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Col>

        {/* Corridor Distribution */}
        <Col xs={24} lg={8}>
          <div className="fk-card" style={{ padding: '32px', height: '100%' }}>
            <div style={{ marginBottom: 32 }}>
               <div style={{ fontSize: 13, fontWeight: 900, color: 'var(--fk-text-main)' }}>Corridor Split</div>
               <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 500 }}>Liquidity distribution by target asset</div>
            </div>

            <div style={{ height: 260 }}>
               <ResponsiveContainer width="100%" height="100%">
                 <PieChart>
                    <Pie
                      data={corridorData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {corridorData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.05)', fontWeight: 700 }}
                    />
                 </PieChart>
               </ResponsiveContainer>
            </div>

            <div style={{ marginTop: 24 }}>
               {corridorData.map((item, index) => (
                 <div key={item.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <Space size={8}>
                       <div style={{ width: 8, height: 8, borderRadius: '50%', background: COLORS[index % COLORS.length] }}></div>
                       <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--fk-text-secondary)' }}>{item.name}</span>
                    </Space>
                    <span style={{ fontSize: 12, fontWeight: 900, color: 'var(--fk-text-main)' }}>৳{item.value.toLocaleString()}</span>
                 </div>
               ))}
            </div>
          </div>
        </Col>
      </Row>

      <Row gutter={[24, 24]} style={{ marginTop: 24 }}>
         {/* Status Breakdown */}
         <Col xs={24} lg={12}>
            <div className="fk-card" style={{ padding: '32px' }}>
               <div style={{ marginBottom: 32 }}>
                  <div style={{ fontSize: 13, fontWeight: 900, color: 'var(--fk-text-main)' }}>Health Matrix</div>
                  <div style={{ fontSize: 11, color: 'var(--fk-text-muted)', fontWeight: 500 }}>Transaction state density across the network</div>
               </div>
               <div style={{ height: 240 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={statusData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                      <XAxis type="number" hide />
                      <YAxis 
                        dataKey="name" 
                        type="category" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fontSize: 11, fill: '#475569', fontWeight: 800 }}
                        width={100}
                      />
                      <Tooltip />
                      <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={20}>
                        {statusData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.name === 'COMPLETED' ? '#10b981' : '#cbd5e1'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
               </div>
            </div>
         </Col>

         {/* Network Health Card */}
         <Col xs={24} lg={12}>
            <div className="fk-card" style={{ padding: '32px', background: '#0f172a', border: 'none' }}>
               <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
                  <Space size={12}>
                     <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(255, 255, 255, 0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Activity size={18} color="var(--fk-primary)" />
                     </div>
                     <span style={{ color: '#fff', fontSize: 13, fontWeight: 900 }}>Operational Status</span>
                  </Space>
                  <Badge status="processing" text={<span style={{ color: '#10b981', fontWeight: 800, fontSize: 11 }}>ALL SYSTEMS NOMINAL</span>} />
               </div>

               <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                  {[
                    { label: 'API LATENCY', value: '42ms', color: '#10b981' },
                    { label: 'SETTLEMENT NODES', value: '14 ACTIVE', color: '#10b981' },
                    { label: 'LEDGER SYNC', value: 'REAL-TIME', color: '#6366f1' },
                    { label: 'ERROR RATE', value: '0.04%', color: '#10b981' }
                  ].map(item => (
                    <div key={item.label} style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '20px', borderRadius: 16, border: '1px solid rgba(255, 255, 255, 0.05)' }}>
                       <div style={{ fontSize: 9, color: 'var(--fk-text-muted)', fontWeight: 900, marginBottom: 8, letterSpacing: '1px' }}>{item.label}</div>
                       <div style={{ fontSize: 15, color: '#fff', fontWeight: 900 }}>{item.value}</div>
                    </div>
                  ))}
               </div>
               
               <div style={{ marginTop: 32, textAlign: 'center' }}>
                  <Text style={{ fontSize: 11, color: 'var(--fk-text-secondary)', fontWeight: 600 }}>FastKesh Global Settlement Infrastructure &copy; 2026</Text>
               </div>
            </div>
         </Col>
      </Row>
    </div>
  );
}
