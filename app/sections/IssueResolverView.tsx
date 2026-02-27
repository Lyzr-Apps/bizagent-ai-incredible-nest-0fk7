'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { callAIAgent, uploadFiles } from '@/lib/aiAgent';
import {
  RiSearchEyeLine, RiUploadCloud2Line, RiCloseLine,
  RiFileTextLine, RiMicLine, RiCheckLine, RiLoader4Line,
  RiAlertLine,
  RiLightbulbLine, RiBarChartBoxLine, RiPlayLine,
  RiShieldCheckLine, RiMailLine, RiMessage2Line,
  RiWhatsappLine, RiFileChartLine, RiTimeLine,
  RiStarLine, RiRefreshLine
} from 'react-icons/ri';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, Legend, ResponsiveContainer
} from 'recharts';

// ------- Types -------

interface PipelineStage {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  status: 'pending' | 'active' | 'completed' | 'error';
}

interface HistoryEntry {
  id: string;
  type: 'issue_resolver' | 'action_executor';
  timestamp: string;
  summary: string;
  status: string;
  result?: any;
}

interface IssueResolverViewProps {
  onAddHistory: (entry: HistoryEntry) => void;
}

const CHART_COLORS = ['hsl(160,85%,35%)', 'hsl(45,95%,50%)', 'hsl(280,65%,55%)', 'hsl(200,70%,50%)', 'hsl(340,75%,55%)'];

const INITIAL_STAGES: PipelineStage[] = [
  { id: 'planner', label: 'Planner', icon: RiLightbulbLine, status: 'pending' },
  { id: 'analyst', label: 'Analyst', icon: RiBarChartBoxLine, status: 'pending' },
  { id: 'execution', label: 'Execution', icon: RiPlayLine, status: 'pending' },
  { id: 'critic', label: 'Critic', icon: RiShieldCheckLine, status: 'pending' },
];

// ------- Pipeline Visualizer -------

function PipelineVisualizer({ stages }: { stages: PipelineStage[] }) {
  return (
    <div className="flex items-center justify-between py-4 px-2">
      {stages.map((stage, idx) => {
        const Icon = stage.icon;
        const isLast = idx === stages.length - 1;
        return (
          <React.Fragment key={stage.id}>
            <div className="flex flex-col items-center gap-1.5 relative">
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-500 ${stage.status === 'completed' ? 'bg-primary text-primary-foreground shadow-md' : stage.status === 'active' ? 'bg-primary/80 text-primary-foreground shadow-lg animate-pulse' : stage.status === 'error' ? 'bg-destructive text-destructive-foreground' : 'bg-secondary text-muted-foreground'}`}>
                {stage.status === 'completed' ? (
                  <RiCheckLine className="w-5 h-5" />
                ) : stage.status === 'active' ? (
                  <RiLoader4Line className="w-5 h-5 animate-spin" />
                ) : stage.status === 'error' ? (
                  <RiAlertLine className="w-5 h-5" />
                ) : (
                  <Icon className="w-5 h-5" />
                )}
              </div>
              <span className={`text-[11px] font-medium ${stage.status === 'completed' || stage.status === 'active' ? 'text-foreground' : 'text-muted-foreground'}`}>
                {stage.label}
              </span>
            </div>
            {!isLast && (
              <div className="flex-1 mx-2 h-0.5 rounded-full overflow-hidden bg-secondary self-start mt-[22px]">
                <div className={`h-full rounded-full transition-all duration-700 ${stage.status === 'completed' ? 'w-full bg-primary' : stage.status === 'active' ? 'w-1/2 bg-primary/60' : 'w-0 bg-primary'}`} />
              </div>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ------- Stat Card -------

function StatCard({ icon: Icon, label, value, color }: { icon: React.ComponentType<{ className?: string }>; label: string; value: number; color: string }) {
  return (
    <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md rounded-[0.875rem] p-4">
      <div className="flex items-center gap-3">
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${color}`}>
          <Icon className="w-4 h-4" />
        </div>
        <div>
          <p className="text-xl font-semibold text-foreground">{value}</p>
          <p className="text-[11px] text-muted-foreground">{label}</p>
        </div>
      </div>
    </div>
  );
}

// ------- Markdown Renderer -------

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g);
  if (parts.length === 1) return text;
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">{part}</strong>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}

function renderMarkdown(text: string) {
  if (!text) return null;
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>;
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>;
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>;
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>;
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>;
        if (!line.trim()) return <div key={i} className="h-1" />;
        return <p key={i} className="text-sm">{formatInline(line)}</p>;
      })}
    </div>
  );
}

// ------- Chart Renderer -------

function ChartRenderer({ chart }: { chart: { chart_type?: string; title?: string; description?: string; data_points?: Array<{ label?: string; value?: number }> } }) {
  const dataPoints = Array.isArray(chart?.data_points) ? chart.data_points : [];
  if (dataPoints.length === 0) return null;

  const chartData = dataPoints.map(dp => ({
    name: dp?.label ?? '',
    value: typeof dp?.value === 'number' ? dp.value : 0,
  }));

  const chartType = chart?.chart_type?.toLowerCase() ?? 'bar';

  return (
    <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">{chart?.title ?? 'Chart'}</CardTitle>
        {chart?.description && <p className="text-[11px] text-muted-foreground">{chart.description}</p>}
      </CardHeader>
      <CardContent>
        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === 'pie' ? (
              <PieChart>
                <Pie data={chartData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label>
                  {chartData.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            ) : chartType === 'line' ? (
              <LineChart data={chartData}>
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Line type="monotone" dataKey="value" stroke="hsl(160,85%,35%)" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            ) : (
              <BarChart data={chartData}>
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {chartData.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

// ------- Main Component -------

export default function IssueResolverView({ onAddHistory }: IssueResolverViewProps) {
  const [problemText, setProblemText] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [stages, setStages] = useState<PipelineStage[]>(INITIAL_STAGES);
  const [pipelineResult, setPipelineResult] = useState<any>(null);
  const [activeResultTab, setActiveResultTab] = useState('planner');
  const [isRecording, setIsRecording] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);
  const animTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [dragOver, setDragOver] = useState(false);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (animTimerRef.current) clearTimeout(animTimerRef.current);
    };
  }, []);

  const handleFileSelect = (files: FileList | null) => {
    if (!files) return;
    const newFiles = Array.from(files);
    setUploadedFiles(prev => [...prev, ...newFiles]);
  };

  const removeFile = (idx: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== idx));
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    handleFileSelect(e.dataTransfer.files);
  };

  const toggleRecording = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }
    try {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SpeechRecognition) {
        setError('Speech recognition is not supported in this browser.');
        return;
      }
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      recognition.onresult = (event: any) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        if (event.results[event.results.length - 1].isFinal) {
          setProblemText(prev => prev + ' ' + transcript);
        }
      };
      recognition.onerror = () => {
        setIsRecording(false);
      };
      recognition.onend = () => {
        setIsRecording(false);
      };
      recognition.start();
      recognitionRef.current = recognition;
      setIsRecording(true);
    } catch {
      setError('Could not start speech recognition.');
    }
  };

  const animateStages = useCallback(() => {
    const stageOrder = ['planner', 'analyst', 'execution', 'critic'];
    let current = 0;

    const nextStage = () => {
      if (current >= stageOrder.length) return;
      setStages(prev =>
        prev.map((s, i) => {
          if (i < current) return { ...s, status: 'completed' as const };
          if (i === current) return { ...s, status: 'active' as const };
          return { ...s, status: 'pending' as const };
        })
      );
      current++;
      if (current <= stageOrder.length) {
        animTimerRef.current = setTimeout(nextStage, 2500);
      }
    };
    nextStage();
  }, []);

  const handleSolve = async () => {
    if (!problemText.trim()) {
      setError('Please describe the business problem.');
      return;
    }

    setLoading(true);
    setError('');
    setPipelineResult(null);
    setStages(INITIAL_STAGES);
    animateStages();

    try {
      let assetIds: string[] = [];
      if (uploadedFiles.length > 0) {
        const uploadResult = await uploadFiles(uploadedFiles);
        if (uploadResult.success) {
          assetIds = Array.isArray(uploadResult.asset_ids) ? uploadResult.asset_ids : [];
        }
      }

      const message = `Business Problem: ${problemText}${uploadedFiles.length > 0 ? '\n\nDataset has been uploaded for analysis.' : ''}`;
      const result = await callAIAgent(message, '69a1937afb65cf120ab6f9a6', assetIds.length > 0 ? { assets: assetIds } : undefined);

      if (animTimerRef.current) clearTimeout(animTimerRef.current);

      if (result.success) {
        const data = result?.response?.result;
        setPipelineResult(data);
        setStages(prev => prev.map(s => ({ ...s, status: 'completed' as const })));
        setActiveResultTab('planner');

        onAddHistory({
          id: Date.now().toString(),
          type: 'issue_resolver',
          timestamp: new Date().toISOString(),
          summary: problemText.slice(0, 120),
          status: 'completed',
          result: data,
        });
      } else {
        setStages(prev => prev.map(s => ({ ...s, status: s.status === 'active' ? 'error' as const : s.status })));
        setError(result?.error ?? result?.response?.message ?? 'An error occurred while processing your request.');

        onAddHistory({
          id: Date.now().toString(),
          type: 'issue_resolver',
          timestamp: new Date().toISOString(),
          summary: problemText.slice(0, 120),
          status: 'failed',
        });
      }
    } catch (err) {
      if (animTimerRef.current) clearTimeout(animTimerRef.current);
      setStages(prev => prev.map(s => ({ ...s, status: 'error' as const })));
      setError('Network error. Please try again.');
    }

    setLoading(false);
  };

  const handleReset = () => {
    setProblemText('');
    setUploadedFiles([]);
    setPipelineResult(null);
    setError('');
    setStages(INITIAL_STAGES);
  };

  // Extract results safely
  const plannerResult = pipelineResult?.planner_result;
  const analystResult = pipelineResult?.analyst_result;
  const executionResult = pipelineResult?.execution_result;
  const criticResult = pipelineResult?.critic_result;

  const planSteps = Array.isArray(plannerResult?.steps) ? plannerResult.steps : [];
  const insights = Array.isArray(analystResult?.insights) ? analystResult.insights : [];
  const charts = Array.isArray(analystResult?.charts) ? analystResult.charts : [];
  const actions = Array.isArray(executionResult?.actions) ? executionResult.actions : [];
  const verificationDetails = Array.isArray(criticResult?.verification_details) ? criticResult.verification_details : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-foreground flex items-center gap-2">
            <RiSearchEyeLine className="w-6 h-6 text-primary" />
            Issue Resolver
          </h2>
          <p className="text-sm text-muted-foreground mt-1">4-stage AI pipeline: Plan, Analyze, Execute, Verify</p>
        </div>
        {pipelineResult && (
          <Button variant="outline" size="sm" onClick={handleReset} className="gap-1.5">
            <RiRefreshLine className="w-4 h-4" />
            New Problem
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left Panel - Input */}
        <div className="lg:col-span-2 space-y-4">
          {/* File Upload */}
          <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
            <CardContent className="p-4">
              <div
                className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer ${dragOver ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40'}`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
              >
                <RiUploadCloud2Line className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Drag & drop files or click to browse</p>
                <p className="text-[11px] text-muted-foreground mt-1">CSV, Excel, PDF, DOCX</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  accept=".csv,.xlsx,.xls,.pdf,.docx,.doc"
                  multiple
                  onChange={(e) => handleFileSelect(e.target.files)}
                />
              </div>

              {uploadedFiles.length > 0 && (
                <div className="mt-3 space-y-2">
                  {uploadedFiles.map((file, idx) => (
                    <div key={idx} className="flex items-center gap-2 p-2 rounded-lg bg-secondary/50">
                      <RiFileTextLine className="w-4 h-4 text-primary flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-foreground truncate">{file.name}</p>
                        <p className="text-[10px] text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</p>
                      </div>
                      <Badge variant="secondary" className="text-[9px]">
                        {file.name.split('.').pop()?.toUpperCase() ?? 'FILE'}
                      </Badge>
                      <button onClick={() => removeFile(idx)} className="text-muted-foreground hover:text-destructive transition-colors">
                        <RiCloseLine className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Problem Description */}
          <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
            <CardContent className="p-4">
              <div className="relative">
                <Textarea
                  placeholder="Describe your business problem in detail..."
                  value={problemText}
                  onChange={(e) => setProblemText(e.target.value)}
                  rows={8}
                  className="pr-12 resize-none"
                  disabled={loading}
                />
                <button
                  onClick={toggleRecording}
                  className={`absolute bottom-3 right-3 w-9 h-9 rounded-full flex items-center justify-center transition-all ${isRecording ? 'bg-destructive text-destructive-foreground animate-pulse' : 'bg-secondary text-muted-foreground hover:text-foreground hover:bg-secondary/80'}`}
                >
                  <RiMicLine className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center justify-between mt-2">
                <p className="text-[11px] text-muted-foreground">{problemText.length} characters</p>
                {isRecording && <Badge variant="destructive" className="text-[10px] animate-pulse">Recording...</Badge>}
              </div>
            </CardContent>
          </Card>

          {/* Solve Button */}
          <Button
            onClick={handleSolve}
            disabled={loading || !problemText.trim()}
            className="w-full h-12 text-base font-medium gap-2"
          >
            {loading ? (
              <>
                <RiLoader4Line className="w-5 h-5 animate-spin" />
                Processing Pipeline...
              </>
            ) : (
              <>
                <RiSearchEyeLine className="w-5 h-5" />
                Solve Problem
              </>
            )}
          </Button>

          {/* Error */}
          {error && (
            <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-sm text-destructive flex items-start gap-2">
              <RiAlertLine className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Agent Info */}
          <Card className="backdrop-blur-[16px] bg-white/60 border border-white/[0.18] shadow-sm">
            <CardContent className="p-3">
              <p className="text-[10px] text-muted-foreground font-medium mb-2">PIPELINE AGENTS</p>
              <div className="space-y-1.5">
                {[
                  { name: 'Pipeline Coordinator', role: 'Orchestrates 4-stage pipeline', id: 'planner' },
                  { name: 'Planner Agent', role: 'Creates action plans', id: 'planner' },
                  { name: 'Analyst Agent', role: 'Data analysis & insights', id: 'analyst' },
                  { name: 'Executor Agent', role: 'Executes actions', id: 'execution' },
                  { name: 'Critic Agent', role: 'Verifies outcomes', id: 'critic' },
                ].map((agent) => {
                  const stg = stages.find(s => s.id === agent.id);
                  return (
                    <div key={agent.name} className="flex items-center gap-2 text-[11px]">
                      <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${stg?.status === 'active' ? 'bg-primary animate-pulse' : stg?.status === 'completed' ? 'bg-primary' : 'bg-muted-foreground/30'}`} />
                      <span className="text-foreground font-medium">{agent.name}</span>
                      <span className="text-muted-foreground"> - {agent.role}</span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Panel - Results */}
        <div className="lg:col-span-3 space-y-4">
          {/* Pipeline Visualizer */}
          <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
            <CardContent className="p-4">
              <PipelineVisualizer stages={stages} />
              {pipelineResult?.pipeline_status && (
                <div className="text-center mt-1">
                  <Badge variant={pipelineResult.pipeline_status === 'completed' ? 'default' : 'secondary'} className="text-[10px]">
                    Pipeline: {pipelineResult.pipeline_status}
                  </Badge>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Loading Skeleton */}
          {loading && !pipelineResult && (
            <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
              <CardContent className="p-6 space-y-4">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
                <div className="grid grid-cols-2 gap-3 mt-4">
                  <Skeleton className="h-24 rounded-xl" />
                  <Skeleton className="h-24 rounded-xl" />
                </div>
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
              </CardContent>
            </Card>
          )}

          {/* Results Tabs */}
          {pipelineResult && (
            <Tabs value={activeResultTab} onValueChange={setActiveResultTab}>
              <TabsList className="w-full justify-start">
                <TabsTrigger value="planner" className="gap-1"><RiLightbulbLine className="w-3.5 h-3.5" /> Planner</TabsTrigger>
                <TabsTrigger value="analyst" className="gap-1"><RiBarChartBoxLine className="w-3.5 h-3.5" /> Analyst</TabsTrigger>
                <TabsTrigger value="execution" className="gap-1"><RiPlayLine className="w-3.5 h-3.5" /> Execution</TabsTrigger>
                <TabsTrigger value="critic" className="gap-1"><RiShieldCheckLine className="w-3.5 h-3.5" /> Critic</TabsTrigger>
              </TabsList>

              {/* Planner Tab */}
              <TabsContent value="planner" className="mt-4 space-y-4">
                <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">{plannerResult?.plan_title ?? 'Action Plan'}</CardTitle>
                    <div className="flex items-center gap-3 text-[11px] text-muted-foreground mt-1">
                      {plannerResult?.total_steps != null && <span>{plannerResult.total_steps} steps</span>}
                      {plannerResult?.estimated_timeline && (
                        <span className="flex items-center gap-1"><RiTimeLine className="w-3 h-3" /> {plannerResult.estimated_timeline}</span>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {plannerResult?.overall_summary && (
                      <div className="p-3 rounded-xl bg-primary/5 border border-primary/10 text-sm text-foreground">
                        {renderMarkdown(plannerResult.overall_summary)}
                      </div>
                    )}

                    {planSteps.map((step: any, idx: number) => (
                      <div key={idx} className="flex gap-3 p-3 rounded-xl bg-secondary/30 border border-border/50">
                        <div className="w-7 h-7 rounded-lg bg-primary text-primary-foreground flex items-center justify-center text-xs font-semibold flex-shrink-0">
                          {step?.step_number ?? idx + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="text-sm font-medium text-foreground">{step?.action ?? 'Action'}</p>
                            {step?.priority && (
                              <Badge variant={step.priority === 'high' ? 'destructive' : step.priority === 'medium' ? 'default' : 'secondary'} className="text-[9px]">
                                {step.priority}
                              </Badge>
                            )}
                          </div>
                          {step?.details && <p className="text-xs text-muted-foreground mb-1">{step.details}</p>}
                          {step?.expected_outcome && (
                            <p className="text-[11px] text-primary/80 flex items-center gap-1">
                              <RiCheckLine className="w-3 h-3" />
                              {step.expected_outcome}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Analyst Tab */}
              <TabsContent value="analyst" className="mt-4 space-y-4">
                {/* Analysis Summary */}
                {analystResult?.analysis_summary && (
                  <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">Analysis Summary</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {renderMarkdown(analystResult.analysis_summary)}
                    </CardContent>
                  </Card>
                )}

                {/* Charts */}
                {charts.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {charts.map((chart: any, idx: number) => (
                      <ChartRenderer key={idx} chart={chart} />
                    ))}
                  </div>
                )}

                {/* Insights */}
                {insights.length > 0 && (
                  <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">Insights</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {insights.map((insight: any, idx: number) => (
                        <div key={idx} className="p-3 rounded-xl bg-secondary/30 border border-border/50">
                          <div className="flex items-center gap-2 mb-1">
                            <RiStarLine className="w-4 h-4 text-amber-500 flex-shrink-0" />
                            <p className="text-sm font-medium text-foreground">{insight?.title ?? 'Insight'}</p>
                            {insight?.severity && (
                              <Badge variant={insight.severity === 'high' || insight.severity === 'critical' ? 'destructive' : insight.severity === 'medium' ? 'default' : 'secondary'} className="text-[9px]">
                                {insight.severity}
                              </Badge>
                            )}
                          </div>
                          {insight?.description && <p className="text-xs text-muted-foreground mb-1">{insight.description}</p>}
                          {insight?.recommendation && (
                            <p className="text-[11px] text-primary/80 mt-1">Recommendation: {insight.recommendation}</p>
                          )}
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

                {/* Key Findings */}
                {analystResult?.key_findings && (
                  <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">Key Findings</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {renderMarkdown(analystResult.key_findings)}
                    </CardContent>
                  </Card>
                )}

                {!analystResult && (
                  <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
                    <CardContent className="p-8 text-center text-muted-foreground">
                      <RiBarChartBoxLine className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      <p className="text-sm">No analysis data available</p>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              {/* Execution Tab */}
              <TabsContent value="execution" className="mt-4 space-y-4">
                {/* Stat Cards */}
                {executionResult?.metrics && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <StatCard icon={RiMailLine} label="Emails Sent" value={executionResult.metrics?.emails_sent ?? 0} color="bg-blue-500/10 text-blue-600" />
                    <StatCard icon={RiMessage2Line} label="SMS Sent" value={executionResult.metrics?.sms_sent ?? 0} color="bg-emerald-500/10 text-emerald-600" />
                    <StatCard icon={RiWhatsappLine} label="WhatsApp" value={executionResult.metrics?.whatsapp_sent ?? 0} color="bg-green-500/10 text-green-600" />
                    <StatCard icon={RiFileChartLine} label="Reports" value={executionResult.metrics?.reports_generated ?? 0} color="bg-purple-500/10 text-purple-600" />
                  </div>
                )}

                {/* Execution Summary */}
                {executionResult?.execution_summary && (
                  <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">Execution Summary</CardTitle>
                      <div className="flex items-center gap-3 text-[11px] text-muted-foreground mt-1">
                        <span>Total: {executionResult?.total_actions ?? 0}</span>
                        <span className="text-primary">Completed: {executionResult?.completed_actions ?? 0}</span>
                        {(executionResult?.failed_actions ?? 0) > 0 && <span className="text-destructive">Failed: {executionResult.failed_actions}</span>}
                      </div>
                    </CardHeader>
                    <CardContent>
                      {renderMarkdown(executionResult.execution_summary)}
                    </CardContent>
                  </Card>
                )}

                {/* Action Items */}
                {actions.length > 0 && (
                  <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">Actions</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {actions.map((action: any, idx: number) => (
                        <div key={idx} className="flex items-start gap-3 p-3 rounded-xl bg-secondary/30 border border-border/50">
                          <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${action?.status === 'success' || action?.status === 'completed' ? 'bg-primary/10 text-primary' : 'bg-destructive/10 text-destructive'}`}>
                            {action?.status === 'success' || action?.status === 'completed' ? <RiCheckLine className="w-4 h-4" /> : <RiAlertLine className="w-4 h-4" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-0.5">
                              <p className="text-sm font-medium text-foreground">{action?.description ?? 'Action'}</p>
                              {action?.action_type && <Badge variant="secondary" className="text-[9px]">{action.action_type}</Badge>}
                            </div>
                            {action?.details && <p className="text-xs text-muted-foreground">{action.details}</p>}
                            {action?.count != null && <p className="text-[11px] text-muted-foreground mt-0.5">Count: {action.count}</p>}
                          </div>
                          <Badge variant={action?.status === 'success' || action?.status === 'completed' ? 'default' : 'destructive'} className="text-[9px] flex-shrink-0">
                            {action?.status ?? 'unknown'}
                          </Badge>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

                {!executionResult && (
                  <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
                    <CardContent className="p-8 text-center text-muted-foreground">
                      <RiPlayLine className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      <p className="text-sm">No execution data available</p>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              {/* Critic Tab */}
              <TabsContent value="critic" className="mt-4 space-y-4">
                {/* Overview Card */}
                {criticResult && (
                  <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-base">Verification Results</CardTitle>
                        {criticResult?.overall_status && (
                          <Badge variant={criticResult.overall_status === 'success' || criticResult.overall_status === 'completed' ? 'default' : criticResult.overall_status === 'partial' ? 'secondary' : 'destructive'} className="text-xs">
                            {criticResult.overall_status}
                          </Badge>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Success Rate */}
                      {criticResult?.success_rate != null && (
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <p className="text-sm text-foreground">Success Rate</p>
                            <p className="text-sm font-semibold text-foreground">{criticResult.success_rate}%</p>
                          </div>
                          <Progress value={criticResult.success_rate} className="h-2" />
                        </div>
                      )}

                      {/* Stats Row */}
                      <div className="grid grid-cols-4 gap-3">
                        <div className="text-center p-2 rounded-lg bg-secondary/50">
                          <p className="text-lg font-semibold text-foreground">{criticResult?.total_verified ?? 0}</p>
                          <p className="text-[10px] text-muted-foreground">Verified</p>
                        </div>
                        <div className="text-center p-2 rounded-lg bg-primary/5">
                          <p className="text-lg font-semibold text-primary">{criticResult?.successful ?? 0}</p>
                          <p className="text-[10px] text-muted-foreground">Successful</p>
                        </div>
                        <div className="text-center p-2 rounded-lg bg-destructive/5">
                          <p className="text-lg font-semibold text-destructive">{criticResult?.failed ?? 0}</p>
                          <p className="text-[10px] text-muted-foreground">Failed</p>
                        </div>
                        <div className="text-center p-2 rounded-lg bg-amber-500/5">
                          <p className="text-lg font-semibold text-amber-600">{criticResult?.retried ?? 0}</p>
                          <p className="text-[10px] text-muted-foreground">Retried</p>
                        </div>
                      </div>

                      {/* Quality Score */}
                      {criticResult?.quality_score && (
                        <div className="flex items-center gap-2">
                          <RiStarLine className="w-4 h-4 text-amber-500" />
                          <span className="text-sm text-foreground">Quality Score: </span>
                          <Badge variant="secondary">{criticResult.quality_score}</Badge>
                        </div>
                      )}

                      {/* Verification Summary */}
                      {criticResult?.verification_summary && (
                        <div className="mt-2">
                          {renderMarkdown(criticResult.verification_summary)}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Verification Details */}
                {verificationDetails.length > 0 && (
                  <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">Verification Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {verificationDetails.map((detail: any, idx: number) => (
                        <div key={idx} className="flex items-start gap-3 p-3 rounded-xl bg-secondary/30 border border-border/50">
                          <div className={`w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0 ${detail?.status === 'success' || detail?.status === 'verified' ? 'bg-primary/10 text-primary' : 'bg-destructive/10 text-destructive'}`}>
                            {detail?.status === 'success' || detail?.status === 'verified' ? <RiCheckLine className="w-3.5 h-3.5" /> : <RiAlertLine className="w-3.5 h-3.5" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-foreground">{detail?.item ?? 'Item'}</p>
                            {detail?.notes && <p className="text-xs text-muted-foreground mt-0.5">{detail.notes}</p>}
                          </div>
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            {detail?.retry_recommended && <Badge variant="outline" className="text-[9px] text-amber-600">Retry</Badge>}
                            <Badge variant={detail?.status === 'success' || detail?.status === 'verified' ? 'default' : 'destructive'} className="text-[9px]">
                              {detail?.status ?? 'unknown'}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

                {/* Recommendations */}
                {criticResult?.recommendations && (
                  <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">Recommendations</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {renderMarkdown(criticResult.recommendations)}
                    </CardContent>
                  </Card>
                )}

                {!criticResult && (
                  <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
                    <CardContent className="p-8 text-center text-muted-foreground">
                      <RiShieldCheckLine className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      <p className="text-sm">No verification data available</p>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>
            </Tabs>
          )}

          {/* Empty State */}
          {!loading && !pipelineResult && !error && (
            <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
              <CardContent className="p-12 text-center">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <RiSearchEyeLine className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-lg font-medium text-foreground mb-1">Ready to Solve</h3>
                <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                  Describe your business problem on the left. Optionally attach data files for deeper analysis. The AI pipeline will plan, analyze, execute, and verify the solution.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
