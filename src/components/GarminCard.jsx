import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Watch, Loader2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/use-toast';
import { useAuth } from '@/lib/AuthContext';
import { supabase } from '@/lib/supabaseClient';

async function loadGarmin(userId) {
  const [conn, day] = await Promise.all([
    supabase.from('garmin_connections').select('status, last_synced_at, last_error').eq('user_id', userId).maybeSingle(),
    supabase.from('garmin_daily').select('date, sleep_score, sleep_seconds, hrv_last_night, resting_hr, steps')
      .eq('user_id', userId).not('sleep_seconds', 'is', null).order('date', { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (conn.error) throw conn.error;
  return { connection: conn.data, latest: day.data };
}

async function callGarmin(body) {
  const { data, error } = await supabase.functions.invoke('garminSync', { body });
  if (error) {
    const detail = await error.context?.json?.().catch(() => null);
    throw new Error(detail?.error || error.message);
  }
  return data;
}

// Admin-only while the Garmin sync is being tried out.
export default function GarminCard() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [apiKey, setApiKey] = useState('');
  const [busy, setBusy] = useState(null);
  const isAdmin = user?.role === 'admin';
  const { data } = useQuery({ queryKey: ['garmin', user?.id], queryFn: () => loadGarmin(user.id), enabled: isAdmin });

  if (!isAdmin || !data) return null;
  const { connection, latest } = data;
  const needsKey = !connection || connection.status === 'needs_key';

  const run = async (action, extra) => {
    setBusy(action);
    try {
      await callGarmin({ action, ...extra });
      setApiKey('');
    } catch (err) {
      toast({ title: 'Garmin', description: err.message, variant: 'destructive' });
    } finally {
      await queryClient.invalidateQueries({ queryKey: ['garmin', user.id] });
      setBusy(null);
    }
  };

  const spinner = <Loader2 className="h-4 w-4 animate-spin" />;

  return (
    <>
      <h2 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Garmin</h2>
      <Card className="rounded-2xl border-border p-4 mb-5 space-y-3" data-testid="garmin-card">
        <div>
          <p className="text-sm font-medium flex items-center gap-1.5">
            <Watch className="h-4 w-4 text-muted-foreground" />
            {!connection ? 'Not connected' : needsKey ? 'New API key needed' : 'Connected'}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {connection?.last_error
              || (connection?.last_synced_at
                ? `Last synced ${new Date(connection.last_synced_at).toLocaleString()}`
                : 'Create a Personal API key in Garmin Connect under Settings, then paste it here.')}
          </p>
        </div>

        {connection && latest && (
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            <span className="text-muted-foreground">Sleep</span>
            <span className="text-right font-medium">{Math.floor(latest.sleep_seconds / 3600)}h {Math.round((latest.sleep_seconds % 3600) / 60)}m{latest.sleep_score != null && ` · ${latest.sleep_score}`}</span>
            <span className="text-muted-foreground">HRV</span>
            <span className="text-right font-medium">{latest.hrv_last_night != null ? `${latest.hrv_last_night} ms` : '—'}</span>
            <span className="text-muted-foreground">Resting HR</span>
            <span className="text-right font-medium">{latest.resting_hr ?? '—'}</span>
            <span className="text-muted-foreground">Steps</span>
            <span className="text-right font-medium">{latest.steps?.toLocaleString() ?? '—'}</span>
          </div>
        )}

        {needsKey && (
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); run('connect', { api_key: apiKey }); }}>
            <Input type="password" autoComplete="off" aria-label="Garmin API key" placeholder="Garmin API key" value={apiKey} onChange={(e) => setApiKey(e.target.value)} />
            <Button type="submit" disabled={!!busy || !apiKey.trim()} className="rounded-lg shrink-0 bg-brand text-brand-foreground hover:bg-brand/90">
              {busy === 'connect' ? spinner : 'Connect'}
            </Button>
          </form>
        )}

        {connection && (
          <div className="flex gap-2">
            {!needsKey && (
              <Button size="sm" variant="outline" onClick={() => run('sync')} disabled={!!busy} className="rounded-lg">
                {busy === 'sync' ? spinner : 'Sync now'}
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={() => run('disconnect')} disabled={!!busy} className="rounded-lg">
              Disconnect and delete data
            </Button>
          </div>
        )}
      </Card>
    </>
  );
}
