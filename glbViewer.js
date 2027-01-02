// Zero-Dependency Native WebGL1 .glb Viewer for CMS (100% offline, matches Mini Game parser 1:1)
(function () {
  function readUint32LE(view, offset) {
    return view.getUint32(offset, true);
  }
  function getCompCount(type) {
    if (type === 'VEC2') return 2;
    if (type === 'VEC3') return 3;
    if (type === 'VEC4') return 4;
    return 1;
  }
  function readAccessor(gltf, binBuffer, accessorIdx) {
    if (accessorIdx === undefined || accessorIdx === null) return null;
    const acc = gltf.accessors[accessorIdx];
    const bv = gltf.bufferViews[acc.bufferView];
    const byteOffset = (bv.byteOffset || 0) + (acc.byteOffset || 0);
    const compCount = getCompCount(acc.type);
    const count = acc.count * compCount;
    const byteStride = bv.byteStride || 0;
    if (acc.componentType === 5126) {
      if (!byteStride || byteStride === compCount * 4) {
        return new Float32Array(binBuffer.slice(byteOffset, byteOffset + count * 4));
      }
      const out = new Float32Array(count);
      const dv = new DataView(binBuffer);
      for (let i = 0; i < acc.count; i++) {
        const base = byteOffset + i * byteStride;
        for (let c = 0; c < compCount; c++) out[i * compCount + c] = dv.getFloat32(base + c * 4, true);
      }
      return out;
    }
    if (acc.componentType === 5123) return new Uint16Array(binBuffer.slice(byteOffset, byteOffset + count * 2));
    if (acc.componentType === 5125) {
      const u32 = new Uint32Array(binBuffer.slice(byteOffset, byteOffset + count * 4));
      const u16 = new Uint16Array(u32.length);
      for (let i = 0; i < u32.length; i++) u16[i] = u32[i];
      return u16;
    }
    if (acc.componentType === 5121) {
      const u8 = new Uint8Array(binBuffer.slice(byteOffset, byteOffset + count));
      const u16 = new Uint16Array(u8.length);
      for (let i = 0; i < u8.length; i++) u16[i] = u8[i];
      return u16;
    }
    return null;
  }

  function parseGLB(arrayBuffer) {
    const view = new DataView(arrayBuffer);
    if (readUint32LE(view, 0) !== 0x46546c67) throw new Error('无效的 GLB 文件头');
    const totalLen = readUint32LE(view, 8);
    let offset = 12, gltf = null, binBuffer = null;
    const decoder = new TextDecoder('utf-8');
    while (offset < totalLen && offset + 8 <= arrayBuffer.byteLength) {
      const chunkLen = readUint32LE(view, offset);
      const chunkType = readUint32LE(view, offset + 4);
      offset += 8;
      if (chunkType === 0x4e4f534a) gltf = JSON.parse(decoder.decode(new Uint8Array(arrayBuffer, offset, chunkLen)));
      else if (chunkType === 0x004e4942) binBuffer = arrayBuffer.slice(offset, offset + chunkLen);
      offset += chunkLen;
    }
    if (!gltf || !binBuffer || !gltf.meshes || !gltf.meshes.length) throw new Error('GLB 缺少网格数据');
    const prim = gltf.meshes[0].primitives[0];
    const positions = readAccessor(gltf, binBuffer, prim.attributes.POSITION);
    let normals = prim.attributes.NORMAL !== undefined ? readAccessor(gltf, binBuffer, prim.attributes.NORMAL) : null;
    let indices = prim.indices !== undefined ? readAccessor(gltf, binBuffer, prim.indices) : null;
    if (!indices) {
      const vc = positions.length / 3;
      indices = new Uint16Array(vc);
      for (let i = 0; i < vc; i++) indices[i] = i;
    }
    if (!normals) {
      normals = new Float32Array(positions.length);
      for (let i = 0; i < indices.length; i += 3) {
        const a = indices[i] * 3, b = indices[i + 1] * 3, c = indices[i + 2] * 3;
        const abx = positions[b] - positions[a], aby = positions[b + 1] - positions[a + 1], abz = positions[b + 2] - positions[a + 2];
        const acx = positions[c] - positions[a], acy = positions[c + 1] - positions[a + 1], acz = positions[c + 2] - positions[a + 2];
        const nx = aby * acz - abz * acy, ny = abz * acx - abx * acz, nz = abx * acy - aby * acx;
        normals[a] += nx; normals[a + 1] += ny; normals[a + 2] += nz;
        normals[b] += nx; normals[b + 1] += ny; normals[b + 2] += nz;
        normals[c] += nx; normals[c + 1] += ny; normals[c + 2] += nz;
      }
      for (let i = 0; i < normals.length; i += 3) {
        const l = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
        normals[i] /= l; normals[i + 1] /= l; normals[i + 2] /= l;
      }
    }
    return { positions, normals, indices };
  }

  function mat4Perspective(fov, aspect, near, far) {
    const f = 1 / Math.tan(fov / 2), nf = 1 / (near - far);
    return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
  }
  function mat4LookAt(eye, target, up) {
    let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
    let zl = Math.hypot(zx, zy, zz) || 1; zx /= zl; zy /= zl; zz /= zl;
    let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
    let xl = Math.hypot(xx, xy, xz) || 1; xx /= xl; xy /= xl; xz /= xl;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return new Float32Array([
      xx, yx, zx, 0,
      xy, yy, zy, 0,
      xz, yz, zz, 0,
      -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
      -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
      -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
      1,
    ]);
  }
  function mat4Mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        o[c * 4 + r] =
          a[0 * 4 + r] * b[c * 4 + 0] +
          a[1 * 4 + r] * b[c * 4 + 1] +
          a[2 * 4 + r] * b[c * 4 + 2] +
          a[3 * 4 + r] * b[c * 4 + 3];
      }
    }
    return o;
  }

  function compileShader(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }

  window.mountGlbViewer = async function mountGlbViewer(container, url) {
    const apiBase = window.CMS_API_BASE || '';
    const token = localStorage.getItem('cms_token') || '';
    const fetchUrl = /^https?:\/\//i.test(url)
      ? `${apiBase}/api/proxy-glb?url=${encodeURIComponent(url)}`
      : url;
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const res = await fetch(fetchUrl, { credentials: 'include', headers });
    if (!res.ok) throw new Error(`下载模型失败 (HTTP ${res.status})`);
    const buf = await res.arrayBuffer();
    const geo = parseGLB(buf);

    // Center & normalize scale
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (let i = 0; i < geo.positions.length; i += 3) {
      const x = geo.positions[i], y = geo.positions[i + 1], z = geo.positions[i + 2];
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, cz = (minZ + maxZ) / 2;
    const maxSpan = Math.max(maxX - minX, maxY - minY, maxZ - minZ, 0.001);
    const scale = 2.0 / maxSpan;
    const normPos = new Float32Array(geo.positions.length);
    for (let i = 0; i < geo.positions.length; i += 3) {
      normPos[i] = (geo.positions[i] - cx) * scale;
      normPos[i + 1] = (geo.positions[i + 1] - cy) * scale;
      normPos[i + 2] = (geo.positions[i + 2] - cz) * scale;
    }

    container.innerHTML = '';
    const canvas = document.createElement('canvas');
    const w = container.clientWidth || 720;
    const h = container.clientHeight || 420;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    canvas.style.cursor = 'grab';
    container.appendChild(canvas);

    const gl = canvas.getContext('webgl', { antialias: true, alpha: true });
    if (!gl) throw new Error('浏览器不支持 WebGL');

    const vs = compileShader(gl, gl.VERTEX_SHADER, `
      attribute vec3 aPos;
      attribute vec3 aNorm;
      uniform mat4 uVP;
      varying vec3 vN;
      varying vec3 vP;
      void main() {
        vN = normalize(aNorm);
        vP = aPos;
        gl_Position = uVP * vec4(aPos, 1.0);
      }
    `);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, `
      precision mediump float;
      varying vec3 vN;
      varying vec3 vP;
      uniform vec3 uEye;
      void main() {
        vec3 N = normalize(vN);
        vec3 V = normalize(uEye - vP);
        vec3 L1 = normalize(vec3(0.6, 0.9, 0.8));
        vec3 L2 = normalize(vec3(-0.7, -0.3, -0.5));
        float d1 = max(dot(N, L1) * 0.65 + 0.35, 0.0);
        float d2 = max(dot(N, L2), 0.0) * 0.25;
        vec3 H = normalize(L1 + V);
        float spec = pow(max(dot(N, H), 0.0), 28.0) * 0.30;
        float rim = pow(1.0 - max(dot(N, V), 0.0), 2.5) * 0.18;
        vec3 base = vec3(0.95, 0.82, 0.58);
        vec3 col = base * (0.34 + 0.72 * d1 + d2) + vec3(1.0, 0.96, 0.88) * (spec + rim);
        gl_FragColor = vec4(col, 1.0);
      }
    `);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, normPos, gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);

    const normBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
    gl.bufferData(gl.ARRAY_BUFFER, geo.normals, gl.STATIC_DRAW);
    const aNorm = gl.getAttribLocation(prog, 'aNorm');
    gl.enableVertexAttribArray(aNorm);
    gl.vertexAttribPointer(aNorm, 3, gl.FLOAT, false, 0, 0);

    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.indices, gl.STATIC_DRAW);

    const uVP = gl.getUniformLocation(prog, 'uVP');
    const uEye = gl.getUniformLocation(prog, 'uEye');

    let yaw = 0.55, pitch = 0.35, dist = 3.6;
    let dragging = false, lx = 0, ly = 0;

    canvas.onpointerdown = (e) => { dragging = true; lx = e.clientX; ly = e.clientY; canvas.style.cursor = 'grabbing'; canvas.setPointerCapture(e.pointerId); };
    canvas.onpointermove = (e) => {
      if (!dragging) return;
      yaw -= (e.clientX - lx) * 0.01;
      pitch = Math.max(-1.35, Math.min(1.35, pitch + (e.clientY - ly) * 0.01));
      lx = e.clientX; ly = e.clientY;
    };
    canvas.onpointerup = () => { dragging = false; canvas.style.cursor = 'grab'; };
    canvas.onwheel = (e) => { e.preventDefault(); dist = Math.max(1.8, Math.min(8.0, dist + e.deltaY * 0.003)); };

    let alive = true;
    function frame() {
      if (!alive || !canvas.isConnected) return;
      if (!dragging) yaw += 0.004;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0.953, 0.925, 0.878, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      const eye = [Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist];
      const vp = mat4Mul(mat4Perspective((38 * Math.PI) / 180, w / h, 0.1, 40), mat4LookAt(eye, [0, 0, 0], [0, 1, 0]));
      gl.uniformMatrix4fv(uVP, false, vp);
      gl.uniform3fv(uEye, eye);
      gl.drawElements(gl.TRIANGLES, geo.indices.length, gl.UNSIGNED_SHORT, 0);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    return {
      verts: geo.positions.length / 3,
      tris: geo.indices.length / 3,
      sizeKB: (buf.byteLength / 1024).toFixed(1),
      dispose() { alive = false; },
    };
  };

  // Capture a 256x256 transparent PNG snapshot composing:
  // .glb model + outer sugar-shell texture (triplanar) + 3D sprinkles + face sticker
  window.captureComposedSnapshot = async function captureComposedSnapshot(opts = {}) {
    const {
      modelUrl,
      shellTexUrl,
      faceUrl,
      rimColor = [0.76, 0.48, 0.14],
      showSprinkles = false,
      size = 256,
    } = opts;
    if (!modelUrl) throw new Error('请先配置 3D 捏捏本体 (.glb)');

    const apiBase = window.CMS_API_BASE || '';
    const token = localStorage.getItem('cms_token') || '';
    const fetchUrl = /^https?:\/\//i.test(modelUrl)
      ? `${apiBase}/api/proxy-glb?url=${encodeURIComponent(modelUrl)}`
      : modelUrl;
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const res = await fetch(fetchUrl, { credentials: 'include', headers });
    if (!res.ok) throw new Error(`下载模型失败 (HTTP ${res.status})`);
    const geo = parseGLB(await res.arrayBuffer());

    // Normalize & center mesh
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (let i = 0; i < geo.positions.length; i += 3) {
      const x = geo.positions[i], y = geo.positions[i + 1], z = geo.positions[i + 2];
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, cz = (minZ + maxZ) / 2;
    const maxSpan = Math.max(maxX - minX, maxY - minY, maxZ - minZ, 0.001);
    const scale = 2.0 / maxSpan;
    const normPos = new Float32Array(geo.positions.length);
    for (let i = 0; i < geo.positions.length; i += 3) {
      normPos[i] = (geo.positions[i] - cx) * scale;
      normPos[i + 1] = (geo.positions[i + 1] - cy) * scale;
      normPos[i + 2] = (geo.positions[i + 2] - cz) * scale;
    }

    const loadImgSafe = (src) => new Promise((resolve) => {
      if (!src) return resolve(null);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
    const [shellImg, faceImg] = await Promise.all([loadImgSafe(shellTexUrl), loadImgSafe(faceUrl)]);

    const glCanvas = document.createElement('canvas');
    glCanvas.width = size;
    glCanvas.height = size;
    const gl = glCanvas.getContext('webgl', { antialias: true, alpha: true, preserveDrawingBuffer: true });
    if (!gl) throw new Error('浏览器不支持 WebGL');

    const vs = compileShader(gl, gl.VERTEX_SHADER, `
      attribute vec3 aPos;
      attribute vec3 aNorm;
      uniform mat4 uVP;
      varying vec3 vN;
      varying vec3 vP;
      void main() {
        vN = normalize(aNorm);
        vP = aPos;
        gl_Position = uVP * vec4(aPos, 1.0);
      }
    `);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, `
      precision mediump float;
      varying vec3 vN;
      varying vec3 vP;
      uniform vec3 uEye;
      uniform vec3 uColor;
      uniform sampler2D uTex;
      uniform float uUseTex;
      void main() {
        vec3 N = normalize(vN);
        vec3 V = normalize(uEye - vP);
        vec3 L1 = normalize(vec3(-0.5, 0.85, 0.75));
        vec3 L2 = normalize(vec3(0.5, -0.4, 0.45));
        vec3 base = uColor;
        if (uUseTex > 0.5) {
          vec3 b = pow(abs(N), vec3(4.0));
          b /= max(b.x + b.y + b.z, 0.0001);
          vec3 tx = texture2D(uTex, fract(vP.zy * 0.45 + 0.5)).rgb;
          vec3 ty = texture2D(uTex, fract(vP.xz * 0.45 + 0.5)).rgb;
          vec3 tz = texture2D(uTex, fract(vP.xy * 0.45 + 0.5)).rgb;
          base = tx * b.x + ty * b.y + tz * b.z;
        }
        float d1 = max(dot(N, L1) * 0.65 + 0.35, 0.0);
        float d2 = max(dot(N, L2), 0.0) * 0.22;
        vec3 H = normalize(L1 + V);
        float spec = pow(max(dot(N, H), 0.0), 26.0) * 0.30;
        float rim = pow(1.0 - max(dot(N, V), 0.0), 2.4) * 0.16;
        vec3 col = base * (0.38 + 0.70 * d1 + d2) + vec3(1.0, 0.96, 0.88) * (spec + rim);
        gl_FragColor = vec4(col, 1.0);
      }
    `);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, normPos, gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);

    const normBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
    gl.bufferData(gl.ARRAY_BUFFER, geo.normals, gl.STATIC_DRAW);
    const aNorm = gl.getAttribLocation(prog, 'aNorm');
    gl.enableVertexAttribArray(aNorm);
    gl.vertexAttribPointer(aNorm, 3, gl.FLOAT, false, 0, 0);

    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.indices, gl.STATIC_DRAW);

    let useTex = 0.0;
    if (shellImg) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, shellImg);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      useTex = 1.0;
    }

    gl.viewport(0, 0, size, size);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);

    const eye = [0.42, 0.72, 3.1];
    const vp = mat4Mul(mat4Perspective((38 * Math.PI) / 180, 1, 0.1, 20), mat4LookAt(eye, [0, 0, 0], [0, 1, 0]));
    gl.uniformMatrix4fv(gl.getUniformLocation(prog, 'uVP'), false, vp);
    gl.uniform3fv(gl.getUniformLocation(prog, 'uEye'), eye);
    gl.uniform3fv(gl.getUniformLocation(prog, 'uColor'), rimColor);
    gl.uniform1f(gl.getUniformLocation(prog, 'uUseTex'), useTex);
    gl.drawElements(gl.TRIANGLES, geo.indices.length, gl.UNSIGNED_SHORT, 0);

    // Composite onto 2D canvas with optional 3D sprinkles & face sticker decal
    const out = document.createElement('canvas');
    out.width = size;
    out.height = size;
    const octx = out.getContext('2d');
    octx.drawImage(glCanvas, 0, 0);

    if (showSprinkles) {
      const palette = ['#ff85a2', '#ffd166', '#5ec8f2', '#70e094', '#ff9b54', '#fffdf5'];
      const spots = [
        [0.34, 0.28, -0.3], [0.45, 0.24, 0.4], [0.58, 0.26, -0.6], [0.68, 0.31, 0.25],
        [0.27, 0.37, 0.5],  [0.39, 0.34, -0.2], [0.51, 0.33, 0.7],  [0.63, 0.36, -0.4],
        [0.73, 0.41, 0.1],  [0.31, 0.46, -0.5], [0.44, 0.41, 0.3],  [0.57, 0.43, -0.2],
        [0.66, 0.47, 0.6],  [0.36, 0.52, 0.2],  [0.49, 0.30, -0.8], [0.62, 0.29, 0.9],
      ];
      spots.forEach(([sx, sy, rot], i) => {
        octx.save();
        octx.translate(sx * size, sy * size);
        octx.rotate(rot);
        octx.fillStyle = palette[i % palette.length];
        octx.beginPath();
        octx.roundRect(-7, -2.8, 14, 5.6, 2.8);
        octx.fill();
        octx.fillStyle = 'rgba(255,255,255,0.45)';
        octx.fillRect(-4, -1.6, 8, 1.5);
        octx.restore();
      });
    }

    if (faceImg) {
      const fw = size * 0.44;
      const fh = fw * (faceImg.height / Math.max(1, faceImg.width));
      octx.drawImage(faceImg, (size - fw) / 2, size * 0.53 - fh / 2, fw, fh);
    }

    return out.toDataURL('image/png');
  };
})();
