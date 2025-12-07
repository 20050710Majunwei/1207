export enum AppStatus {
  IDLE = 'IDLE',
  ANALYZING = 'ANALYZING', // Gemini analysis
  UPLOADING = 'UPLOADING',
  PROCESSING_REMBG = 'PROCESSING_REMBG', // Background Removal
  PROCESSING_ZERO123 = 'PROCESSING_ZERO123', // Multi-view generation
  PROCESSING_TRIPO = 'PROCESSING_TRIPO', // Mesh Reconstruction
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}

export interface ProcessingStep {
  id: string;
  label: string;
  status: 'pending' | 'active' | 'completed';
}

export interface ModelData {
  id: string;
  name: string;
  description: string;
  url: string; // URL to the GLB file
  thumbnailUrl: string;
  polyCount: number;
}

export interface GenerationConfig {
  removeBackground: boolean;
  simplifyMesh: boolean;
  format: 'glb' | 'obj';
}