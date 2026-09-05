import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Typography, Space, Card, Button, Radio, Divider, 
  Result, Spin, App, Tag, Badge, Input, Tooltip
} from 'antd';
import { 
  ShieldCheck, 
  Lock, 
  Globe, 
  Smartphone, 
  Building, 
  ArrowRight,
  Info,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import FastKeshLogo from '../components/FastKeshLogo';
import { fmt } from '@fastkesh/shared/utils.js';

const { Title, Text } = Typography;

export default function Checkout() {
  const { token } = useParams();
  const [loading, setLoading] = useState(true);
  const [txn, setTxn] = useState(null);
  const [method, setMethod] = useState('bank');
  const [step, setStep] = useState('select'); // select, instructions, processing, success
  const { message } = App.useApp();

  useEffect(() => {
    // Simulate fetching transaction by token
    setTimeout(() => {
      setTxn({
        id: 'PAY-82AF91',
        merchantName: 'Global Cloud Systems',
        usdAmount: 49.00,
        localAmount: 5880.00,
        currency: 'BDT',
        expiresAt: new Date(Date.now() + 15 * 60000),
        redirectUrl: 'https://example.com/success',
        metadata: { invoice: 'INV-2024-001' }
      });
      setLoading(false);
    }, 1500);
  }, [token]);

  const handlePay = () => {
    setStep('instructions');
  };

  const handleConfirm = () => {
    setStep('processing');
    setTimeout(() => {
      setStep('success');
      setTimeout(() => {
        if (txn?.redirectUrl) {
          window.location.href = txn.redirectUrl;
        }
      }, 3000);
    }, 2000);
  };

  if (loading) {
    return (
      <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'var(--fk-surface-2)' }}>
        <div className="fade-in" style={{ textAlign: 'center' }}>
          <Spin size="large" />
          <div style={{ marginTop: 24, fontWeight: 800, color: 'var(--fk-text-primary)', fontSize: 13, letterSpacing: '1px' }}>ESTABLISHING SECURE PROTOCOL</div>
          <div style={{ marginTop: 4, color: 'var(--fk-text-muted)', fontSize: 11, fontWeight: 500 }}>Connecting to the FastKesh Global Network...</div>
        </div>
      </div>
    );
  }

  if (step === 'success') {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff' }}>
        <div className="fade-in" style={{ textAlign: 'center', maxWidth: 400, padding: 24 }}>
           <div style={{ width: 80, height: 80, background: 'var(--fk-primary-bg)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px' }}>
              <CheckCircle2 size={40} color="var(--fk-primary)" />
           </div>
           <h2 style={{ fontSize: 28, fontWeight: 900, color: 'var(--fk-text-main)', margin: '0 0 12px', letterSpacing: '-1px' }}>Payment Complete</h2>
           <div style={{ fontSize: 15, color: 'var(--fk-text-sub)', fontWeight: 500, lineHeight: 1.6 }}>
              Your transaction was successfully verified by the FastKesh Network.<br />
              <div style={{ marginTop: 16, fontSize: 12, color: 'var(--fk-primary)', fontWeight: 800 }}>REDIRECTING TO MERCHANT...</div>
           </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--fk-surface-2)', backgroundImage: 'radial-gradient(circle, #e2e8f0 1px, transparent 1px)', backgroundSize: '32px 32px', padding: '40px 16px' }}>
      <div style={{ maxWidth: 460, margin: '0 auto' }} className="fade-in">
        
        {/* Brand Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32, padding: '0 8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <FastKeshLogo width={110} />
            <div style={{ width: 1, height: 20, background: '#cbd5e1' }}></div>
            <span style={{ fontWeight: 800, fontSize: 11, color: 'var(--fk-text-muted)', letterSpacing: '1px' }}>CHECKOUT</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--fk-primary)', fontWeight: 800, fontSize: 10, letterSpacing: '0.5px' }}>
            <ShieldCheck size={14} /> SECURE RAIL
          </div>
        </div>

        <div className="fk-card" style={{ padding: '40px', background: 'rgba(255, 255, 255, 0.98)' }}>
          
          {/* Merchant & Amount */}
          <div style={{ textAlign: 'center', marginBottom: 32 }}>
            <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--fk-text-sub)', textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: 8 }}>RECIPIENT MERCHANT</div>
            <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--fk-text-main)', letterSpacing: '-0.5px' }}>{txn?.merchantName}</div>
            
            <div style={{ marginTop: 24, padding: '24px', background: 'var(--fk-bg)', borderRadius: 20, border: '1px solid var(--fk-border)' }}>
              <div style={{ fontSize: 52, fontWeight: 900, color: 'var(--fk-text-main)', letterSpacing: '-3px', lineHeight: 1 }}>
                <span style={{ fontSize: 24, fontWeight: 800, verticalAlign: 'super', marginRight: 4 }}>$</span>
                {fmt(txn?.usdAmount)}
              </div>
              <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--fk-text-sub)', marginTop: 12, letterSpacing: '0.5px' }}>
                 EST. CONVERSION: <span style={{ color: 'var(--fk-primary)' }}>{fmt(txn?.localAmount)} {txn?.currency}</span>
              </div>
            </div>
          </div>

          {step === 'select' && (
            <div className="fade-in">
              <div style={{ fontWeight: 800, color: 'var(--fk-text-sub)', marginBottom: 16, fontSize: 10, letterSpacing: '1px' }}>PAYMENT PROTOCOL</div>
              <Radio.Group style={{ width: '100%' }} value={method} onChange={e => setMethod(e.target.value)}>
                <Space direction="vertical" style={{ width: '100%' }} size={16}>
                  <div 
                    onClick={() => setMethod('bank')}
                    style={{ 
                      padding: '20px', borderRadius: 16, border: '2px solid', 
                      borderColor: method === 'bank' ? 'var(--fk-primary)' : 'var(--fk-border)',
                      background: method === 'bank' ? 'var(--fk-primary-bg)' : '#fff',
                      cursor: 'pointer', transition: 'all 0.2s', position: 'relative'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                      <div style={{ width: 44, height: 44, background: '#fff', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--fk-border)' }}>
                        <Building size={20} color="#3b82f6" />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 900, color: 'var(--fk-text-main)', fontSize: 15 }}>Bank Transfer</div>
                        <div style={{ fontSize: 11, color: 'var(--fk-text-sub)', fontWeight: 600 }}>Swift & Global wire settlement</div>
                      </div>
                      <Radio value="bank" />
                    </div>
                  </div>

                  <div 
                    onClick={() => setMethod('mobile')}
                    style={{ 
                      padding: '20px', borderRadius: 16, border: '2px solid', 
                      borderColor: method === 'mobile' ? 'var(--fk-primary)' : 'var(--fk-border)',
                      background: method === 'mobile' ? 'var(--fk-primary-bg)' : '#fff',
                      cursor: 'pointer', transition: 'all 0.2s', position: 'relative'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                      <div style={{ width: 44, height: 44, background: '#fff', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--fk-border)' }}>
                        <Smartphone size={20} color="#8b5cf6" />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 900, color: 'var(--fk-text-main)', fontSize: 15 }}>Mobile Wallet</div>
                        <div style={{ fontSize: 11, color: 'var(--fk-text-sub)', fontWeight: 600 }}>bKash, Nagad, Rocket instant rails</div>
                      </div>
                      <Radio value="mobile" />
                    </div>
                  </div>
                </Space>
              </Radio.Group>

              <Button 
                block 
                type="primary" 
                size="large" 
                icon={<ArrowRight size={18} />}
                onClick={handlePay}
                style={{ height: 60, borderRadius: 16, marginTop: 40, fontWeight: 900, fontSize: 15, background: 'var(--fk-text-main)', border: 'none', boxShadow: '0 8px 24px rgba(15, 23, 42, 0.1)' }}
              >
                PROCEED TO SETTLEMENT
              </Button>
            </div>
          )}

          {step === 'instructions' && (
            <div className="fade-in">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
                <Button type="text" size="small" onClick={() => setStep('select')} style={{ padding: 0, color: 'var(--fk-primary)', fontWeight: 800, fontSize: 11 }}>CHANGE METHOD</Button>
                <div style={{ width: 1, height: 12, background: 'var(--fk-border)' }}></div>
                <div style={{ fontWeight: 800, color: 'var(--fk-text-sub)', fontSize: 10, letterSpacing: '1px' }}>TRANSFER DETAILS</div>
              </div>

              <div style={{ background: 'var(--fk-bg)', borderRadius: 16, padding: '24px', border: '1px dashed var(--fk-border)' }}>
                <div style={{ textAlign: 'center', marginBottom: 24 }}>
                   <div style={{ fontSize: 10, color: 'var(--fk-text-sub)', fontWeight: 800, letterSpacing: '1px' }}>TRANSFER EXACTLY</div>
                   <div style={{ fontSize: 26, fontWeight: 900, color: 'var(--fk-text-main)', letterSpacing: '-0.5px', marginTop: 4 }}>{fmt(txn?.localAmount)} {txn?.currency}</div>
                </div>
                
                <Space direction="vertical" style={{ width: '100%' }} size={20}>
                  <div style={{ background: '#fff', padding: '12px 16px', borderRadius: 12, border: '1px solid var(--fk-border)' }}>
                    <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--fk-text-sub)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>RECIPIENT ACCOUNT</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                      <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--fk-text-main)', fontFamily: 'var(--fk-font-mono)' }}>01712-345678</div>
                      <Button type="link" size="small" style={{ fontSize: 10, padding: 0, fontWeight: 800 }}>COPY</Button>
                    </div>
                  </div>
                  <div style={{ background: '#fff', padding: '12px 16px', borderRadius: 12, border: '1px solid var(--fk-border)' }}>
                    <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--fk-text-sub)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>REFERENCE (MANDATORY)</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                      <div style={{ fontSize: 16, fontWeight: 700, color: '#f59e0b', fontFamily: 'var(--fk-font-mono)' }}>FK-{token?.substring(0,6).toUpperCase()}</div>
                      <Button type="link" size="small" style={{ fontSize: 10, padding: 0, fontWeight: 800 }}>COPY</Button>
                    </div>
                  </div>
                </Space>
              </div>

              <div style={{ marginTop: 24, padding: '16px', background: 'rgba(59, 130, 246, 0.05)', borderRadius: 12, border: '1px solid rgba(59, 130, 246, 0.1)', display: 'flex', gap: 12 }}>
                <Info size={16} color="#3b82f6" style={{ flexShrink: 0, marginTop: 2 }} />
                <div style={{ fontSize: 11, color: 'var(--fk-text-secondary)', lineHeight: '1.6', fontWeight: 500 }}>
                  Complete the transfer and provide your transaction proof below. Matching with an agent node is real-time.
                </div>
              </div>

              <div style={{ marginTop: 28 }}>
                <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--fk-text-sub)', letterSpacing: '1px', marginBottom: 8, textTransform: 'uppercase' }}>TRANSACTION ID / HASH</div>
                <Input size="large" placeholder="Paste proof of payment..." style={{ height: 50, borderRadius: 12, fontSize: 14, fontFamily: 'var(--fk-font-mono)' }} />
              </div>

              <Button 
                block 
                type="primary" 
                size="large" 
                onClick={handleConfirm}
                style={{ height: 60, borderRadius: 16, marginTop: 24, fontWeight: 900, fontSize: 15, background: 'var(--fk-primary)', border: 'none', boxShadow: '0 8px 24px rgba(16, 185, 129, 0.2)' }}
              >
                I HAVE COMPLETED PAYMENT
              </Button>
            </div>
          )}

          {step === 'processing' && (
            <div style={{ padding: '60px 0', textAlign: 'center' }} className="fade-in">
              <div style={{ position: 'relative', width: 100, height: 100, margin: '0 auto 32px' }}>
                <Spin size="large" style={{ position: 'absolute', top: 20, left: 20 }} />
                <div style={{ width: 100, height: 100, borderRadius: '50%', border: '4px solid var(--fk-border)', borderTopColor: 'transparent' }} />
              </div>
              <div style={{ fontSize: 20, fontWeight: 900, color: 'var(--fk-text-main)', letterSpacing: '-0.5px' }}>Network Verification</div>
              <div style={{ fontSize: 13, color: 'var(--fk-text-sub)', marginTop: 12, fontWeight: 500 }}>Executing atomic swap and verifying node signatures...</div>
            </div>
          )}

        </div>

        <div style={{ textAlign: 'center', marginTop: 40 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, fontSize: 10, fontWeight: 800, color: 'var(--fk-text-muted)', letterSpacing: '1px' }}>
            <Lock size={12} /> MILITARY-GRADE ENCRYPTION ACTIVE
          </div>
          <div style={{ fontSize: 10, color: '#cbd5e1', marginTop: 12, fontWeight: 600 }}>
             &copy; {new Date().getFullYear()} FASTKESH GLOBAL INFRASTRUCTURE
          </div>
        </div>

      </div>
    </div>
  );
}
