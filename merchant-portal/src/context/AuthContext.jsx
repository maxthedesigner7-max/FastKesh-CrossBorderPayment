import { createAuthContext } from '@fastkesh/shared/AuthContext.jsx';
import { getMe } from '../api';

export const { AuthProvider, useAuth } = createAuthContext('fk_merchant_token', getMe);
