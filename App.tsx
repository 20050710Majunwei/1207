import React, { useState, useRef, useEffect } from 'react';
import { Upload, Box, Download, Layers, Sparkles, AlertCircle, CheckCircle2, ServerOff, Terminal } from 'lucide-react';

import { AppStatus, ModelData } from './types';
import { PROCESSING_STEPS, SAMPLE_MODELS } from './constants';
import { analyzeImageForMetadata } from './services/geminiService';
import { checkBackendHealth, generateModel } from './services/apiService';
import { Button } from './components/Button';
import { Viewer } from './components/Viewer';

const App: React.FC = () => {
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [modelData, setModelData] = useState<ModelData | null>(null);
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isBackendOnline, setIsBackendOnline] = useState<boolean>(false);
  const [showDemoWarning, setShowDemoWarning] = useState<boolean>(false);

  // Use refs to handle file input click
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    checkBackend();
  }, []);

  const checkBackend = async () => {
    const isOnline = await checkBackendHealth();
    setIsBackendOnline(isOnline);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      
      const reader = new FileReader();
      reader.onload = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(selectedFile);
      setErrorMsg(null);
      setShowDemoWarning(false);
    }
  };

  const runSimulation = async (blob: string, analysis: any) => {
    // This is the fallback DEMO mode
    const steps = [
      { status: AppStatus.PROCESSING_REMBG, delay: 1500, id: 'rembg' },
      { status: AppStatus.PROCESSING_ZERO123, delay: 2000, id: 'zero123' },
      { status: AppStatus.PROCESSING_TRIPO, delay: 2000, id: 'tripo' },
    ];

    for (const step of steps) {
      setStatus(step.status);
      await new Promise(resolve => setTimeout(resolve, step.delay));
      setCompletedSteps(prev => [...prev, step.id]);
    }

    // Select a random sample model since we can't generate one
    const randomModel = SAMPLE_MODELS[Math.floor(Math.random() * SAMPLE_MODELS.length)];
    
    setModelData({
      id: Math.random().toString(36).substr(2, 9),
      name: analysis.title + " (Demo)",
      description: "NOTE: This is a sample model because the Python backend is disconnected. " + analysis.description,
      url: randomModel.url,
      thumbnailUrl: blob,
      polyCount: 45000 + Math.floor(Math.random() * 10000)
    });
    
    setCompletedSteps(prev => [...prev, 'cleanup']);
    setStatus(AppStatus.COMPLETED);
    setShowDemoWarning(true);
  };

  const handleGenerate = async () => {
    if (!file || !previewUrl) return;
    setCompletedSteps([]);
    setErrorMsg(null);
    setShowDemoWarning(false);

    // 1. Semantic Analysis (Gemini) - Works in Frontend
    setStatus(AppStatus.ANALYZING);
    let analysis;
    try {
      const base64Data = previewUrl.split(',')[1];
      const mimeType = previewUrl.split(';')[0].split(':')[1];
      analysis = await analyzeImageForMetadata(base64Data, mimeType);
    } catch (e) {
      console.warn("Analysis skipped", e);
      analysis = { title: "Generated Model", description: "3D Reconstruction" };
    }

    // 2. Generation Loop
    if (isBackendOnline) {
       // --- REAL BACKEND FLOW ---
       try {
         // Update UI to show processing steps roughly
         // Since the backend is one generic call, we just cycle states for UX or receive socket updates
         // For now, we'll just set it to processing
         setStatus(AppStatus.PROCESSING_ZERO123);
         
         const result = await generateModel(file);
         setModelData({
            ...result,
            name: analysis.title,
            description: analysis.description
         });
         setStatus(AppStatus.COMPLETED);
         setCompletedSteps(['rembg', 'zero123', 'tripo', 'cleanup']);
       } catch (err) {
         console.error(err);
         setErrorMsg("Backend Generation Failed. Switch to Demo Mode?");
         setStatus(AppStatus.ERROR);
       }
    } else {
       // --- DEMO/SIMULATION FLOW ---
       await runSimulation(previewUrl, analysis);
    }
  };

  const resetApp = () => {
    setStatus(AppStatus.IDLE);
    setFile(null);
    setPreviewUrl(null);
    setModelData(null);
    setCompletedSteps([]);
    setShowDemoWarning(false);
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-white selection:bg-indigo-500/30 font-sans">
      {/* Header */}
      <header className="fixed top-0 w-full z-50 border-b border-white/5 bg-neutral-950/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={resetApp}>
            <Box className="w-6 h-6 text-indigo-500" />
            <span className="font-bold text-lg tracking-tight">NeuroMesh<span className="text-neutral-500">3D</span></span>
          </div>
          <div className="flex items-center gap-4">
             <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border ${isBackendOnline ? 'border-green-500/20 bg-green-500/10 text-green-400' : 'border-red-500/20 bg-red-500/10 text-red-400'}`}>
                {isBackendOnline ? <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"/> : <ServerOff className="w-3 h-3" />}
                {isBackendOnline ? 'Backend Online' : 'Backend Offline'}
             </div>
             <a href="#" className="text-sm text-neutral-400 hover:text-white transition-colors">Docs</a>
             <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500"></div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-24 pb-12 px-6 max-w-7xl mx-auto min-h-screen flex flex-col">
        
        {/* Error / Warning Banners */}
        {showDemoWarning && status === AppStatus.COMPLETED && (
          <div className="mb-6 p-4 bg-orange-500/10 border border-orange-500/20 rounded-xl flex items-start gap-3 animate-in fade-in slide-in-from-top-2">
            <AlertCircle className="w-5 h-5 text-orange-400 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-orange-200 text-sm">Demo Mode Active</h3>
              <p className="text-orange-200/70 text-sm mt-1">
                The generated model below is a <strong>random sample</strong> because the Python backend is not connected. 
                To generate a real model from your image, please run the provided <code>backend/server.py</code> file locally.
              </p>
            </div>
          </div>
        )}

        {/* Hero Section (only when Idle) */}
        {status === AppStatus.IDLE && (
          <div className="flex-1 flex flex-col items-center justify-center text-center max-w-3xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="space-y-4">
              <h1 className="text-5xl md:text-7xl font-bold tracking-tighter bg-clip-text text-transparent bg-gradient-to-b from-white to-white/40">
                Image to 3D. <br/> Instantly.
              </h1>
              <p className="text-lg text-neutral-400 max-w-xl mx-auto leading-relaxed">
                Generate production-ready 3D assets from a single image using Zero123++ and TripoSR.
              </p>
            </div>

            <div 
              className={`
                group relative w-full max-w-md aspect-[3/2] border-2 border-dashed rounded-2xl flex flex-col items-center justify-center gap-4 transition-all duration-300
                ${file ? 'border-indigo-500/50 bg-indigo-500/5' : 'border-neutral-800 hover:border-neutral-700 hover:bg-neutral-900/50'}
              `}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if(e.dataTransfer.files?.[0]) {
                  setFile(e.dataTransfer.files[0]);
                  const reader = new FileReader();
                  reader.onload = () => setPreviewUrl(reader.result as string);
                  reader.readAsDataURL(e.dataTransfer.files[0]);
                }
              }}
            >
              <input 
                type="file" 
                ref={fileInputRef}
                className="hidden" 
                accept="image/*"
                onChange={handleFileSelect}
              />

              {previewUrl ? (
                <div className="absolute inset-2 overflow-hidden rounded-xl">
                  <img src={previewUrl} className="w-full h-full object-contain" alt="Preview" />
                  <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                    <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>Change Image</Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="w-16 h-16 rounded-full bg-neutral-900 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                    <Upload className="w-8 h-8 text-neutral-500" />
                  </div>
                  <div className="text-center">
                    <p className="text-neutral-300 font-medium">Click to upload or drag & drop</p>
                    <p className="text-neutral-500 text-sm mt-1">PNG, JPG up to 10MB</p>
                  </div>
                  <Button variant="secondary" onClick={() => fileInputRef.current?.click()} className="mt-2">
                    Select Image
                  </Button>
                </>
              )}
            </div>
            
            {!isBackendOnline && (
              <div className="flex items-center gap-2 text-xs text-neutral-500 bg-neutral-900 px-3 py-1.5 rounded-md border border-white/5">
                <Terminal className="w-3 h-3" />
                <span>Backend Disconnected. Runs in Demo Mode.</span>
              </div>
            )}

            {file && (
              <div className="animate-in fade-in zoom-in duration-300">
                <Button 
                  onClick={handleGenerate} 
                  className="px-8 py-4 text-lg bg-white text-black hover:bg-gray-200 rounded-full font-bold shadow-[0_0_20px_rgba(255,255,255,0.2)] hover:shadow-[0_0_30px_rgba(255,255,255,0.3)] transition-all"
                  icon={<Sparkles className="w-5 h-5" />}
                >
                  Generate 3D Model
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Processing State */}
        {(status !== AppStatus.IDLE && status !== AppStatus.COMPLETED && status !== AppStatus.ERROR) && (
          <div className="flex-1 flex flex-col items-center justify-center max-w-4xl mx-auto w-full animate-in fade-in duration-500">
            <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              {/* Left: Input Preview */}
              <div className="relative aspect-square rounded-2xl overflow-hidden border border-white/10 bg-neutral-900">
                <img src={previewUrl || ''} className="w-full h-full object-cover opacity-50 blur-sm scale-110" alt="bg" />
                <img src={previewUrl || ''} className="absolute inset-0 w-full h-full object-contain p-8" alt="fg" />
                
                {/* Scanline Effect */}
                <div className="absolute inset-0 bg-gradient-to-b from-indigo-500/0 via-indigo-500/20 to-indigo-500/0 h-1/4 w-full animate-[scan_2s_ease-in-out_infinite]" />
              </div>

              {/* Right: Progress Steps */}
              <div className="space-y-6">
                 <div>
                    <h2 className="text-2xl font-bold mb-2">Reconstructing Reality</h2>
                    <p className="text-neutral-400">
                        {isBackendOnline ? 'Streaming data to local inference engine...' : 'Simulating pipeline stages (Demo Mode)...'}
                    </p>
                 </div>

                 <div className="space-y-4">
                    {/* Gemini Step */}
                     <div className="flex items-center gap-4 p-4 rounded-xl border border-white/5 bg-white/5">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${status === AppStatus.ANALYZING ? 'animate-pulse bg-indigo-500 text-white' : 'bg-green-500 text-black'}`}>
                        {status === AppStatus.ANALYZING ? <Sparkles className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                      </div>
                      <div>
                        <p className="font-medium text-sm">Semantic Analysis</p>
                        <p className="text-xs text-neutral-500">Gemini 2.5 Flash</p>
                      </div>
                    </div>

                    {PROCESSING_STEPS.map((step) => {
                      const isCompleted = completedSteps.includes(step.id);
                      const isCurrent = !isCompleted && 
                        ((status === AppStatus.PROCESSING_REMBG && step.id === 'rembg') ||
                         (status === AppStatus.PROCESSING_ZERO123 && step.id === 'zero123') ||
                         (status === AppStatus.PROCESSING_TRIPO && step.id === 'tripo') ||
                         (status === AppStatus.PROCESSING_TRIPO && step.id === 'cleanup' && completedSteps.includes('tripo'))); 

                      return (
                        <div key={step.id} className={`flex items-center gap-4 p-4 rounded-xl border transition-all duration-300 ${isCurrent ? 'border-indigo-500/50 bg-indigo-500/10' : 'border-white/5 bg-transparent'}`}>
                          <div className={`
                            w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold border
                            ${isCompleted ? 'bg-green-500 border-green-500 text-black' : 
                              isCurrent ? 'border-indigo-500 text-indigo-500 animate-spin' : 
                              'border-neutral-700 text-neutral-700'}
                          `}>
                            {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : isCurrent ? <Layers className="w-3 h-3" /> : null}
                          </div>
                          <span className={`${isCurrent ? 'text-white' : 'text-neutral-500'}`}>{step.label}</span>
                        </div>
                      );
                    })}
                 </div>
              </div>
            </div>
          </div>
        )}

        {/* Completed State */}
        {status === AppStatus.COMPLETED && modelData && (
          <div className="flex-1 flex flex-col h-full animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-3xl font-bold">{modelData.name}</h2>
                <p className="text-neutral-400 max-w-lg">{modelData.description}</p>
              </div>
              <div className="flex gap-3">
                 <Button variant="secondary" onClick={resetApp}>Generate Another</Button>
                 <Button icon={<Download className="w-4 h-4" />}>Download GLB</Button>
              </div>
            </div>

            <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-6 min-h-[500px]">
              {/* Viewer */}
              <div className="lg:col-span-2 rounded-2xl overflow-hidden shadow-2xl shadow-indigo-500/10">
                <Viewer modelUrl={modelData.url} />
              </div>

              {/* Details Panel */}
              <div className="bg-neutral-900/50 border border-white/5 rounded-2xl p-6 flex flex-col gap-6 backdrop-blur-sm">
                 <div>
                    <h3 className="text-sm font-semibold text-neutral-500 uppercase tracking-wider mb-4">Model Details</h3>
                    <div className="space-y-4">
                       <div className="flex justify-between py-3 border-b border-white/5">
                          <span className="text-neutral-400">Poly Count</span>
                          <span className="font-mono">{modelData.polyCount.toLocaleString()}</span>
                       </div>
                       <div className="flex justify-between py-3 border-b border-white/5">
                          <span className="text-neutral-400">Format</span>
                          <span className="font-mono">GLB (Binary glTF)</span>
                       </div>
                       <div className="flex justify-between py-3 border-b border-white/5">
                          <span className="text-neutral-400">Texture Size</span>
                          <span className="font-mono">2048x2048</span>
                       </div>
                    </div>
                 </div>

                 <div>
                   <h3 className="text-sm font-semibold text-neutral-500 uppercase tracking-wider mb-4">Source</h3>
                   <div className="aspect-square rounded-lg overflow-hidden border border-white/10 relative">
                     <img src={modelData.thumbnailUrl} className="w-full h-full object-cover" alt="Source" />
                   </div>
                 </div>
                 
                 <div className="mt-auto">
                    {showDemoWarning ? (
                        <div className="p-4 bg-orange-500/10 rounded-lg border border-orange-500/20 text-orange-200 text-xs flex gap-3">
                           <AlertCircle className="w-5 h-5 flex-shrink-0" />
                           <p><strong>Demo Mode:</strong> This result is simulated. The model shown is NOT from your image. Run the backend to generate real results.</p>
                        </div>
                    ) : (
                        <div className="p-4 bg-green-500/10 rounded-lg border border-green-500/20 text-green-200 text-xs flex gap-3">
                           <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                           <p><strong>Success:</strong> This model was generated locally using the Python backend.</p>
                        </div>
                    )}
                 </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
