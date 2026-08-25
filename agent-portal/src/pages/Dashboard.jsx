import React from 'react';
import { useAuth } from '../context/AuthContext';
import AgentDashboard from './AgentDashboard';

export default function Dashboard() {
  const { user } = useAuth();
  return <AgentDashboard user={user} />;
}
