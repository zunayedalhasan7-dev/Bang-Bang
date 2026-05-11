import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, Gamepad2, Volume2, Palette, Globe, Bot, 
  User, List, Trophy, HelpCircle, Bell, 
  Smartphone, MonitorPlay, Zap, Shield, Cloud, LogOut
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { playSound } from '@/lib/sound';

interface SettingsScreenProps {
  onClose: () => void;
}

type Tab = 'GAMEPLAY' | 'AUDIO' | 'VISUAL' | 'MULTIPLAYER' | 'AI' | 'ACCOUNT' | 'EXTRA';

const TABS: { id: Tab; label: string; icon: any }[] = [
  { id: 'GAMEPLAY', label: 'Gameplay', icon: Gamepad2 },
  { id: 'AUDIO', label: 'Audio', icon: Volume2 },
  { id: 'VISUAL', label: 'Visual', icon: Palette },
  { id: 'MULTIPLAYER', label: 'Multiplayer', icon: Globe },
  { id: 'AI', label: 'AI Settings', icon: Bot },
  { id: 'ACCOUNT', label: 'Account', icon: User },
  { id: 'EXTRA', label: 'Extra', icon: List },
];

export function SettingsScreen({ onClose }: SettingsScreenProps) {
  const [activeTab, setActiveTab] = useState<Tab>('GAMEPLAY');

  const [settings, setSettings] = useState({
    // Gameplay
    matchTimer: 'Normal',
    autoShuffle: true,
    manualEdit: true,
    turnSpeed: 15,
    animationIntensity: 100,
    
    // Audio
    masterVol: 80,
    musicVol: 60,
    sfxVol: 100,
    voiceChat: false,
    haptic: true,

    // Visual
    theme: 'Dark Neon',
    glowEffects: true,
    motionEffects: true,
    fpsMode: '60',
    batterySaver: false,

    // Multiplayer
    privateRoom: false,
    allowInvites: true,
    networkOpt: 'Auto',

    // AI
    aiDifficulty: 'Medium',
    aiReaction: 'Normal',

    // Account
    cloudSave: true,
    
    // Extra
    rankVisibility: 'Public',
  });

  const updateSetting = (key: string, value: any) => {
    playSound('tap');
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const Toggle = ({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) => (
    <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/10">
      <span className="font-display font-bold text-white">{label}</span>
      <button 
        onClick={() => onChange(!value)}
        className={`relative w-14 h-8 rounded-full transition-colors duration-300 ${value ? 'bg-primary' : 'bg-white/20'}`}
      >
        <motion.div 
          initial={false}
          animate={{ x: value ? 24 : 4 }}
          className="absolute top-1 left-0 w-6 h-6 bg-white rounded-full shadow-sm"
        />
      </button>
    </div>
  );

  const Slider = ({ label, value, min = 0, max = 100, onChange }: { label: string; value: number; min?: number; max?: number; onChange: (v: number) => void }) => (
    <div className="flex flex-col gap-3 p-4 bg-white/5 rounded-2xl border border-white/10">
      <div className="flex items-center justify-between">
        <span className="font-display font-bold text-white">{label}</span>
        <span className="text-white/50 font-bold bg-white/5 px-3 py-1 rounded-full text-sm">{value}</span>
      </div>
      <input 
        type="range" 
        min={min} 
        max={max} 
        value={value} 
        onChange={e => onChange(Number(e.target.value))}
        className="w-full h-2 bg-white/20 rounded-full appearance-none outline-none accent-primary"
      />
    </div>
  );

  const Segment = ({ label, options, value, onChange }: { label: string; options: string[]; value: string; onChange: (v: string) => void }) => (
    <div className="flex flex-col gap-3 p-4 bg-white/5 rounded-2xl border border-white/10">
      <span className="font-display font-bold text-white">{label}</span>
      <div className="flex bg-white/10 rounded-xl p-1">
        {options.map(opt => (
          <button
            key={opt}
            onClick={() => onChange(opt)}
            className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all ${value === opt ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-white/50 hover:text-white/80'}`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'GAMEPLAY':
        return (
          <div className="space-y-4">
            <Toggle label="Auto Shuffle Board" value={settings.autoShuffle} onChange={v => updateSetting('autoShuffle', v)} />
            <Toggle label="Manual Board Edit" value={settings.manualEdit} onChange={v => updateSetting('manualEdit', v)} />
            <Segment label="Match Timer" options={['Fast', 'Normal', 'Epic']} value={settings.matchTimer} onChange={v => updateSetting('matchTimer', v)} />
            <Slider label="Turn Speed (Seconds)" min={5} max={30} value={settings.turnSpeed} onChange={v => updateSetting('turnSpeed', v)} />
            <Slider label="Bang Animation Intensity" value={settings.animationIntensity} onChange={v => updateSetting('animationIntensity', v)} />
          </div>
        );
      case 'AUDIO':
        return (
          <div className="space-y-4">
            <Slider label="Master Volume" value={settings.masterVol} onChange={v => updateSetting('masterVol', v)} />
            <Slider label="Music Volume" value={settings.musicVol} onChange={v => updateSetting('musicVol', v)} />
            <Slider label="SFX Volume" value={settings.sfxVol} onChange={v => updateSetting('sfxVol', v)} />
            <Toggle label="Voice Chat (Proximity)" value={settings.voiceChat} onChange={v => updateSetting('voiceChat', v)} />
            <Toggle label="Vibration & Haptics" value={settings.haptic} onChange={v => updateSetting('haptic', v)} />
          </div>
        );
      case 'VISUAL':
        return (
          <div className="space-y-4">
            <Segment label="Color Theme" options={['Dark Neon', 'Light Glow', 'Retro']} value={settings.theme} onChange={v => updateSetting('theme', v)} />
            <Toggle label="Glow Effects" value={settings.glowEffects} onChange={v => updateSetting('glowEffects', v)} />
            <Toggle label="Motion Effects / Blur" value={settings.motionEffects} onChange={v => updateSetting('motionEffects', v)} />
            <Segment label="Target Framerate" options={['30 FPS', '60 FPS', '120 FPS']} value={settings.fpsMode} onChange={v => updateSetting('fpsMode', v)} />
            <Toggle label="Battery Saver Mode" value={settings.batterySaver} onChange={v => updateSetting('batterySaver', v)} />
          </div>
        );
      case 'MULTIPLAYER':
        return (
          <div className="space-y-4">
            <Toggle label="Auto-Accept Invites" value={settings.allowInvites} onChange={v => updateSetting('allowInvites', v)} />
            <Segment label="Network Optimization" options={['Low Data', 'Auto', 'Performance']} value={settings.networkOpt} onChange={v => updateSetting('networkOpt', v)} />
            <Button variant="secondary" className="w-full flex justify-between items-center bg-white/5 hover:bg-white/10 p-4 h-auto border-white/10 rounded-2xl">
              <span className="font-display">Block Player List</span>
              <Shield className="w-5 h-5 text-white/50" />
            </Button>
          </div>
        );
      case 'AI':
        return (
          <div className="space-y-4">
            <Segment label="AI Difficulty" options={['Easy', 'Medium', 'Hard', 'Expert']} value={settings.aiDifficulty} onChange={v => updateSetting('aiDifficulty', v)} />
            <Segment label="AI Reaction Speed" options={['Slow', 'Normal', 'Ninja']} value={settings.aiReaction} onChange={v => updateSetting('aiReaction', v)} />
          </div>
        );
      case 'ACCOUNT':
        return (
          <div className="space-y-4">
            <div className="p-4 bg-primary/10 rounded-2xl border border-primary/20 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center font-black text-xl">P1</div>
                <div>
                  <div className="font-bold text-white font-display">Player One</div>
                  <div className="text-white/50 text-xs">Google Play Games</div>
                </div>
              </div>
              <Button size="sm" variant="secondary" className="text-xs">EDIT</Button>
            </div>
            
            <Toggle label="Cloud Save Sync" value={settings.cloudSave} onChange={v => updateSetting('cloudSave', v)} />
            
            <Button variant="ghost" className="w-full border border-red-500/50 text-red-400 hover:bg-red-500/10">
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </div>
        );
      case 'EXTRA':
        return (
          <div className="space-y-4">
            <Segment label="Rank Visibility" options={['Public', 'Friends Only', 'Hidden']} value={settings.rankVisibility} onChange={v => updateSetting('rankVisibility', v)} />
            
            <Button variant="secondary" className="w-full flex justify-between items-center bg-white/5 hover:bg-white/10 p-4 h-auto border-white/10 rounded-2xl">
              <span className="font-display">Match History</span>
              <List className="w-5 h-5 text-white/50" />
            </Button>

            <Button variant="secondary" className="w-full flex justify-between items-center bg-white/5 hover:bg-white/10 p-4 h-auto border-white/10 rounded-2xl">
              <span className="font-display">Help & Tutorial</span>
              <HelpCircle className="w-5 h-5 text-white/50" />
            </Button>
          </div>
        );
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 50 }}
      className="fixed inset-0 z-50 bg-background/95 backdrop-blur-xl flex flex-col"
    >
      <div className="px-6 py-6 flex items-center justify-between border-b border-white/10">
        <h1 className="text-3xl font-display font-black text-white italic tracking-tighter drop-shadow-md">
          SETTINGS
        </h1>
        <Button variant="ghost" size="sm" onClick={() => { playSound('tap'); onClose(); }} className="rounded-full bg-white/10 hover:bg-white/20 p-2">
          <X className="w-6 h-6" />
        </Button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar for Desktop / Top bar for mobile */}
        <div className="w-32 md:w-64 border-r border-white/10 flex flex-col p-4 gap-2 overflow-y-auto no-scrollbar hidden md:flex">
          {TABS.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => { playSound('tap'); setActiveTab(tab.id); }}
                className={`flex items-center gap-3 p-3 rounded-xl transition-all font-display font-bold text-left ${isActive ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-white/50 hover:bg-white/5 hover:text-white'}`}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Mobile Tabs */}
        <div className="md:hidden absolute top-[88px] left-0 right-0 border-b border-white/10 bg-background z-10 overflow-x-auto flex gap-2 p-4 no-scrollbar">
          {TABS.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => { playSound('tap'); setActiveTab(tab.id); }}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all whitespace-nowrap font-display font-bold text-sm ${isActive ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-white/5 text-white/50 hover:bg-white/10'}`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 mt-16 md:mt-0 no-scrollbar">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              className="max-w-2xl mx-auto pb-safe"
            >
              <h2 className="text-2xl font-display font-black text-white mb-6 flex items-center gap-3">
                {(() => {
                  const Icon = TABS.find(t => t.id === activeTab)?.icon || Gamepad2;
                  return <Icon className="w-6 h-6 text-primary" />;
                })()}
                {TABS.find(t => t.id === activeTab)?.label}
              </h2>
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}
