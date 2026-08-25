import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getDashboard } from '../api';
import AdminDashboard from './AdminDashboard';
import { Spin } from 'antd';

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDashboard()
      .then(setData)
      .catch(() => setData({ error: true }))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spin fullscreen tip="Loading Admin Platform Intelligence..." />;

  return <AdminDashboard data={data} loading={loading} user={user} />;
}
