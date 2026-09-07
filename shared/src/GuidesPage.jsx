import React from 'react';
import { Row, Col } from 'antd';
import { ArrowUpRight, BookOpen } from 'lucide-react';
import { docUrl } from './links.js';

/**
 * A thin in-portal "Guides" page: link cards to the full guides on the public
 * site, plus a short role-specific quick reference. Each portal's
 * pages/Documentation.jsx is a config wrapper around this.
 *
 * @param {object}   props
 * @param {string}   props.subtitle
 * @param {Array<{title:string, desc:string, slug:string, hash?:string, icon?:Function}>} props.cards
 * @param {Array<{term:string, detail:string}>} [props.quickRef]
 * @param {string}   [props.note]
 * @param {string}   [props.supportEmail]
 */
export default function GuidesPage({ subtitle, cards = [], quickRef = [], note, supportEmail }) {
  return (
    <div className="fade-in" style={{ maxWidth: 960 }}>
      <h1 className="fk-page-title" style={{ marginBottom: 4 }}>Guides</h1>
      {subtitle && (
        <p style={{ fontSize: 13, color: 'var(--fk-text-muted)', margin: '0 0 24px' }}>{subtitle}</p>
      )}

      <Row gutter={[16, 16]}>
        {cards.map((c) => {
          const Icon = c.icon || BookOpen;
          return (
            <Col xs={24} sm={12} lg={8} key={c.slug + (c.hash || '')}>
              <a
                href={docUrl(c.slug, c.hash)}
                target="_blank"
                rel="noreferrer"
                className="fk-card"
                style={{ display: 'block', height: '100%', padding: 18, textDecoration: 'none' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <span
                    style={{
                      width: 34, height: 34, borderRadius: 9,
                      background: 'var(--fk-primary-bg)', color: 'var(--fk-primary)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                  >
                    <Icon size={17} />
                  </span>
                  <ArrowUpRight size={15} style={{ color: 'var(--fk-text-muted)' }} />
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--fk-text-primary)' }}>{c.title}</div>
                <div style={{ fontSize: 12, color: 'var(--fk-text-muted)', marginTop: 4, lineHeight: 1.55 }}>{c.desc}</div>
              </a>
            </Col>
          );
        })}
      </Row>

      {quickRef.length > 0 && (
        <div className="fk-card" style={{ padding: 20, marginTop: 24 }}>
          <div className="fk-card-title" style={{ fontSize: 13, marginBottom: 16 }}>Quick reference</div>
          <div style={{ display: 'grid', gap: 16 }}>
            {quickRef.map((q) => (
              <div key={q.term}>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--fk-text-primary)' }}>{q.term}</div>
                <div style={{ fontSize: 12.5, color: 'var(--fk-text-secondary)', marginTop: 3, lineHeight: 1.6 }}>{q.detail}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {note && <p style={{ fontSize: 12, color: 'var(--fk-text-muted)', marginTop: 16 }}>{note}</p>}

      {supportEmail && (
        <p
          style={{
            fontSize: 12.5, color: 'var(--fk-text-muted)',
            marginTop: 28, paddingTop: 16, borderTop: '1px solid var(--fk-border)',
          }}
        >
          Need help with something specific? Email{' '}
          <a href={`mailto:${supportEmail}`}>{supportEmail}</a>.
        </p>
      )}
    </div>
  );
}
