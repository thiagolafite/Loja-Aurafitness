import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const ALLOWED_ORIGINS = [
  'https://adoroaura.com.br',
  'https://www.adoroaura.com.br',
  'https://crm.adoroaura.com.br',
  'http://localhost:5173',
  'http://localhost:4173',
  ...(process.env.VITE_APP_URL ? [process.env.VITE_APP_URL] : []),
];

export function applyCors(req: VercelRequest, res: VercelResponse, methods = 'GET, POST, OPTIONS'): void {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', methods);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

export function getSupabaseAdmin(): SupabaseClient | null {
  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '';
  const supabaseServiceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '';

  if (!supabaseUrl || !supabaseServiceKey) {
    return null;
  }

  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function requireAdminOrCrmUser(
  req: VercelRequest,
  res: VercelResponse,
  supabaseAdmin: SupabaseClient,
  allowCrmUsers = false
): Promise<{ userId: string; email?: string } | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Não autorizado: token ausente.' });
    return null;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ error: 'Não autorizado: token inválido.' });
    return null;
  }

  const { data: userData, error: authError } = await supabaseAdmin.auth.getUser(token);
  if (authError || !userData?.user) {
    res.status(401).json({ error: 'Sessão inválida ou expirada.' });
    return null;
  }

  const user = userData.user;

  const { data: adminRow } = await supabaseAdmin
    .from('admin_users')
    .select('id')
    .eq('id', user.id)
    .maybeSingle();

  if (adminRow) {
    return { userId: user.id, email: user.email };
  }

  if (allowCrmUsers && user.email) {
    const { data: crmRow } = await supabaseAdmin
      .from('crm_users')
      .select('id, is_active')
      .eq('email', user.email.toLowerCase())
      .eq('is_active', true)
      .maybeSingle();

    if (crmRow) {
      return { userId: user.id, email: user.email };
    }
  }

  res.status(403).json({ error: 'Acesso negado: permissão insuficiente.' });
  return null;
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
