'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import {
  RiSearchEyeLine, RiFlashlightLine, RiCheckDoubleLine, RiTimeLine,
  RiArrowRightLine, RiDeleteBinLine, RiHistoryLine,
  RiMailLine, RiPhoneLine, RiGlobalLine, RiBuilding2Line,
  RiSaveLine, RiCheckLine
} from 'react-icons/ri';

// ------- Types -------

interface HistoryEntry {
  id: string;
  type: 'issue_resolver' | 'action_executor';
  timestamp: string;
  summary: string;
  status: string;
  result?: any;
}

interface CompanyProfile {
  businessName: string;
  industry: string;
  description: string;
  email: string;
  phone: string;
  website: string;
  smtpHost: string;
  smtpPort: string;
  smtpUser: string;
  smtpPass: string;
  smsProvider: string;
  smsApiKey: string;
  whatsappNumber: string;
  whatsappApiKey: string;
  language: string;
}

interface DashboardViewProps {
  activePage: string;
  onNavigate: (page: string) => void;
  history: HistoryEntry[];
  onClearHistory: () => void;
}

// ------- Dashboard -------

function DashboardContent({ onNavigate, history }: { onNavigate: (page: string) => void; history: HistoryEntry[] }) {
  const [showSample, setShowSample] = useState(false);

  const sampleHistory: HistoryEntry[] = [
    { id: 's1', type: 'issue_resolver', timestamp: new Date(Date.now() - 3600000).toISOString(), summary: 'Customer churn analysis for Q4 - identified 3 high-risk segments', status: 'completed', result: null },
    { id: 's2', type: 'action_executor', timestamp: new Date(Date.now() - 7200000).toISOString(), summary: 'Sent 150 personalized follow-up emails to lapsed customers', status: 'completed', result: null },
    { id: 's3', type: 'issue_resolver', timestamp: new Date(Date.now() - 86400000).toISOString(), summary: 'Supply chain bottleneck investigation - 4 action items identified', status: 'completed', result: null },
  ];

  const displayHistory = showSample ? sampleHistory : history;
  const totalIssues = displayHistory.filter(h => h.type === 'issue_resolver').length;
  const totalActions = displayHistory.filter(h => h.type === 'action_executor').length;
  const completedCount = displayHistory.filter(h => h.status === 'completed').length;
  const successRate = displayHistory.length > 0 ? Math.round((completedCount / displayHistory.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-foreground">Welcome to BizAgent AI</h2>
          <p className="text-sm text-muted-foreground mt-1">Your autonomous business assistant - analyze, plan, execute, and verify.</p>
        </div>
        <div className="flex items-center gap-2">
          <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground">Sample Data</Label>
          <Switch id="sample-toggle" checked={showSample} onCheckedChange={setShowSample} />
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <RiSearchEyeLine className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-semibold text-foreground">{totalIssues}</p>
                <p className="text-xs text-muted-foreground">Issues Resolved</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
                <RiFlashlightLine className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-semibold text-foreground">{totalActions}</p>
                <p className="text-xs text-muted-foreground">Actions Executed</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                <RiCheckDoubleLine className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-2xl font-semibold text-foreground">{successRate}%</p>
                <p className="text-xs text-muted-foreground">Success Rate</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Two main cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md hover:shadow-lg hover:scale-[1.01] transition-all duration-300 cursor-pointer group" onClick={() => onNavigate('issue-resolver')}>
          <CardContent className="p-6">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
              <RiSearchEyeLine className="w-6 h-6 text-primary" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Issue Resolver</h3>
            <p className="text-sm text-muted-foreground mb-4 leading-relaxed">Describe a business problem and let AI analyze, plan, execute, and verify the solution through a 4-stage pipeline.</p>
            <div className="flex items-center gap-1.5 text-primary text-sm font-medium">
              <span>Get Started</span>
              <RiArrowRightLine className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
            <div className="flex gap-1.5 mt-3">
              <Badge variant="secondary" className="text-[10px]">Planner</Badge>
              <Badge variant="secondary" className="text-[10px]">Analyst</Badge>
              <Badge variant="secondary" className="text-[10px]">Executor</Badge>
              <Badge variant="secondary" className="text-[10px]">Critic</Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md hover:shadow-lg hover:scale-[1.01] transition-all duration-300 cursor-pointer group" onClick={() => onNavigate('action-executor')}>
          <CardContent className="p-6">
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center mb-4 group-hover:bg-amber-500/20 transition-colors">
              <RiFlashlightLine className="w-6 h-6 text-amber-600" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Action Executor</h3>
            <p className="text-sm text-muted-foreground mb-4 leading-relaxed">Give direct instructions and AI will execute them immediately with verification through a streamlined 2-stage pipeline.</p>
            <div className="flex items-center gap-1.5 text-amber-600 text-sm font-medium">
              <span>Get Started</span>
              <RiArrowRightLine className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
            <div className="flex gap-1.5 mt-3">
              <Badge variant="secondary" className="text-[10px]">Executor</Badge>
              <Badge variant="secondary" className="text-[10px]">Critic</Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      {displayHistory.length > 0 && (
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {displayHistory.slice(0, 5).map((entry) => (
                <div key={entry.id} className="flex items-center gap-3 p-3 rounded-xl bg-secondary/50">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${entry.type === 'issue_resolver' ? 'bg-primary/10' : 'bg-amber-500/10'}`}>
                    {entry.type === 'issue_resolver' ? <RiSearchEyeLine className="w-4 h-4 text-primary" /> : <RiFlashlightLine className="w-4 h-4 text-amber-600" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground truncate">{entry.summary}</p>
                    <p className="text-[11px] text-muted-foreground">{new Date(entry.timestamp).toLocaleString()}</p>
                  </div>
                  <Badge variant={entry.status === 'completed' ? 'default' : 'destructive'} className="text-[10px] flex-shrink-0">
                    {entry.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ------- History -------

function HistoryContent({ history, onClearHistory }: { history: HistoryEntry[]; onClearHistory: () => void }) {
  const [filter, setFilter] = useState('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = filter === 'all' ? history : history.filter(h => h.type === filter);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-foreground">History</h2>
          <p className="text-sm text-muted-foreground mt-1">View past operations and their results</p>
        </div>
        {history.length > 0 && (
          <Button variant="outline" size="sm" onClick={onClearHistory} className="text-destructive hover:text-destructive">
            <RiDeleteBinLine className="w-4 h-4 mr-1" />
            Clear All
          </Button>
        )}
      </div>

      <Tabs value={filter} onValueChange={setFilter}>
        <TabsList>
          <TabsTrigger value="all">All ({history.length})</TabsTrigger>
          <TabsTrigger value="issue_resolver">Issue Resolver ({history.filter(h => h.type === 'issue_resolver').length})</TabsTrigger>
          <TabsTrigger value="action_executor">Action Executor ({history.filter(h => h.type === 'action_executor').length})</TabsTrigger>
        </TabsList>
      </Tabs>

      {filtered.length === 0 ? (
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
          <CardContent className="p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center mx-auto mb-4">
              <RiHistoryLine className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium text-foreground mb-1">No operations yet</h3>
            <p className="text-sm text-muted-foreground">Start by using the Issue Resolver or Action Executor.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((entry) => (
            <Card
              key={entry.id}
              className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md cursor-pointer hover:shadow-lg transition-all"
              onClick={() => setExpandedId(expandedId === entry.id ? null : entry.id)}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${entry.type === 'issue_resolver' ? 'bg-primary/10' : 'bg-amber-500/10'}`}>
                    {entry.type === 'issue_resolver' ? <RiSearchEyeLine className="w-4 h-4 text-primary" /> : <RiFlashlightLine className="w-4 h-4 text-amber-600" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="secondary" className="text-[10px]">
                        {entry.type === 'issue_resolver' ? 'Issue Resolver' : 'Action Executor'}
                      </Badge>
                      <Badge variant={entry.status === 'completed' ? 'default' : 'destructive'} className="text-[10px]">
                        {entry.status}
                      </Badge>
                    </div>
                    <p className="text-sm text-foreground">{entry.summary}</p>
                    <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
                      <RiTimeLine className="w-3 h-3" />
                      {new Date(entry.timestamp).toLocaleString()}
                    </p>
                  </div>
                </div>
                {expandedId === entry.id && entry.result && (
                  <div className="mt-4 pt-3 border-t border-border">
                    <pre className="text-xs text-muted-foreground bg-secondary/50 p-3 rounded-lg overflow-x-auto whitespace-pre-wrap max-h-60">
                      {typeof entry.result === 'string' ? entry.result : JSON.stringify(entry.result, null, 2)}
                    </pre>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// ------- Profile -------

const DEFAULT_PROFILE: CompanyProfile = {
  businessName: '',
  industry: '',
  description: '',
  email: '',
  phone: '',
  website: '',
  smtpHost: '',
  smtpPort: '',
  smtpUser: '',
  smtpPass: '',
  smsProvider: '',
  smsApiKey: '',
  whatsappNumber: '',
  whatsappApiKey: '',
  language: 'en',
};

const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'Hindi' },
  { value: 'te', label: 'Telugu' },
  { value: 'ta', label: 'Tamil' },
  { value: 'kn', label: 'Kannada' },
  { value: 'ml', label: 'Malayalam' },
  { value: 'bn', label: 'Bengali' },
  { value: 'mr', label: 'Marathi' },
];

function ProfileContent() {
  const [profile, setProfile] = useState<CompanyProfile>(DEFAULT_PROFILE);
  const [saved, setSaved] = useState(false);
  const mountedRef = useRef(false);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      try {
        const stored = localStorage.getItem('bizagent_profile');
        if (stored) {
          setProfile({ ...DEFAULT_PROFILE, ...JSON.parse(stored) });
        }
      } catch {}
    }
  }, []);

  const handleSave = () => {
    localStorage.setItem('bizagent_profile', JSON.stringify(profile));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const updateField = (field: keyof CompanyProfile, value: string) => {
    setProfile(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-foreground">Profile & Settings</h2>
          <p className="text-sm text-muted-foreground mt-1">Configure your business details and communication channels</p>
        </div>
        <Button onClick={handleSave} className="gap-2">
          {saved ? <RiCheckLine className="w-4 h-4" /> : <RiSaveLine className="w-4 h-4" />}
          {saved ? 'Saved' : 'Save Changes'}
        </Button>
      </div>

      {saved && (
        <div className="p-3 rounded-xl bg-primary/10 border border-primary/20 text-sm text-primary flex items-center gap-2">
          <RiCheckLine className="w-4 h-4" />
          Settings saved successfully.
        </div>
      )}

      {/* Business Info */}
      <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2"><RiBuilding2Line className="w-4 h-4" /> Business Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Business Name</Label>
              <Input placeholder="Acme Corp" value={profile.businessName} onChange={(e) => updateField('businessName', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Industry</Label>
              <Input placeholder="Technology" value={profile.industry} onChange={(e) => updateField('industry', e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Description</Label>
            <Textarea placeholder="Brief description of your business..." value={profile.description} onChange={(e) => updateField('description', e.target.value)} rows={3} />
          </div>
        </CardContent>
      </Card>

      {/* Contact */}
      <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2"><RiMailLine className="w-4 h-4" /> Contact Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Email</Label>
              <Input type="email" placeholder="contact@acme.com" value={profile.email} onChange={(e) => updateField('email', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Phone</Label>
              <Input placeholder="+1 555-0123" value={profile.phone} onChange={(e) => updateField('phone', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Website</Label>
              <Input placeholder="https://acme.com" value={profile.website} onChange={(e) => updateField('website', e.target.value)} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* SMTP */}
      <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2"><RiMailLine className="w-4 h-4" /> SMTP Configuration</CardTitle>
          <CardDescription className="text-xs">Configure your email sending service</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs">SMTP Host</Label>
              <Input placeholder="smtp.gmail.com" value={profile.smtpHost} onChange={(e) => updateField('smtpHost', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">SMTP Port</Label>
              <Input placeholder="587" value={profile.smtpPort} onChange={(e) => updateField('smtpPort', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Username</Label>
              <Input placeholder="your@email.com" value={profile.smtpUser} onChange={(e) => updateField('smtpUser', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Password</Label>
              <Input type="password" placeholder="App password" value={profile.smtpPass} onChange={(e) => updateField('smtpPass', e.target.value)} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* SMS & WhatsApp */}
      <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2"><RiPhoneLine className="w-4 h-4" /> SMS & WhatsApp</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs">SMS Provider</Label>
              <Input placeholder="Twilio" value={profile.smsProvider} onChange={(e) => updateField('smsProvider', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">SMS API Key</Label>
              <Input type="password" placeholder="API key" value={profile.smsApiKey} onChange={(e) => updateField('smsApiKey', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">WhatsApp Number</Label>
              <Input placeholder="+1 555-0123" value={profile.whatsappNumber} onChange={(e) => updateField('whatsappNumber', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">WhatsApp API Key</Label>
              <Input type="password" placeholder="API key" value={profile.whatsappApiKey} onChange={(e) => updateField('whatsappApiKey', e.target.value)} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Language Preference */}
      <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2"><RiGlobalLine className="w-4 h-4" /> Preferences</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-1.5 max-w-xs">
            <Label className="text-xs">Language</Label>
            <Select value={profile.language} onValueChange={(val) => updateField('language', val)}>
              <SelectTrigger>
                <SelectValue placeholder="Select language" />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGES.map(lang => (
                  <SelectItem key={lang.value} value={lang.value}>{lang.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ------- Main Export -------

export default function DashboardView({ activePage, onNavigate, history, onClearHistory }: DashboardViewProps) {
  if (activePage === 'history') {
    return <HistoryContent history={history} onClearHistory={onClearHistory} />;
  }
  if (activePage === 'profile') {
    return <ProfileContent />;
  }
  return <DashboardContent onNavigate={onNavigate} history={history} />;
}
