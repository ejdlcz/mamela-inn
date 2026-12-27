import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  // Only a signed-in owner gets past this point.
  const token = req.headers.get('Authorization')?.replace('Bearer ', '') ?? '';
  const { data: who } = await admin.auth.getUser(token);
  if (who.user?.app_metadata?.role !== 'owner') return reply({ error: 'Owner only.' }, 403);

  const { action, username, password, id, role } = await req.json();
  if ((action === 'create' || action === 'reset') && String(password ?? '').length < 8)
    return reply({ error: 'Use a password of at least 8 characters.' }, 400);

  if (action === 'create') {
    const name = String(username ?? '').trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,30}$/.test(name))
      return reply({ error: 'Username: 3 to 30 letters, numbers, dots or dashes.' }, 400);
    const { error } = await admin.auth.admin.createUser({
      email: `${name}@mamela-inn.local`,
      password,
      email_confirm: true,
      app_metadata: { role: role === 'owner' ? 'owner' : 'staff' },
    });
    if (error) return reply({ error: error.message }, 400);
  } else if (action === 'reset') {
    const { error } = await admin.auth.admin.updateUserById(id, { password });
    if (error) return reply({ error: error.message }, 400);
  } else if (action === 'delete') {
    if (id === who.user.id) return reply({ error: 'You cannot delete your own account.' }, 400);
    const { data } = await admin.auth.admin.getUserById(id);
    if (!['owner', 'staff'].includes(data.user?.app_metadata?.role))
      return reply({ error: 'Account not found.' }, 400);
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) return reply({ error: error.message }, 400);
  }

  const { data, error } = await admin.auth.admin.listUsers({ perPage: 200 });
  if (error) return reply({ error: error.message }, 500);
  return reply({
    accounts: data.users
      .filter((u) => ['owner', 'staff'].includes(u.app_metadata?.role))
      .map((u) => ({ id: u.id, username: u.email?.split('@')[0], role: u.app_metadata.role })),
  });
});
