const SUSPICIOUS_RENDERERS = [
  'swiftshader',
  'llvmpipe',
  'virtualbox',
  'vmware',
  'softpipe',
  'angle (llvm',
];

export default async function webglRenderer(): Promise<boolean> {
  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl') as WebGLRenderingContext) ||
      (canvas.getContext('experimental-webgl') as WebGLRenderingContext);

    if (!gl) return false; // webGLDisabled already catches this case

    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    if (!debugInfo) return false;

    const renderer =
      gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)?.toString().toLowerCase() || '';
    const vendor =
      gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL)?.toString().toLowerCase() || '';

    return SUSPICIOUS_RENDERERS.some(
      (s) => renderer.includes(s) || vendor.includes(s)
    );
  } catch (_) {
    return false; // don't penalize if extension unavailable
  }
}