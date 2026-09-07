import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getDashboard } from '../api';
import AdminDashboard from './AdminDashboard';
import { Spin } from 'antd';

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    return getDashboard()
      .then(setData)
      .catch(() => setData({ error: true }))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return <Spin fullscreen tip="Loading platform metrics…" />;

  return <AdminDashboard data={data} loading={loading} user={user} onRefresh={load} />;
}
