// Resolve files in public/ against Vite's deployment base.
// Node-based local checks do not define import.meta.env.
export function publicAsset(path){
  if(!path || !path.startsWith('/')) return path;
  return `${import.meta.env?.BASE_URL ?? '/'}${path.slice(1)}`;
}
