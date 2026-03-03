import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { trpc } from '@/lib/trpc';

export function SettingsForm() {
  const { data: settings, isLoading } = trpc.settings.get.useQuery();

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [animationsEnabled, setAnimationsEnabled] = useState(true);
  const [wellnessEnabled, setWellnessEnabled] = useState(false);
  const [defaultXpTarget, setDefaultXpTarget] = useState(500);
  const [timezone, setTimezone] = useState('');

  useEffect(() => {
    if (settings) {
      setSoundEnabled(settings.soundEnabled);
      setAnimationsEnabled(settings.animationsEnabled);
      setWellnessEnabled(settings.wellnessEnabled);
      setDefaultXpTarget(settings.defaultXpTarget);
      setTimezone(settings.timezone);
    }
  }, [settings]);

  const utils = trpc.useUtils();
  const updateMutation = trpc.settings.update.useMutation({
    onSuccess: () => {
      toast.success('Settings saved!');
      utils.settings.get.invalidate();
    },
    onError: () => toast.error('Failed to save settings'),
  });

  function handleSave() {
    updateMutation.mutate({
      soundEnabled,
      animationsEnabled,
      wellnessEnabled,
      defaultXpTarget,
      timezone,
    });
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-40" />
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h2 className="font-heading text-2xl text-rpg-gold">Settings</h2>

      <Card className="border-rpg-border/20 p-6 space-y-4">
        <h3 className="font-heading text-lg text-rpg-gold">Preferences</h3>

        <div className="flex items-center justify-between">
          <Label htmlFor="sound">Sound Effects</Label>
          <Switch
            id="sound"
            checked={soundEnabled}
            onCheckedChange={setSoundEnabled}
          />
        </div>

        <div className="flex items-center justify-between">
          <Label htmlFor="animations">Animations</Label>
          <Switch
            id="animations"
            checked={animationsEnabled}
            onCheckedChange={setAnimationsEnabled}
          />
        </div>

        <div className="flex items-center justify-between">
          <Label htmlFor="wellness">Wellness Indicator</Label>
          <Switch
            id="wellness"
            checked={wellnessEnabled}
            onCheckedChange={setWellnessEnabled}
          />
        </div>
      </Card>

      <Card className="border-rpg-border/20 p-6 space-y-4">
        <h3 className="font-heading text-lg text-rpg-gold">Season</h3>

        <div className="space-y-2">
          <Label htmlFor="xp-target">Default XP Target</Label>
          <Input
            id="xp-target"
            type="number"
            min={10}
            max={100000}
            value={defaultXpTarget}
            onChange={(e) => setDefaultXpTarget(Number(e.target.value))}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="timezone">Timezone</Label>
          <Input
            id="timezone"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            placeholder={Intl.DateTimeFormat().resolvedOptions().timeZone}
          />
          <p className="text-xs text-rpg-parchment/40">
            Used for season start/end times (e.g. America/New_York)
          </p>
        </div>
      </Card>

      <Button
        onClick={handleSave}
        disabled={updateMutation.isPending}
        className="w-full"
      >
        {updateMutation.isPending ? 'Saving...' : 'Save Settings'}
      </Button>
    </div>
  );
}
