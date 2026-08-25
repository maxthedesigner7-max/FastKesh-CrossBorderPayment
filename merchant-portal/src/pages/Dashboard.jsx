import React from 'react';
import { useAuth } from '../context/AuthContext';
import MerchantDashboard from './MerchantDashboard';

export default function Dashboard() {
  const { user } = useAuth();
  return <MerchantDashboard user={user} />;
}
