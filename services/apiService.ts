import { ModelData } from '../types';

const API_BASE_URL = 'http://localhost:8000';

export const checkBackendHealth = async (): Promise<boolean> => {
  try {
    const response = await fetch(`${API_BASE_URL}/health`, { 
        method: 'GET',
        signal: AbortSignal.timeout(2000) 
    });
    return response.ok;
  } catch (error) {
    return false;
  }
};

export const generateModel = async (file: File): Promise<ModelData> => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE_URL}/api/generate`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error('Generation failed');
  }

  const data = await response.json();
  
  return {
    id: data.task_id,
    name: "Generated Model",
    description: "Reconstructed from uploaded image",
    url: data.model_url,
    thumbnailUrl: URL.createObjectURL(file),
    polyCount: 0 // Backend could return this
  };
};
