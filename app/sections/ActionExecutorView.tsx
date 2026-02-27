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
  RiFlashlightLine, RiUploadCloud2Line, RiCloseLine,
  RiFileTextLine, RiMicLine, RiCheckLine, RiLoader4Line,
  RiAlertLine, RiPlayLine, RiShieldCheckLine,
  RiMailLine, RiMessage2Line, RiWhatsappLine,
  RiFileChartLine, RiStarLine, RiRefreshLine
} from 'react-icons/ri';

// ------- Types -------

interface PipelineStage {
  id: string;
  label: string;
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

interface ActionExecutorViewProps {
  onAddHistory: (entry: HistoryEntry) => void;
}

const INITIAL_STAGES: PipelineStage[] = [
  { id: 'execution', label: 'Execution', status: 'pending' },
  { id: 'critic', label: 'Critic', status: 'pending' },
];

// ------- Pipeline Visualizer (2-stage) -------

function PipelineVisualizerSmall({ stages }: { stages: PipelineStage[] }) {
  return (
    <div className="flex items-center justify-center py-4 px-4 gap-2">
      {stages.map((stage, idx) => {
        const isLast = idx === stages.length - 1;
        return (
          <React.Fragment key={stage.id}>
            <div className="flex flex-col items-center gap-1.5">
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-500 ${stage.status === 'completed' ? 'bg-primary text-primary-foreground shadow-md' : stage.status === 'active' ? 'bg-primary/80 text-primary-foreground shadow-lg animate-pulse' : stage.status === 'error' ? 'bg-destructive text-destructive-foreground' : 'bg-secondary text-muted-foreground'}`}>
                {stage.status === 'completed' ? (
                  <RiCheckLine className="w-5 h-5" />
                ) : stage.status === 'active' ? (
                  <RiLoader4Line className="w-5 h-5 animate-spin" />
                ) : stage.status === 'error' ? (
                  <RiAlertLine className="w-5 h-5" />
                ) : stage.id === 'execution' ? (
                  <RiPlayLine className="w-5 h-5" />
                ) : (
                  <RiShieldCheckLine className="w-5 h-5" />
                )}
              </div>
              <span className={`text-[11px] font-medium ${stage.status === 'completed' || stage.status === 'active' ? 'text-foreground' : 'text-muted-foreground'}`}>
                {stage.label}
              </span>
            </div>
            {!isLast && (
              <div className="w-24 h-0.5 rounded-full overflow-hidden bg-secondary self-start mt-[22px]">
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

// ------- Main Component -------

export default function ActionExecutorView({ onAddHistory }: ActionExecutorViewProps) {
  const [actionText, setActionText] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [stages, setStages] = useState<PipelineStage[]>(INITIAL_STAGES);
  const [pipelineResult, setPipelineResult] = useState<any>(null);
  const [activeResultTab, setActiveResultTab] = useState('execution');
  const [isRecording, setIsRecording] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);
  const animTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    return () => {
      if (animTimerRef.current) clearTimeout(animTimerRef.current);
    };
  }, []);

  const handleFileSelect = (files: FileList | null) => {
    if (!files) return;
    setUploadedFiles(prev => [...prev, ...Array.from(files)]);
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
          setActionText(prev => prev + ' ' + transcript);
        }
      };
      recognition.onerror = () => setIsRecording(false);
      recognition.onend = () => setIsRecording(false);
      recognition.start();
      recognitionRef.current = recognition;
      setIsRecording(true);
    } catch {
      setError('Could not start speech recognition.');
    }
  };

  const animateStages = useCallback(() => {
    setStages([
      { id: 'execution', label: 'Execution', status: 'active' },
      { id: 'critic', label: 'Critic', status: 'pending' },
    ]);
    animTimerRef.current = setTimeout(() => {
      setStages([
        { id: 'execution', label: 'Execution', status: 'completed' },
        { id: 'critic', label: 'Critic', status: 'active' },
      ]);
    }, 3000);
  }, []);

  const handleExecute = async () => {
    if (!actionText.trim()) {
      setError('Please describe the action to execute.');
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

      const message = `Action: ${actionText}${uploadedFiles.length > 0 ? '\n\nRelevant files have been uploaded.' : ''}`;
      const result = await callAIAgent(message, '69a1937a177bcf99abd099ec', assetIds.length > 0 ? { assets: assetIds } : undefined);

      if (animTimerRef.current) clearTimeout(animTimerRef.current);

      if (result.success) {
        const data = result?.response?.result;
        setPipelineResult(data);
        setStages([
          { id: 'execution', label: 'Execution', status: 'completed' },
          { id: 'critic', label: 'Critic', status: 'completed' },
        ]);
        setActiveResultTab('execution');

        onAddHistory({
          id: Date.now().toString(),
          type: 'action_executor',
          timestamp: new Date().toISOString(),
          summary: actionText.slice(0, 120),
          status: 'completed',
          result: data,
        });
      } else {
        setStages(prev => prev.map(s => s.status === 'active' ? { ...s, status: 'error' as const } : s));
        setError(result?.error ?? result?.response?.message ?? 'An error occurred.');

        onAddHistory({
          id: Date.now().toString(),
          type: 'action_executor',
          timestamp: new Date().toISOString(),
          summary: actionText.slice(0, 120),
          status: 'failed',
        });
      }
    } catch {
      if (animTimerRef.current) clearTimeout(animTimerRef.current);
      setStages(prev => prev.map(s => ({ ...s, status: 'error' as const })));
      setError('Network error. Please try again.');
    }

    setLoading(false);
  };

  const handleReset = () => {
    setActionText('');
    setUploadedFiles([]);
    setPipelineResult(null);
    setError('');
    setStages(INITIAL_STAGES);
  };

  // Extract results safely
  const executionResult = pipelineResult?.execution_result;
  const criticResult = pipelineResult?.critic_result;
  const actions = Array.isArray(executionResult?.actions) ? executionResult.actions : [];
  const verificationDetails = Array.isArray(criticResult?.verification_details) ? criticResult.verification_details : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-foreground flex items-center gap-2">
            <RiFlashlightLine className="w-6 h-6 text-amber-600" />
            Action Executor
          </h2>
          <p className="text-sm text-muted-foreground mt-1">2-stage AI pipeline: Execute and Verify</p>
        </div>
        {pipelineResult && (
          <Button variant="outline" size="sm" onClick={handleReset} className="gap-1.5">
            <RiRefreshLine className="w-4 h-4" />
            New Action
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
                className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer ${dragOver ? 'border-amber-500 bg-amber-500/5' : 'border-border hover:border-amber-500/40'}`}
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
                      <RiFileTextLine className="w-4 h-4 text-amber-600 flex-shrink-0" />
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

          {/* Action Description */}
          <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
            <CardContent className="p-4">
              <div className="relative">
                <Textarea
                  placeholder="Describe the action to execute (e.g., 'Send promotional emails to customers who haven't purchased in 30 days')..."
                  value={actionText}
                  onChange={(e) => setActionText(e.target.value)}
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
                <p className="text-[11px] text-muted-foreground">{actionText.length} characters</p>
                {isRecording && <Badge variant="destructive" className="text-[10px] animate-pulse">Recording...</Badge>}
              </div>
            </CardContent>
          </Card>

          {/* Execute Button */}
          <Button
            onClick={handleExecute}
            disabled={loading || !actionText.trim()}
            className="w-full h-12 text-base font-medium gap-2 bg-amber-600 hover:bg-amber-700"
          >
            {loading ? (
              <>
                <RiLoader4Line className="w-5 h-5 animate-spin" />
                Executing...
              </>
            ) : (
              <>
                <RiFlashlightLine className="w-5 h-5" />
                Execute Action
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
                  { name: 'Action Coordinator', role: 'Orchestrates 2-stage pipeline', id: 'execution' },
                  { name: 'Executor Agent', role: 'Executes direct actions', id: 'execution' },
                  { name: 'Critic Agent', role: 'Verifies execution results', id: 'critic' },
                ].map((agent) => {
                  const stg = stages.find(s => s.id === agent.id);
                  return (
                    <div key={agent.name} className="flex items-center gap-2 text-[11px]">
                      <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${stg?.status === 'active' ? 'bg-amber-500 animate-pulse' : stg?.status === 'completed' ? 'bg-amber-500' : 'bg-muted-foreground/30'}`} />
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
              <PipelineVisualizerSmall stages={stages} />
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
              </CardContent>
            </Card>
          )}

          {/* Results Tabs */}
          {pipelineResult && (
            <Tabs value={activeResultTab} onValueChange={setActiveResultTab}>
              <TabsList>
                <TabsTrigger value="execution" className="gap-1"><RiPlayLine className="w-3.5 h-3.5" /> Execution</TabsTrigger>
                <TabsTrigger value="critic" className="gap-1"><RiShieldCheckLine className="w-3.5 h-3.5" /> Critic</TabsTrigger>
              </TabsList>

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
                <div className="w-16 h-16 rounded-2xl bg-amber-500/10 flex items-center justify-center mx-auto mb-4">
                  <RiFlashlightLine className="w-8 h-8 text-amber-600" />
                </div>
                <h3 className="text-lg font-medium text-foreground mb-1">Ready to Execute</h3>
                <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                  Describe the action you want to execute on the left. The AI will execute it immediately and verify the results.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
