import type { HatCanvas, HatStripFactory } from "./_hat-strip.types";

import { hatContentBox, hatFrameSide, hatStoredBox } from "./_hat-frame-box.util";
import { createHatFrameContext, paintHatFrame } from "./_hat-frame-paint.util";

type Rect = readonly [x: number, y: number, width: number, height: number];

const wholeRect: Rect = [0, 0, 1, 1];
const wholeTarget: Rect = [-1, -1, 2, 2];

const vertexShader = `#version 300 es
uniform vec4 target;
uniform vec4 source;
out vec2 at;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  at = source.xy + corner * source.zw;
  gl_Position = vec4(target.xy + corner * target.zw, 0, 1);
}`;

const fragmentHead = `#version 300 es
precision highp float;
precision highp sampler2D;
const float neutral = 128.0 / 255.0;
const vec3 weights = vec3(0.299, 0.587, 0.114);
in vec2 at;
`;

const lightShader = `${fragmentHead}
uniform sampler2D frame;
out vec4 stored;
void main() {
  stored = vec4(dot(texture(frame, at).rgb, weights));
}`;

const tintShader = `${fragmentHead}
uniform sampler2D frame;
out vec4 stored;
void main() {
  vec3 colour = texture(frame, at).rgb;
  vec2 tint = (colour.br - dot(colour, weights)) / vec2(1.772, 1.402);
  stored = vec4(tint + neutral, 0, 1);
}`;

const pictureShader = `${fragmentHead}
uniform sampler2D fromLight;
uniform sampler2D fromTint;
uniform sampler2D toLight;
uniform sampler2D toTint;
uniform float share;
out vec4 shown;
void main() {
  float light = mix(texture(fromLight, at).r, texture(toLight, at).r, share);
  vec2 tint = mix(texture(fromTint, at).rg, texture(toTint, at).rg, share) - neutral;
  shown = vec4(
    light + 1.402 * tint.y,
    light - 0.344136 * tint.x - 0.714136 * tint.y,
    light + 1.772 * tint.x,
    1
  );
}`;

function createPass(gl: WebGL2RenderingContext, fragmentShader: string) {
  const program = gl.createProgram();

  for (const [type, code] of [
    [gl.VERTEX_SHADER, vertexShader],
    [gl.FRAGMENT_SHADER, fragmentShader],
  ] as const) {
    const shader = gl.createShader(type);

    if (!shader) continue;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);

  const source = gl.getUniformLocation(program, "source");
  const target = gl.getUniformLocation(program, "target");

  return {
    program,
    run: (from: Rect, to: Rect) => {
      gl.uniform4fv(source, from);
      gl.uniform4fv(target, to);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}

function createTexture(gl: WebGL2RenderingContext) {
  const texture = gl.createTexture();

  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  return texture;
}

/**
 * Keeps the frames on the GPU the way WebP stores them, light at full size and tint at half
 * size: 1.5 bytes a pixel in place of 4. Showing a frame, or a mix of two, is one draw call.
 *
 * One texture pair per frame, not a texture array: array layers as render targets fail on some
 * Android drivers, and Firefox dropped them from its own renderer for that.
 */
export function openHatWebGl(canvas: HatCanvas): HatStripFactory | null {
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    depth: false,
  }) as WebGL2RenderingContext | null;

  if (!gl) return null;

  const lightPass = createPass(gl, lightShader);
  const tintPass = createPass(gl, tintShader);
  const picturePass = createPass(gl, pictureShader);
  const shareUniform = gl.getUniformLocation(picturePass.program, "share");

  gl.useProgram(picturePass.program);
  for (const [unit, name] of ["fromLight", "fromTint", "toLight", "toTint"].entries()) {
    gl.uniform1i(gl.getUniformLocation(picturePass.program, name), unit);
  }

  // White, not transparent black: multiply lets white through, so the stage stays empty.
  gl.clearColor(1, 1, 1, 1);

  return {
    maxSide: hatFrameSide,
    open: (side) => {
      const scale = side / hatFrameSide;
      const box = hatStoredBox(side);
      const frames = new Map<number, { light: WebGLTexture; tint: WebGLTexture }>();
      const framebuffer = gl.createFramebuffer();

      const upload = createTexture(gl);

      // Below half of the size a plain linear read skips pixels, so a 2D canvas shrinks the frame.
      const shrink = scale < 0.5 ? createHatFrameContext(side) : null;
      const storedSource: Rect = shrink
        ? wholeRect
        : [
            (box.left / scale - hatContentBox.left) / hatContentBox.width,
            (box.top / scale - hatContentBox.top) / hatContentBox.height,
            box.width / scale / hatContentBox.width,
            box.height / scale / hatContentBox.height,
          ];

      const shownTarget: Rect = [
        (2 * box.left) / side - 1,
        1 - (2 * box.top) / side,
        (2 * box.width) / side,
        (-2 * box.height) / side,
      ];

      const storePart = (pass: typeof lightPass, format: GLenum, divisor: number) => {
        const width = box.width / divisor;
        const height = box.height / divisor;
        const texture = createTexture(gl);

        gl.texStorage2D(gl.TEXTURE_2D, 1, format, width, height);
        gl.bindTexture(gl.TEXTURE_2D, upload);
        gl.framebufferTexture2D(
          gl.FRAMEBUFFER,
          gl.COLOR_ATTACHMENT0,
          gl.TEXTURE_2D,
          texture,
          0,
        );
        gl.viewport(0, 0, width, height);
        gl.useProgram(pass.program);
        pass.run(storedSource, wholeTarget);

        return texture;
      };

      return {
        dispose: () => {
          gl.deleteFramebuffer(framebuffer);
          gl.deleteTexture(upload);
          for (const { light, tint } of frames.values()) {
            gl.deleteTexture(light);
            gl.deleteTexture(tint);
          }
          frames.clear();
        },
        draw: ({ from, mix, to }) => {
          const first = frames.get(from);
          const second = frames.get(to);

          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          gl.viewport(0, 0, canvas.width, canvas.height);
          gl.clear(gl.COLOR_BUFFER_BIT);

          if (!first || !second) return;
          for (const [unit, texture] of [
            first.light,
            first.tint,
            second.light,
            second.tint,
          ].entries()) {
            gl.activeTexture(gl.TEXTURE0 + unit);
            gl.bindTexture(gl.TEXTURE_2D, texture);
          }
          gl.useProgram(picturePass.program);
          gl.uniform1f(shareUniform, mix);
          picturePass.run(wholeRect, shownTarget);
        },
        store: (index, bitmap) => {
          if (shrink) paintHatFrame(shrink, bitmap, side);

          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, upload);
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA8,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            shrink?.canvas ?? bitmap,
          );

          gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
          const light = storePart(lightPass, gl.R8, 1);
          const tint = storePart(tintPass, gl.RG8, 2);

          if (gl.getError() !== gl.NO_ERROR) {
            gl.deleteTexture(light);
            gl.deleteTexture(tint);

            return false;
          }
          frames.set(index, { light, tint });

          return true;
        },
      };
    },
  };
}
