export type GlContext = WebGL2RenderingContext | WebGLRenderingContext

export interface MeshUniforms {
  readonly canvasSize: WebGLUniformLocation | null
  readonly viewportSize: WebGLUniformLocation | null
  readonly zoom: WebGLUniformLocation | null
  readonly pan: WebGLUniformLocation | null
  readonly tex: WebGLUniformLocation | null
  readonly maskTex: WebGLUniformLocation | null
  readonly texelSize: WebGLUniformLocation | null
  readonly maskChannel: WebGLUniformLocation | null
  readonly invertMask: WebGLUniformLocation | null
  readonly ambientTint: WebGLUniformLocation | null
  readonly brightness: WebGLUniformLocation | null
  readonly saturation: WebGLUniformLocation | null
  readonly rimColor: WebGLUniformLocation | null
  readonly rimStrength: WebGLUniformLocation | null
  readonly mode: WebGLUniformLocation | null
}

export interface MeshProgramBundle {
  readonly program: WebGLProgram
  readonly uniforms: MeshUniforms
}

export interface ParticleUniforms {
  readonly canvasSize: WebGLUniformLocation | null
  readonly viewportSize: WebGLUniformLocation | null
  readonly zoom: WebGLUniformLocation | null
  readonly pan: WebGLUniformLocation | null
}

export interface ParticleProgramBundle {
  readonly program: WebGLProgram
  readonly uniforms: ParticleUniforms
}

export function isWebGL2(gl: GlContext): gl is WebGL2RenderingContext {
  return typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext
}

const MESH_VERT_GL2 = `#version 300 es
precision highp float;
layout(location = 0) in vec2 a_pos;
layout(location = 1) in vec2 a_uv;
layout(location = 2) in vec4 a_uvBounds;
layout(location = 3) in vec4 a_mulColor;
layout(location = 4) in vec4 a_scrColor;

uniform vec2 u_canvasSize;
uniform vec2 u_viewportSize;
uniform float u_zoom;
uniform vec2 u_pan;

out vec2 v_uv;
out vec2 v_clipPos;
out vec4 v_uvBounds;
out vec4 v_mulColor;
out vec4 v_scrColor;

void main() {
  v_uv = a_uv;
  v_uvBounds = a_uvBounds;
  v_mulColor = a_mulColor;
  v_scrColor = a_scrColor;

  float modelAspect = u_canvasSize.x / max(u_canvasSize.y, 1.0);
  float viewAspect = u_viewportSize.x / max(u_viewportSize.y, 1.0);

  float scaleX = viewAspect > modelAspect ? modelAspect / viewAspect : 1.0;
  float scaleY = viewAspect > modelAspect ? 1.0 : viewAspect / modelAspect;

  vec2 norm = (a_pos / max(u_canvasSize, vec2(1.0))) * 2.0 - 1.0;
  norm.y = -norm.y;

  vec2 fitted = vec2(norm.x * scaleX, norm.y * scaleY) * u_zoom + u_pan;
  v_clipPos = fitted * 0.5 + 0.5;
  gl_Position = vec4(fitted, 0.0, 1.0);
}
`

const MESH_VERT_GL1 = `
precision highp float;
attribute vec2 a_pos;
attribute vec2 a_uv;
attribute vec4 a_uvBounds;
attribute vec4 a_mulColor;
attribute vec4 a_scrColor;

uniform vec2 u_canvasSize;
uniform vec2 u_viewportSize;
uniform float u_zoom;
uniform vec2 u_pan;

varying vec2 v_uv;
varying vec2 v_clipPos;
varying vec4 v_uvBounds;
varying vec4 v_mulColor;
varying vec4 v_scrColor;

void main() {
  v_uv = a_uv;
  v_uvBounds = a_uvBounds;
  v_mulColor = a_mulColor;
  v_scrColor = a_scrColor;

  float modelAspect = u_canvasSize.x / max(u_canvasSize.y, 1.0);
  float viewAspect = u_viewportSize.x / max(u_viewportSize.y, 1.0);

  float scaleX = viewAspect > modelAspect ? modelAspect / viewAspect : 1.0;
  float scaleY = viewAspect > modelAspect ? 1.0 : viewAspect / modelAspect;

  vec2 norm = (a_pos / max(u_canvasSize, vec2(1.0))) * 2.0 - 1.0;
  norm.y = -norm.y;

  vec2 fitted = vec2(norm.x * scaleX, norm.y * scaleY) * u_zoom + u_pan;
  v_clipPos = fitted * 0.5 + 0.5;
  gl_Position = vec4(fitted, 0.0, 1.0);
}
`

const MESH_FRAG_BODY = `
uniform sampler2D u_tex;
uniform sampler2D u_maskTex;
uniform vec2 u_texelSize;
uniform vec4 u_maskChannel;
uniform int u_invertMask;
uniform vec3 u_ambientTint;
uniform float u_brightness;
uniform float u_saturation;
uniform vec3 u_rimColor;
uniform float u_rimStrength;
uniform int u_mode;

void main() {
  if (u_mode == 1) {
    OUT_COLOR = vec4(0.32, 0.78, 1.0, 0.44);
    return;
  }

  vec4 c = SAMPLE_TEX(u_tex, v_uv);
  if (u_mode == 2) {
    float ma = clamp(c.a * v_mulColor.a, 0.0, 1.0);
    if (ma <= 0.001) discard;
    OUT_COLOR = vec4(ma, ma, ma, ma);
    return;
  }

  if (c.a <= 0.002) discard;

  vec3 rgb = clamp(c.rgb / max(c.a, 0.0001), 0.0, 1.0);

  rgb *= v_mulColor.rgb;
  rgb = rgb + v_scrColor.rgb - rgb * v_scrColor.rgb;

  float luma = dot(rgb, vec3(0.2126, 0.7152, 0.0722));
  rgb = mix(vec3(luma), rgb, u_saturation);
  rgb *= u_ambientTint * u_brightness;

  if (u_rimStrength > 0.001) {
    vec2 uvA = clamp(v_uv + vec2(-1.5, -2.0) * u_texelSize, v_uvBounds.xy, v_uvBounds.zw);
    vec2 uvB = clamp(v_uv + vec2(1.5, -2.0) * u_texelSize, v_uvBounds.xy, v_uvBounds.zw);
    float aNeighbor = min(SAMPLE_TEX(u_tex, uvA).a, SAMPLE_TEX(u_tex, uvB).a);
    float rim = clamp(c.a - aNeighbor, 0.0, 1.0) * u_rimStrength;
    rgb = mix(rgb, min(vec3(1.0), rgb + u_rimColor * 0.75), rim);
  }

  rgb = clamp(rgb, 0.0, 1.0);
  float outA = c.a * v_mulColor.a;
  float maskSum = u_maskChannel.r + u_maskChannel.g + u_maskChannel.b + u_maskChannel.a;
  if (maskSum > 0.5) {
    float maskVal = dot(SAMPLE_TEX(u_maskTex, clamp(v_clipPos, vec2(0.0), vec2(1.0))), u_maskChannel);
    float maskFactor = u_invertMask != 0 ? (1.0 - maskVal) : maskVal;
    outA *= maskFactor;
    if (outA <= 0.002) discard;
  }
  OUT_COLOR = vec4(rgb * outA, outA);
}
`

const MESH_FRAG_GL2 = `#version 300 es
precision highp float;
in vec2 v_uv;
in vec2 v_clipPos;
in vec4 v_uvBounds;
in vec4 v_mulColor;
in vec4 v_scrColor;
out vec4 outColor;
#define SAMPLE_TEX texture
#define OUT_COLOR outColor
${MESH_FRAG_BODY}
`

const MESH_FRAG_GL1 = `
precision highp float;
varying vec2 v_uv;
varying vec2 v_clipPos;
varying vec4 v_uvBounds;
varying vec4 v_mulColor;
varying vec4 v_scrColor;
#define SAMPLE_TEX texture2D
#define OUT_COLOR gl_FragColor
${MESH_FRAG_BODY}
`

const PARTICLE_VERT_GL2 = `#version 300 es
precision highp float;
layout(location = 0) in vec2 a_pos;
layout(location = 1) in vec2 a_local;
layout(location = 2) in vec4 a_color;
layout(location = 3) in float a_shape;

uniform vec2 u_canvasSize;
uniform vec2 u_viewportSize;
uniform float u_zoom;
uniform vec2 u_pan;

out vec2 v_local;
out vec4 v_color;
out float v_shape;

void main() {
  v_local = a_local;
  v_color = a_color;
  v_shape = a_shape;

  float modelAspect = u_canvasSize.x / max(u_canvasSize.y, 1.0);
  float viewAspect = u_viewportSize.x / max(u_viewportSize.y, 1.0);
  float scaleX = viewAspect > modelAspect ? modelAspect / viewAspect : 1.0;
  float scaleY = viewAspect > modelAspect ? 1.0 : viewAspect / modelAspect;

  vec2 norm = (a_pos / max(u_canvasSize, vec2(1.0))) * 2.0 - 1.0;
  norm.y = -norm.y;
  vec2 fitted = vec2(norm.x * scaleX, norm.y * scaleY) * u_zoom + u_pan;
  gl_Position = vec4(fitted, 0.0, 1.0);
}
`

const PARTICLE_VERT_GL1 = `
precision highp float;
attribute vec2 a_pos;
attribute vec2 a_local;
attribute vec4 a_color;
attribute float a_shape;

uniform vec2 u_canvasSize;
uniform vec2 u_viewportSize;
uniform float u_zoom;
uniform vec2 u_pan;

varying vec2 v_local;
varying vec4 v_color;
varying float v_shape;

void main() {
  v_local = a_local;
  v_color = a_color;
  v_shape = a_shape;

  float modelAspect = u_canvasSize.x / max(u_canvasSize.y, 1.0);
  float viewAspect = u_viewportSize.x / max(u_viewportSize.y, 1.0);
  float scaleX = viewAspect > modelAspect ? modelAspect / viewAspect : 1.0;
  float scaleY = viewAspect > modelAspect ? 1.0 : viewAspect / modelAspect;

  vec2 norm = (a_pos / max(u_canvasSize, vec2(1.0))) * 2.0 - 1.0;
  norm.y = -norm.y;
  vec2 fitted = vec2(norm.x * scaleX, norm.y * scaleY) * u_zoom + u_pan;
  gl_Position = vec4(fitted, 0.0, 1.0);
}
`

const PARTICLE_FRAG_BODY = `
float segDist(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
  return length(pa - ba * h);
}

void main() {
  vec2 p = v_local;
  vec3 col = v_color.rgb;
  float mask = 0.0;

  if (v_shape < 0.5) {
    vec2 box = abs(p) - vec2(0.72, 0.92);
    float d = max(box.x, box.y);
    mask = 1.0 - smoothstep(-0.08, 0.06, d);
    float border = smoothstep(-0.20, -0.05, d);
    float crease = 0.92 + 0.08 * (1.0 - abs(p.x));
    col = mix(col * crease, vec3(0.95, 0.80, 0.42), border * 0.48);
  } else if (v_shape < 1.5) {
    vec2 ap = abs(p);
    float star = pow(ap.x, 0.55) + pow(ap.y, 0.55);
    float core = 1.0 - smoothstep(0.0, 0.45, length(p));
    mask = max(1.0 - smoothstep(0.68, 0.96, star), core * 0.9);
    col = mix(col, vec3(1.0, 0.99, 0.94), core * 0.65);
  } else if (v_shape < 2.5) {
    float taper = mix(0.24, 0.62, clamp((p.y + 0.95) * 0.55, 0.0, 1.0));
    float d = length(vec2(p.x / max(taper, 0.1), (p.y - 0.12) * 0.92));
    float tipClip = smoothstep(-1.0, -0.65, p.y);
    mask = (1.0 - smoothstep(0.72, 1.0, d)) * tipClip;
    float sheen = 1.0 - smoothstep(0.0, 0.42, length(p - vec2(-0.14, 0.2)));
    col = mix(col, vec3(0.92, 0.97, 1.0), sheen * 0.45);
  } else {
    float dTop = segDist(p, vec2(-0.56, -0.58), vec2(0.56, -0.58));
    float dDiag = segDist(p, vec2(0.56, -0.58), vec2(-0.56, 0.58));
    float dBot = segDist(p, vec2(-0.56, 0.58), vec2(0.56, 0.58));
    float d = min(min(dTop, dDiag), dBot);
    mask = 1.0 - smoothstep(0.14, 0.28, d);
  }

  float a = mask * v_color.a;
  if (a <= 0.004) discard;
  OUT_COLOR = vec4(col * a, a);
}
`

const PARTICLE_FRAG_GL2 = `#version 300 es
precision highp float;
in vec2 v_local;
in vec4 v_color;
in float v_shape;
out vec4 outColor;
#define OUT_COLOR outColor
${PARTICLE_FRAG_BODY}
`

const PARTICLE_FRAG_GL1 = `
precision highp float;
varying vec2 v_local;
varying vec4 v_color;
varying float v_shape;
#define OUT_COLOR gl_FragColor
${PARTICLE_FRAG_BODY}
`

function compileShader(gl: GlContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type)
  if (!shader) throw new Error('Failed to create WebGL shader')
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) ?? 'unknown'
    gl.deleteShader(shader)
    throw new Error(`Shader compile error: ${info}`)
  }
  return shader
}

function linkProgram(
  gl: GlContext,
  vertSrc: string,
  fragSrc: string,
  attribs: readonly [number, string][],
): WebGLProgram {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc)
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc)
  const program = gl.createProgram()
  if (!program) {
    gl.deleteShader(vs)
    gl.deleteShader(fs)
    throw new Error('Failed to create WebGL program')
  }
  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  for (const [loc, name] of attribs) {
    gl.bindAttribLocation(program, loc, name)
  }
  gl.linkProgram(program)
  gl.deleteShader(vs)
  gl.deleteShader(fs)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(program) ?? 'unknown'
    gl.deleteProgram(program)
    throw new Error(`Program link error: ${info}`)
  }
  return program
}

export function createMeshProgram(gl: GlContext, gl2: boolean): MeshProgramBundle {
  const program = linkProgram(
    gl,
    gl2 ? MESH_VERT_GL2 : MESH_VERT_GL1,
    gl2 ? MESH_FRAG_GL2 : MESH_FRAG_GL1,
    [
      [0, 'a_pos'],
      [1, 'a_uv'],
      [2, 'a_uvBounds'],
      [3, 'a_mulColor'],
      [4, 'a_scrColor'],
    ],
  )
  return {
    program,
    uniforms: {
      canvasSize: gl.getUniformLocation(program, 'u_canvasSize'),
      viewportSize: gl.getUniformLocation(program, 'u_viewportSize'),
      zoom: gl.getUniformLocation(program, 'u_zoom'),
      pan: gl.getUniformLocation(program, 'u_pan'),
      tex: gl.getUniformLocation(program, 'u_tex'),
      maskTex: gl.getUniformLocation(program, 'u_maskTex'),
      texelSize: gl.getUniformLocation(program, 'u_texelSize'),
      maskChannel: gl.getUniformLocation(program, 'u_maskChannel'),
      invertMask: gl.getUniformLocation(program, 'u_invertMask'),
      ambientTint: gl.getUniformLocation(program, 'u_ambientTint'),
      brightness: gl.getUniformLocation(program, 'u_brightness'),
      saturation: gl.getUniformLocation(program, 'u_saturation'),
      rimColor: gl.getUniformLocation(program, 'u_rimColor'),
      rimStrength: gl.getUniformLocation(program, 'u_rimStrength'),
      mode: gl.getUniformLocation(program, 'u_mode'),
    },
  }
}

export function createParticleProgram(gl: GlContext, gl2: boolean): ParticleProgramBundle {
  const program = linkProgram(
    gl,
    gl2 ? PARTICLE_VERT_GL2 : PARTICLE_VERT_GL1,
    gl2 ? PARTICLE_FRAG_GL2 : PARTICLE_FRAG_GL1,
    [
      [0, 'a_pos'],
      [1, 'a_local'],
      [2, 'a_color'],
      [3, 'a_shape'],
    ],
  )
  return {
    program,
    uniforms: {
      canvasSize: gl.getUniformLocation(program, 'u_canvasSize'),
      viewportSize: gl.getUniformLocation(program, 'u_viewportSize'),
      zoom: gl.getUniformLocation(program, 'u_zoom'),
      pan: gl.getUniformLocation(program, 'u_pan'),
    },
  }
}
