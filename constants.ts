
export const SAMPLE_MODELS = [
  {
    name: "Damaged Helmet",
    url: "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/DamagedHelmet/glTF-Binary/DamagedHelmet.glb"
  },
  {
    name: "Robot Expressive",
    url: "https://raw.githubusercontent.com/mrdoob/three.js/master/examples/models/gltf/RobotExpressive/RobotExpressive.glb"
  }
];

// In a real app, this would be the actual backend endpoint
export const API_ENDPOINT = "/api/v1/generate";

export const PROCESSING_STEPS = [
  { id: 'rembg', label: 'Removing Background (Rembg/MODNet)' },
  { id: 'zero123', label: 'Generating Multi-Views (Zero123++)' },
  { id: 'tripo', label: 'Reconstructing Mesh (TripoSR)' },
  { id: 'cleanup', label: 'Mesh Cleanup & Texturing' }
];
