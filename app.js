(() => {
  const state = {
    user: null,
    cos: null,
    draft: null,
    publishedMeta: null,
    dirty: false,
    view: 'province', // 'province' | 'theme' | 'global' | 'route'
    selectedProvinceId: null,
    selectedItemId: null,
    themeTab: 'params', // 'params' | 'assets' | 'audio'
  };

  const IMAGE_SLOTS = [
    { key: 'bgRoom', label: '氛围背景图', spec: '750×1624 JPG, ≤150KB', accept: 'image/*' },
    { key: 'matcapShell', label: '脆壳纯材质图', spec: '256×256 JPG 无黑边', accept: 'image/*' },
    { key: 'matcapCore', label: '内芯纯材质图', spec: '256×256 JPG 无黑边', accept: 'image/*' },
    { key: 'faceSticker', label: '常态表情贴纸', spec: '512×512 透明 PNG', accept: 'image/png,image/webp' },
    { key: 'faceStickerSquish', label: '受压表情贴纸', spec: '512×512 透明 PNG', accept: 'image/png,image/webp' },
    { key: 'handPress', label: '按压小手素材', spec: '透明 PNG', accept: 'image/png,image/webp' },
    { key: 'fxOozeTitle', label: '爆浆标题贴图', spec: '透明 PNG', accept: 'image/png,image/webp' },
    { key: 'thumbnail', label: '图鉴缩略图', spec: '256×256 透明 PNG', accept: 'image/png,image/webp' },
  ];

  const ICON_SLOTS = [
    { key: 'rotate', label: '底部图标 · 旋转', spec: '透明 PNG', accept: 'image/png,image/webp' },
    { key: 'flip', label: '底部图标 · 翻面', spec: '透明 PNG', accept: 'image/png,image/webp' },
    { key: 'squish', label: '底部图标 · 捏捏（预留）', spec: '透明 PNG', accept: 'image/png,image/webp' },
    { key: 'hand', label: '底部图标 · 小手（预留）', spec: '透明 PNG', accept: 'image/png,image/webp' },
    { key: 'peel', label: '底部图标 · 剥壳（预留）', spec: '透明 PNG', accept: 'image/png,image/webp' },
  ];

  const MODEL_SLOTS = [
    { key: 'squishyModel', label: '3D 捏捏本体 (.glb)', spec: '2k~4k 面, 底面贴齐 Y=0, 关接缝' },
    { key: 'plateModel', label: '3D 餐具底盘 (.glb)', spec: '300~800 面, 承载面贴齐 Y=0' },
  ];

  const AUDIO_GROUPS = [
    { key: 'crackLight', label: '脆壳轻裂音 (crackLight)', hint: '出现裂纹时播放 · 建议 3~6 条，0.1~0.25s，支持多选批量上传' },
    { key: 'crackHeavy', label: '脆壳大碎/剥壳音 (crackHeavy)', hint: '脆壳剥落时播放 · 建议 3~6 条，0.15~0.35s，支持多选批量上传' },
    { key: 'squish', label: '揉捏软音 (squish)', hint: '持续揉捏挤压时播放 · 建议 3~4 条，0.15~0.3s，支持多选批量上传' },
    { key: 'ooze', label: '爆浆流心音 (ooze)', hint: '触发流心爆浆瞬间播放 · 建议 1~2 条' },
    { key: 'complete', label: '打卡完成音 (complete)', hint: '脆壳全部捏碎时播放 · 建议 1~2 条' },
  ];

  const PARAM_GROUPS = [
    {
      id: 'shape_shell',
      title: 'A. 3D 造型、脆壳与光影参数',
      open: true,
      fields: [
        { key: 'bunScaleX', label: '本体横向缩放 X', type: 'number', def: 1.18, step: 0.02, min: 0.5, max: 2.0, hint: '调大更宽扁，调小更窄圆' },
        { key: 'bunScaleY', label: '本体高度缩放 Y', type: 'number', def: 0.8, step: 0.02, min: 0.4, max: 1.8, hint: '调大更高耸，调小变大福/扁面包' },
        { key: 'bunScaleZ', label: '本体纵深缩放 Z', type: 'number', def: 1.12, step: 0.02, min: 0.5, max: 2.0, hint: '控制前后厚度比例' },
        { key: 'flattenCoef', label: '底面压平系数', type: 'number', def: 0.14, step: 0.01, min: 0, max: 0.4, hint: '调大更贴合盘面，调小更圆润' },
        { key: 'numPatches', label: '脆壳分片数量', type: 'number', def: 36.0, step: 1, min: 12, max: 72, hint: '越大碎壳越细密、捏碎次数越多' },
        { key: 'shellThickness', label: '脆壳厚度 (SHELL_T)', type: 'number', def: 0.036, step: 0.002, min: 0.008, max: 0.12, hint: '调大像厚蜂蜡/巧克力脆皮，调小像薄糖霜' },
        { key: 'jagPrimary', label: '主断口锯齿幅度', type: 'number', def: 0.058, step: 0.004, min: 0, max: 0.15, hint: '调大裂口锯齿更夸张' },
        { key: 'jagSecondary', label: '次断口锯齿幅度', type: 'number', def: 0.032, step: 0.002, min: 0, max: 0.10, hint: '控制边缘细微锯齿感' },
        { key: 'specPowCore', label: '内芯高光锐度', type: 'number', def: 24.0, step: 1, min: 2, max: 128, hint: '越大越油亮，越小越哑光面粉感' },
        { key: 'specIntCore', label: '内芯高光强度', type: 'number', def: 0.24, step: 0.02, min: 0, max: 1.2, hint: '调大表面更湿润反光' },
        { key: 'specPowShell', label: '脆壳高光锐度', type: 'number', def: 16.0, step: 1, min: 2, max: 128, hint: '高数值像玻璃糖衣釉面' },
        { key: 'specIntShell', label: '脆壳高光强度', type: 'number', def: 0.14, step: 0.02, min: 0, max: 1.2, hint: '调大脆壳反光更明显' },
        { key: 'specPowOoze', label: '爆浆高光锐度', type: 'number', def: 48.0, step: 2, min: 4, max: 128, hint: '决定流心液滴亮泽度' },
        { key: 'specIntOoze', label: '爆浆高光强度', type: 'number', def: 0.65, step: 0.05, min: 0, max: 1.5, hint: '决定爆浆的油润光泽' },
        { key: 'softWrapCore', label: '内芯柔光包裹度', type: 'number', def: 0.55, step: 0.05, min: 0, max: 1, hint: '调大暗部更通透（奶油/硅胶感）' },
        { key: 'softWrapShell', label: '脆壳柔光包裹度', type: 'number', def: 0.42, step: 0.05, min: 0, max: 1, hint: '调小立体明暗对比更硬朗' },
        { key: 'groundAO', label: '底部接触阴影强度', type: 'number', def: 0.2, step: 0.02, min: 0, max: 0.6, hint: '调大盘底接地阴影更深' },
        { key: 'crumbCount', label: '碎屑飞散数量', type: 'number', def: 9.0, step: 1, min: 0, max: 24, hint: '单次剥壳飞出的碎屑颗粒数' },
        { key: 'crumbGravity', label: '碎屑重力加速度', type: 'number', def: 6.5, step: 0.5, min: 1, max: 15, hint: '调大碎屑坠落更快' },
        { key: 'oozeChance', label: '爆浆触发概率 (0~1)', type: 'number', def: 0.34, step: 0.02, min: 0, max: 1, hint: '0.34 = 34%，调高每次捏都狂爆浆' },
        { key: 'oozeSpeed', label: '爆浆滴落速度', type: 'number', def: 0.22, step: 0.02, min: 0.05, max: 0.6, hint: '调小更黏稠缓慢' },
        { key: 'oozeLife', label: '爆浆停留时长(秒)', type: 'number', def: 4.1, step: 0.2, min: 1, max: 10, hint: '液滴挂在表面的持续时间' },
      ],
    },
    {
      id: 'sprinkles_face',
      title: 'B. 表面糖粒 / 配料与五官参数',
      open: false,
      fields: [
        { key: 'sprinkleCountPerPatch', label: '每片脆壳糖粒数', type: 'number', def: 2.0, step: 1, min: 0, max: 6, hint: '调大铺满全身，调小稀疏点缀' },
        { key: 'sprinkleMinY', label: '糖粒最低分布高度 Y', type: 'number', def: -0.22, step: 0.04, min: -1, max: 0.8, hint: '调高仅顶面撒料，调低全身包裹' },
        { key: 'sprinkleScaleX', label: '糖粒长度 X', type: 'number', def: 0.056, step: 0.004, min: 0.01, max: 0.12, hint: '与 Y/Z 相等则变为圆珠珍珠糖' },
        { key: 'sprinkleScaleY', label: '糖粒厚度 Y', type: 'number', def: 0.019, step: 0.002, min: 0.005, max: 0.08, hint: '调扁更像杏仁薄片' },
        { key: 'sprinkleScaleZ', label: '糖粒宽度 Z', type: 'number', def: 0.022, step: 0.002, min: 0.005, max: 0.08, hint: '控制糖粒宽窄' },
        { key: 'sprinkleOffset', label: '糖粒悬浮偏移', type: 'number', def: 0.018, step: 0.002, min: 0, max: 0.06, hint: '调大更凸出，调小半嵌在蜡层内' },
        { key: 'sprinkleSpecPow', label: '糖粒高光锐度', type: 'number', def: 44.0, step: 2, min: 4, max: 128, hint: '调高像亮晶晶硬糖，调低像哑光椰蓉' },
        { key: 'sprinkleSpecInt', label: '糖粒高光强度', type: 'number', def: 0.55, step: 0.05, min: 0, max: 1.5, hint: '控制糖粒反光亮度' },
        { key: 'showFace', label: '显示五官总开关', type: 'checkbox', def: true, hint: '关闭则隐藏五官（写实面包风格）' },
        { key: 'eyeSpread', label: '眼睛横向间距 X', type: 'number', def: 0.27, step: 0.02, min: 0.08, max: 0.55, hint: '调大眼距更宽更呆萌' },
        { key: 'eyeY', label: '眼睛垂直位置 Y', type: 'number', def: -0.05, step: 0.02, min: -0.4, max: 0.4, hint: '调高眼睛上移' },
        { key: 'cheekSpread', label: '腮红横向间距 X', type: 'number', def: 0.46, step: 0.02, min: 0.15, max: 0.75, hint: '控制腮红位置宽窄' },
        { key: 'cheekY', label: '腮红垂直位置 Y', type: 'number', def: -0.22, step: 0.02, min: -0.5, max: 0.2, hint: '调高腮红靠近眼睛' },
        { key: 'faceOffset', label: '五官悬浮偏移', type: 'number', def: 0.052, step: 0.004, min: 0.01, max: 0.12, hint: '调大更凸出，调小更贴合表皮' },
      ],
    },
    {
      id: 'physics_feel',
      title: 'C. 触感与物理形变手感参数',
      open: false,
      fields: [
        { key: 'pressRadius', label: '按压影响半径', type: 'number', def: 0.4, step: 0.04, min: 0.2, max: 1.2, hint: '调大像大拇指整片按压，调小像指尖戳洞' },
        { key: 'pressPushDown', label: '初按单次下陷力', type: 'number', def: 0.14, step: 0.02, min: 0.05, max: 0.6, hint: '调大极软海绵，调小扎实面团' },
        { key: 'pressPushMove', label: '持续拖动下陷力', type: 'number', def: 0.045, step: 0.005, min: 0.01, max: 0.3, hint: '滑动揉捏时的持续凹陷力度' },
        { key: 'maxIndent', label: '最大凹陷深度上限', type: 'number', def: 0.28, step: 0.02, min: 0.1, max: 0.65, hint: '过高可能穿模，建议 ≤0.5' },
        { key: 'localStiffness', label: '局部回弹刚度', type: 'number', def: -58, step: 4, min: -180, max: -10, hint: '调至 -15~-25 呈慢回弹记忆海绵感' },
        { key: 'localSmooth', label: '局部表面张力', type: 'number', def: 24, step: 4, min: 10, max: 120, hint: '调大坑边缘更圆滑，调小指印更清晰' },
        { key: 'localDamping', label: '局部回弹阻尼', type: 'number', def: 12, step: 0.5, min: 1, max: 20, hint: '调大几乎不抖动（真面包慢回弹）' },
        { key: 'squashSy', label: '整体压扁缩放系数', type: 'number', def: 0.16, step: 0.02, min: 0, max: 0.6, hint: '按下去整体压扁幅度' },
        { key: 'squashSxz', label: '整体横向鼓出系数', type: 'number', def: 0.1, step: 0.02, min: 0, max: 0.5, hint: '按下去四周外扩鼓出幅度' },
        { key: 'squashStiffness', label: '整体晃动刚度', type: 'number', def: -170, step: 10, min: -400, max: -40, hint: '刚度大+阻尼小 → Q 弹 Duang~' },
        { key: 'squashDamping', label: '整体晃动阻尼', type: 'number', def: -19.5, step: 0.5, min: -30, max: -2, hint: '调大（如 -18）沉稳复位不乱晃' },
        { key: 'patchHpMin', label: '脆壳最低硬度 HP', type: 'number', def: 0.85, step: 0.05, min: 0.2, max: 2.5, hint: '越大越需要反复重按才碎裂' },
        { key: 'patchHpMax', label: '脆壳最高硬度 HP', type: 'number', def: 1.2, step: 0.05, min: 0.3, max: 3.0, hint: '碎裂节奏随机上限' },
        { key: 'rotateSpeed', label: '拖拽旋转灵敏度', type: 'number', def: 0.009, step: 0.001, min: 0.003, max: 0.02, hint: '调大转动更快' },
      ],
    },
    {
      id: 'two_hand_stretch',
      title: 'D. 双指方向性拉伸与挤压参数',
      open: false,
      fields: [
        { key: 'stretchCoef', label: '拉伸/挤压形变系数', type: 'number', def: 0.68, step: 0.04, min: 0.1, max: 1.5, hint: '调大像拉丝麻薯，调小偏扎实面包' },
        { key: 'stretchMin', label: '挤压下限 scaleAlong', type: 'number', def: 0.62, step: 0.02, min: 0.3, max: 0.95, hint: '双指捏拢时的最小缩放比例' },
        { key: 'stretchMax', label: '拉伸上限 scaleAlong', type: 'number', def: 1.48, step: 0.04, min: 1.05, max: 2.2, hint: '双指拉开时的最大拉长比例' },
        { key: 'stretchBaseDist', label: '双指灵敏度基准(px)', type: 'number', def: 105.0, step: 5, min: 40, max: 240, hint: '越小手指轻动就产生明显拉伸' },
        { key: 'stretchClampMin', label: '最大挤压行程', type: 'number', def: -0.45, step: 0.05, min: -0.8, max: -0.1, hint: '负向限幅，防过度压扁' },
        { key: 'stretchClampMax', label: '最大拉伸行程', type: 'number', def: 0.6, step: 0.05, min: 0.2, max: 1.2, hint: '正向限幅，防贴图撕裂' },
        { key: 'stretchAxisLerp', label: '轴向切换新权重', type: 'number', def: 0.28, step: 0.04, min: 0.05, max: 0.8, hint: '调大斜向切换更跟手' },
        { key: 'stretchStiffness', label: '松手回弹刚度', type: 'number', def: -150.0, step: 10, min: -300, max: -30, hint: '调小（-60）极慢复位像记忆海绵' },
        { key: 'stretchDamping', label: '松手回弹阻尼', type: 'number', def: -17.5, step: 0.5, min: -35, max: -5, hint: '越大回弹越沉稳不抖动' },
        { key: 'stretchCrackLvl1', label: '拉扯碎壳 1 档阈值', type: 'number', def: 0.2, step: 0.02, min: 0.05, max: 0.5, hint: '越小轻拉就咔嚓碎裂' },
        { key: 'stretchCrackLvl2', label: '拉扯碎壳 2 档阈值', type: 'number', def: 0.38, step: 0.02, min: 0.15, max: 0.8, hint: '重拉触发第二段剥壳' },
      ],
    },
    {
      id: 'audio_haptics',
      title: 'E. 程序化音效合成与震动反馈参数',
      open: false,
      fields: [
        { key: 'audioCrackHeavyFreq', label: '大碎中心频段 (Hz)', type: 'number', def: 3300.0, step: 100, min: 800, max: 7000, hint: '越高越尖脆（玻璃糖衣），越低越厚实（饼干）' },
        { key: 'audioCrackLightFreq', label: '轻裂中心频段 (Hz)', type: 'number', def: 3900.0, step: 100, min: 1000, max: 8000, hint: '控制轻微裂纹音色明亮度' },
        { key: 'audioCrackBursts', label: '大碎连响次数', type: 'number', def: 3.0, step: 1, min: 1, max: 8, hint: '调大更有咔嚓嚓连环酥脆感' },
        { key: 'audioCrackQ', label: '脆裂共振峰 Q', type: 'number', def: 4.0, step: 0.2, min: 0.5, max: 12, hint: '越高越清脆有共鸣' },
        { key: 'audioSquishCooldown', label: '挤压音冷却(秒)', type: 'number', def: 0.11, step: 0.01, min: 0.03, max: 0.4, hint: '越小拖动时噗叽声越密集' },
        { key: 'vibrateLight', label: '轻裂震动强度', type: 'select', def: 'light', options: ['light', 'medium', 'heavy'], hint: 'wx.vibrateShort 类型' },
        { key: 'vibrateHeavy', label: '剥壳/爆浆震动强度', type: 'select', def: 'medium', options: ['light', 'medium', 'heavy'], hint: 'wx.vibrateShort 类型' },
        { key: 'vibrateDone', label: '100% 完工震动强度', type: 'select', def: 'heavy', options: ['light', 'medium', 'heavy'], hint: 'wx.vibrateShort 类型' },
      ],
    },
  ];

  const $ = (id) => document.getElementById(id);

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  let toastTimer = null;
  function showToast(msg, isErr = false) {
    const el = $('toast');
    el.textContent = msg;
    el.className = `toast${isErr ? ' error' : ''}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2800);
  }

  const API_BASE = window.CMS_API_BASE || '';
  function getToken() {
    try { return localStorage.getItem('cms_token') || ''; } catch (_) { return ''; }
  }
  function setToken(t) {
    try {
      if (t) localStorage.setItem('cms_token', t);
      else localStorage.removeItem('cms_token');
    } catch (_) {}
  }

  async function api(url, opts = {}) {
    const token = getToken();
    const fullUrl = url.startsWith('/') ? `${API_BASE}${url}` : url;
    const res = await fetch(fullUrl, {
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(opts.headers || {}),
      },
      ...opts,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `请求失败 (HTTP ${res.status})`);
    }
    return data;
  }

  function resolvePreviewUrl(url) {
    if (!url) return '';
    if (/^https?:\/\//i.test(url)) return url;
    const base = (state.cos && state.cos.publicBaseUrl) || '';
    if (url.startsWith('/assets/')) {
      const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
      if (isLocal) return `/local-assets/${url.slice('/assets/'.length)}`;
      return base ? `${base.replace(/\/$/, '')}/${url.replace(/^\/+/, '')}` : url;
    }
    return base ? `${base.replace(/\/$/, '')}/${url.replace(/^\/+/, '')}` : url;
  }

  function isCosOwnedUrl(url) {
    const base = (state.cos && state.cos.publicBaseUrl) || '';
    return Boolean(url && base && url.startsWith(base.replace(/\/$/, '') + '/'));
  }

  function rgbToHex(arr) {
    const clamp = (n) => Math.max(0, Math.min(255, Math.round((Number(n) || 0) * 255)));
    return (
      '#' +
      [clamp(arr[0]), clamp(arr[1]), clamp(arr[2])]
        .map((v) => v.toString(16).padStart(2, '0'))
        .join('')
    );
  }

  function hexToRgb(hex) {
    const h = String(hex || '#000000').replace('#', '');
    if (h.length !== 6) return [0.5, 0.5, 0.5];
    return [
      Number((parseInt(h.slice(0, 2), 16) / 255).toFixed(3)),
      Number((parseInt(h.slice(2, 4), 16) / 255).toFixed(3)),
      Number((parseInt(h.slice(4, 6), 16) / 255).toFixed(3)),
    ];
  }

  function bumpSemver(v) {
    const parts = String(v || '1.0.0').split('.').map((n) => parseInt(n, 10) || 0);
    while (parts.length < 3) parts.push(0);
    parts[2] += 1;
    return parts.join('.');
  }

  function markDirty() {
    state.dirty = true;
    $('dirtyBadge').classList.remove('hidden');
  }

  function getSelectedProvince() {
    if (!state.draft || !Array.isArray(state.draft.provinces)) return null;
    return state.draft.provinces.find((p) => p.id === state.selectedProvinceId) || null;
  }

  function getSelectedItem() {
    const prov = getSelectedProvince();
    if (!prov || !Array.isArray(prov.items)) return null;
    return prov.items.find((it) => it.id === state.selectedItemId) || null;
  }

  function updateHeaderBadges() {
    const dRev = (state.draft && state.draft.draftRevision) || 0;
    const pRev = (state.publishedMeta && state.publishedMeta.revision) || (state.draft && state.draft.publishedRevision) || 0;
    $('draftBadge').textContent = `草稿 v${dRev}`;
    $('pubBadge').textContent = pRev ? `线上 v${pRev}` : '未发布';
    $('dirtyBadge').classList.toggle('hidden', !state.dirty);
    if (state.cos) {
      $('cosMeta').textContent = `COS: ${state.cos.bucket} (${state.cos.region})`;
    }
    if (state.user) {
      $('userLabel').textContent = `${state.user.label || state.user.username}`;
    }
  }

  function renderSidebar() {
    const list = $('provinceList');
    const provs = (state.draft && state.draft.provinces) || [];
    if (!provs.length) {
      list.innerHTML = `<div class="field-hint" style="padding:12px;">暂无城市，点击上方「+ 新增城市」开始</div>`;
      return;
    }
    list.innerHTML = provs
      .map((p) => {
        const isProvActive = state.view === 'province' && state.selectedProvinceId === p.id;
        const itemsHtml = (p.items || [])
          .map((it) => {
            const active = state.view === 'theme' && state.selectedProvinceId === p.id && state.selectedItemId === it.id;
            const modePill =
              it.deliveryMode === 'local'
                ? `<span class="pill pill-local">本地</span>`
                : `<span class="pill pill-cloud">云端</span>`;
            return `
              <div class="theme-item ${active ? 'active' : ''}" data-prov="${esc(p.id)}" data-item="${esc(it.id)}">
                <span class="theme-item-name">${esc(it.name || it.id)}</span>
                ${modePill}
              </div>
            `;
          })
          .join('');
        return `
          <div class="prov-group">
            <div class="prov-item ${isProvActive ? 'active' : ''}" data-select-prov="${esc(p.id)}">
              <span>📍 ${esc(p.name)}</span>
              <span class="pill pill-muted">${(p.items || []).length} 款</span>
            </div>
            <div class="theme-sublist">
              ${itemsHtml}
              <div class="add-theme-link" data-add-item="${esc(p.id)}">+ 新增美食主题</div>
            </div>
          </div>
        `;
      })
      .join('');

    list.querySelectorAll('[data-select-prov]').forEach((el) => {
      el.onclick = () => {
        state.view = 'province';
        state.selectedProvinceId = el.dataset.selectProv;
        renderAll();
      };
    });
    list.querySelectorAll('[data-item]').forEach((el) => {
      el.onclick = () => {
        state.view = 'theme';
        state.selectedProvinceId = el.dataset.prov;
        state.selectedItemId = el.dataset.item;
        renderAll();
      };
    });
    list.querySelectorAll('[data-add-item]').forEach((el) => {
      el.onclick = () => addTheme(el.dataset.addItem);
    });
  }

  function addProvince() {
    const id = prompt('请输入城市/省份英文 ID（如 beijing）');
    if (!id) return;
    const cleanId = id.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    if (!cleanId) return;
    if (state.draft.provinces.some((p) => p.id === cleanId)) {
      return showToast('该城市 ID 已存在', true);
    }
    const name = prompt('请输入城市/省份中文名（如 北京）', cleanId) || cleanId;
    state.draft.provinces.push({
      id: cleanId,
      name: name.trim(),
      city: name.trim(),
      welcome: `欢迎抵达 · ${name.trim()}`,
      accentColor: '#e59a24',
      bgTint: 'rgba(255, 238, 200, 0.14)',
      quizzes: [],
      items: [],
    });
    saveRoute(landingRoute());
    state.selectedProvinceId = cleanId;
    state.view = 'province';
    markDirty();
    renderAll();
    showToast(`已新增城市「${name}」，请记得保存草稿`);
  }

  function addTheme(provId) {
    const prov = state.draft.provinces.find((p) => p.id === provId);
    if (!prov) return;
    const id = prompt('请输入美食主题英文 ID（如 bj_tanghulu）');
    if (!id) return;
    const cleanId = id.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    if (!cleanId) return;
    if (state.draft.provinces.some(p => p.items.some(it => it.id === cleanId))) {
      return showToast('该主题 ID 已存在', true);
    }
    const name = prompt('请输入美食名称（如 冰糖葫芦）', cleanId) || cleanId;
    prov.items.push({
      id: cleanId,
      name: name.trim(),
      unlockType: 'free',
      desc: '',
      badge: '免费',
      deliveryMode: 'cloud',
      version: '1.0.0',
      theme: {
        id: cleanId,
        name: name.trim(),
        stageTitle: `${prov.name} · ${name.trim()}`,
        oozeSub: '爆浆流心',
        dropTitle: `已收集「${name.trim()}」！`,
        bgRoom: '',
        matcapShell: '',
        matcapCore: '',
        handPress: '',
        fxOozeTitle: '',
        faceSticker: '',
        faceStickerSquish: '',
        thumbnail: '',
        squishyModel: '',
        plateModel: '',
        icons: { squish: '', rotate: '', flip: '', hand: '', peel: '' },
        audio: { crack: [], squish: [], ooze: [], complete: [] },
        rimColor: [0.76, 0.48, 0.14],
        crumbColor: [0.92, 0.66, 0.20],
        oozeColor: [0.95, 0.65, 0.12],
        crackLineColor: [0.52, 0.30, 0.08, 0.88],
        showSprinkles: false,
        showPleats: false,
        progressStyle: 'honey',
        progressCopy: {
          active: `捏碎${name.trim()}脆壳`,
          fewLeft: '还剩 {n} 块脆壳 · 翻面找找',
          done: `${name.trim()}打卡完成！`,
        },
      },
    });
    state.selectedProvinceId = provId;
    state.selectedItemId = cleanId;
    state.view = 'theme';
    state.themeTab = 'params';
    markDirty();
    renderAll();
    showToast(`已新增主题「${name}」，请记得保存草稿`);
  }

  // featureFlags is carried through draft, diff and publication by the v2 API.
  const skySlots = [
    ['plane', '飞机', 106, 53], ['sea', '海面', 520, 425],
    ['cloud0', '云朵一', 240, 116], ['cloud1', '云朵二', 240, 116], ['cloud2', '云朵三', 240, 116],
  ];
  const citySlots = [
    ['room', '捏捏室内背景', 240, 520],
    ['skyline', '城市天际线', 520, 240], ['river', '水面与岸线', 520, 300], ['verge', '跑道前景', 520, 145],
  ];

  function flightCards(id) {
    const assets = state.draft.featureFlags?.flightAssets;
    const values = (id ? assets?.cities?.[id] : assets?.common) || {};
    const slots = id ? citySlots : skySlots;
    return `<section class="card" id="flightCards">
      <h3>${id ? '捏捏背景与降落场景 · ' + esc(getSelectedProvince().name) : '通用飞行素材'}</h3>
      <p class="field-hint">${id ? '本市所有捏捏共用一张室内背景。天际线、水面与跑道三层用于飞机降落。' : '所有城市共用，留空时使用包内素材。'}
        请按标注尺寸上传 PNG，保留透明区域。保存草稿并发布后，游戏重新启动时读取。</p>
      <div class="asset-grid">${slots.map(([key,label,w,h]) =>
        renderAssetCard({key,label,spec: w+'×'+h+' PNG',accept:'image/png'},values[key],'flight')
          .replace('>删除</button>', '>解除引用</button>')).join('')}</div>
    </section>`;
  }

  function bindFlightCards(id) {
    const root = $('flightCards');
    const draft = state.draft;
    function update(key, value) {
      const flags = draft.featureFlags ||= {};
      const assets = flags.flightAssets ||= {};
      const target = id ? ((assets.cities ||= {})[id] ||= {}) : (assets.common ||= {});
      if (value) target[key] = value;
      else delete target[key];
      markDirty();
      renderMain();
    }
    root.querySelectorAll('[data-slot-key]').forEach(el => {
      const key = el.dataset.slotKey;
      if (el.dataset.role === 'delete-asset') {
        el.onclick = () => update(key, '');
      } else if (el.dataset.role === 'url-input') {
        el.placeholder = '上传 PNG 或粘贴 COS HTTPS 地址';
        el.onchange = () => {
          const value = el.value.trim();
          if (value && !isCosOwnedUrl(value)) {
            showToast('请使用当前 COS 存储桶的素材地址', true);
            renderMain();
            return;
          }
          update(key, value);
        };
      } else {
        el.onchange = async () => {
          const file = el.files[0];
          if (!file) return;
          el.disabled = true;
          try {
            const [, , w, h] = (id ? citySlots : skySlots).find(s => s[0] === key);
            const img = new Image();
            img.src = URL.createObjectURL(file);
            try { await img.decode(); } finally { URL.revokeObjectURL(img.src); }
            if (file.type !== 'image/png' || img.naturalWidth !== w || img.naturalHeight !== h) {
              throw new Error('请上传 ' + w + '×' + h + ' 的 PNG 文件');
            }
            const res = await uploadFileToCos(file, id ? 'flight/cities/' + id : 'flight/common');
            if (draft !== state.draft) throw new Error('草稿已更新，请重新选择素材');
            update(key, res.url);
            showToast('素材已上传，请保存草稿');
          } catch (err) { showToast(err.message, true); }
          finally { el.disabled = false; el.value = ''; }
        };
      }
    });
  }

  function renderProvinceEditor() {
    const prov = getSelectedProvince();
    if (!prov) return `<div class="empty-state">请选择左侧城市</div>`;
    const quizzesHtml = (prov.quizzes || [])
      .map(
        (qz, idx) => `
      <div class="quiz-card" data-qidx="${idx}">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <strong>题 ${idx + 1}</strong>
          <button class="btn-mini" style="color:#c94635" data-del-quiz="${idx}">删除本题</button>
        </div>
        <div class="field" style="margin-bottom:8px;">
          <span>题干</span>
          <input type="text" value="${esc(qz.q)}" data-qfield="q" data-qidx="${idx}" />
        </div>
        <div class="grid-3" style="margin-bottom:8px;">
          ${[0, 1, 2]
            .map(
              (oi) => `
            <div class="field">
              <span>选项 ${oi + 1} ${qz.answer === oi ? '（✅ 正确答案）' : ''}</span>
              <div style="display:flex;gap:6px;align-items:center;">
                <input type="radio" name="qans_${idx}" ${qz.answer === oi ? 'checked' : ''} data-qans="${oi}" data-qidx="${idx}" style="width:16px;" />
                <input type="text" value="${esc((qz.options && qz.options[oi]) || '')}" data-qopt="${oi}" data-qidx="${idx}" />
              </div>
            </div>`
            )
            .join('')}
        </div>
        <div class="field">
          <span>答错/科普提示</span>
          <input type="text" value="${esc(qz.tip || '')}" data-qfield="tip" data-qidx="${idx}" />
        </div>
      </div>`
      )
      .join('');

    return `
      <div class="panel-header">
        <div>
          <h2>📍 ${esc(prov.name)}</h2>
          <div class="panel-header-sub">
            <span class="pill pill-muted">ID: ${esc(prov.id)}</span>
            <span class="pill pill-muted">美食数: ${(prov.items || []).length}</span>
          </div>
        </div>
        <button id="btnDeleteProv" class="btn btn-danger">删除该城市</button>
      </div>

      <div class="card">
        <h3>城市基本信息</h3>
        <div class="grid-2">
          <label class="field"><span>城市名称</span><input id="pName" type="text" value="${esc(prov.name)}" /></label>
          <label class="field"><span>城市名（用于「四川·成都」等显示）</span><input id="pCity" type="text" value="${esc(prov.city || '')}" /></label>
          <label class="field"><span>飞行抵达欢迎语</span><input id="pWelcome" type="text" value="${esc(prov.welcome)}" /></label>
          <label class="field"><span>主题强调色</span><input id="pAccent" type="color" value="${esc(prov.accentColor || '#e59a24')}" style="height:36px;padding:2px;" /></label>
          <label class="field" style="grid-column:1/-1;"><span>背景暖色叠加 (rgba)</span><input id="pBgTint" type="text" value="${esc(prov.bgTint || '')}" /></label>
        </div>
      </div>

      ${flightCards(prov.id)}
      <div class="card">
        <h3>本省答题题库 <button id="btnAddQuiz" class="btn-mini">+ 新增题目</button></h3>
        ${quizzesHtml || '<div class="field-hint">暂无题目，点击「+ 新增题目」添加。</div>'}
      </div>
    `;
  }

  function renderColorControl(label, fieldKey, arr, hasAlpha = false) {
    const hex = rgbToHex(arr || [0.5, 0.5, 0.5]);
    const aVal = hasAlpha ? (arr && arr[3] !== undefined ? arr[3] : 0.88) : null;
    return `
      <div class="field">
        <span>${label}</span>
        <div class="color-row">
          <input type="color" value="${hex}" data-color-hex="${fieldKey}" />
          <input type="number" step="0.01" min="0" max="1" value="${(arr && arr[0]) ?? 0}" data-color-idx="${fieldKey}:0" title="R (0~1)" />
          <input type="number" step="0.01" min="0" max="1" value="${(arr && arr[1]) ?? 0}" data-color-idx="${fieldKey}:1" title="G (0~1)" />
          <input type="number" step="0.01" min="0" max="1" value="${(arr && arr[2]) ?? 0}" data-color-idx="${fieldKey}:2" title="B (0~1)" />
          ${
            hasAlpha
              ? `<input type="number" step="0.01" min="0" max="1" value="${aVal}" data-color-idx="${fieldKey}:3" title="Alpha (0~1)" />`
              : ''
          }
        </div>
      </div>
    `;
  }

  function renderThemeParams(item) {
    const t = item.theme || (item.theme = {});
    const pc = t.progressCopy || (t.progressCopy = { active: '', fewLeft: '', done: '' });
    return `
      <div class="card">
        <h3>基础与分发方式（本地主题 vs 云端主题）</h3>
        <div class="grid-3">
          <label class="field"><span>美食名称</span><input id="itName" type="text" value="${esc(item.name)}" /></label>
          <label class="field"><span>角标文案</span><input id="itBadge" type="text" value="${esc(item.badge)}" /></label>
          <label class="field">
            <span>解锁方式</span>
            <select id="itUnlock">
              <option value="free" ${item.unlockType === 'free' ? 'selected' : ''}>free · 默认免费</option>
              <option value="quiz" ${item.unlockType === 'quiz' ? 'selected' : ''}>quiz · 答题解锁</option>
              <option value="share" ${item.unlockType === 'share' ? 'selected' : ''}>share · 分享解锁</option>
              <option value="ad" ${item.unlockType === 'ad' ? 'selected' : ''}>ad · 激励视频广告</option>
            </select>
          </label>
          <label class="field">
            <span>分发方式</span>
            <select id="itDelivery">
              <option value="cloud" ${item.deliveryMode !== 'local' ? 'selected' : ''}>cloud · 云端热更主题</option>
              <option value="local" ${item.deliveryMode === 'local' ? 'selected' : ''}>local · 本地打包主题（打包前校验）</option>
            </select>
          </label>
          <div class="field">
            <span>版本号</span>
            <div style="display:flex;gap:6px;">
              <input id="itVersion" type="text" value="${esc(item.version || '1.0.0')}" />
              <button id="btnBumpVersion" class="btn-mini" type="button">+1</button>
            </div>
          </div>
          <label class="field">
            <span>进度条样式</span>
            <select id="tProgressStyle">
              <option value="honey" ${t.progressStyle === 'honey' ? 'selected' : ''}>honey · 浮雕蜂蜜款</option>
              <option value="classic" ${t.progressStyle === 'classic' ? 'selected' : ''}>classic · 经典款</option>
            </select>
          </label>
        </div>
        <div class="field" style="margin-top:12px;">
          <span>美食简介（图鉴展示）</span>
          <textarea id="itDesc">${esc(item.desc || '')}</textarea>
        </div>
      </div>

      <div class="card">
        <h3>舞台文案与进度文案</h3>
        <div class="grid-3">
          <label class="field"><span>顶部舞台标题</span><input id="tStageTitle" type="text" value="${esc(t.stageTitle || '')}" /></label>
          <label class="field"><span>爆浆副文案</span><input id="tOozeSub" type="text" value="${esc(t.oozeSub || '')}" /></label>
          <label class="field"><span>通关弹窗标题</span><input id="tDropTitle" type="text" value="${esc(t.dropTitle || '')}" /></label>
          <label class="field"><span>进行中文案</span><input id="tPcActive" type="text" value="${esc(pc.active || '')}" /></label>
          <label class="field"><span>剩余提示（用 {n} 占位）</span><input id="tPcFew" type="text" value="${esc(pc.fewLeft || '')}" /></label>
          <label class="field"><span>完成文案</span><input id="tPcDone" type="text" value="${esc(pc.done || '')}" /></label>
        </div>
      </div>

      <div class="card">
        <h3>颜色与 3D 表面开关</h3>
        <div class="grid-2">
          ${renderColorControl('碎裂断面边缘色 (rimColor RGB)', 'rimColor', t.rimColor)}
          ${renderColorControl('碎屑颜色 (crumbColor RGB)', 'crumbColor', t.crumbColor)}
          ${renderColorControl('爆浆流心色 (oozeColor RGB)', 'oozeColor', t.oozeColor)}
          ${renderColorControl('裂纹颜色 (crackLineColor RGBA)', 'crackLineColor', t.crackLineColor, true)}
        </div>
        <div class="grid-2" style="margin-top:14px;">
          <label class="switch-row"><input id="tSprinkles" type="checkbox" ${t.showSprinkles ? 'checked' : ''} /> <span>显示表面糖粒/配料 (showSprinkles)</span></label>
          <label class="switch-row"><input id="tPleats" type="checkbox" ${t.showPleats ? 'checked' : ''} /> <span>显示包子褶皱 (showPleats)</span></label>
        </div>
      </div>

      ${renderParamGroups(t)}
    `;
  }

  function renderParamGroups(t) {
    const params = t.params || (t.params = {});
    return PARAM_GROUPS.map((g) => {
      const fieldsHtml = g.fields
        .map((f) => {
          const val = params[f.key] !== undefined ? params[f.key] : f.def;
          let inputHtml = '';
          if (f.type === 'checkbox') {
            inputHtml = `<label class="switch-row" style="padding:5px 8px;font-size:12.5px;"><input type="checkbox" data-param-key="${f.key}" data-param-type="checkbox" ${val ? 'checked' : ''} /><span>${val ? '已开启' : '已关闭'}</span></label>`;
          } else if (f.type === 'select') {
            inputHtml = `<select data-param-key="${f.key}" data-param-type="select">${f.options
              .map((opt) => `<option value="${opt}" ${val === opt ? 'selected' : ''}>${opt}</option>`)
              .join('')}</select>`;
          } else {
            inputHtml = `<input type="number" data-param-key="${f.key}" data-param-type="number" value="${val}" step="${f.step}" min="${f.min}" max="${f.max}" />`;
          }
          return `
            <div class="param-item">
              <div class="param-item-head">
                <span class="param-item-label">${esc(f.label)}</span>
                <span class="param-item-default">默认 ${esc(f.def)}</span>
              </div>
              ${inputHtml}
              <div class="param-item-hint">${esc(f.hint)}</div>
            </div>
          `;
        })
        .join('');
      return `
        <details class="param-details" ${g.open ? 'open' : ''}>
          <summary>
            <span>${esc(g.title)} <span class="field-hint" style="font-weight:400;margin-left:6px;">(${g.fields.length} 项)</span></span>
            <button type="button" class="btn-mini" data-reset-group="${esc(g.id)}">恢复本组默认</button>
          </summary>
          <div class="param-details-body">
            <div class="grid-3">${fieldsHtml}</div>
          </div>
        </details>
      `;
    }).join('');
  }

  function renderAssetCard(slot, currentVal, kind, subKey = '') {
    const isLocalBundled = typeof currentVal === 'string' && currentVal.startsWith('/assets/');
    const previewUrl = resolvePreviewUrl(currentVal);
    const srcTag = currentVal
      ? `<span class="asset-src-tag ${isLocalBundled ? '' : 'cloud'}">${isLocalBundled ? '本地内置' : 'COS 云端'}</span>`
      : '';
    let previewHtml = `<span class="asset-empty">未配置</span>`;
    if (kind === 'model' && previewUrl) {
      previewHtml = `${srcTag}<div style="text-align:center;">
        <div style="font-size:28px;">🧊</div>
        <button class="btn-mini" data-preview-3d="${esc(previewUrl)}" data-preview-title="${esc(slot.label)}">3D 旋转预览</button>
      </div>`;
    } else if (previewUrl) {
      previewHtml = `${srcTag}<img src="${esc(previewUrl)}" alt="${esc(slot.label)}" onload="const t=this.nextElementSibling;if(t)t.textContent=this.naturalWidth+'×'+this.naturalHeight+' px';" onerror="this.style.display='none';const t=this.nextElementSibling;if(t)t.textContent='加载失败';" /><span class="asset-dim-tag">加载中…</span>`;
    }

    const dataAttr = subKey ? `data-slot-icon="${esc(subKey)}"` : `data-slot-key="${esc(slot.key)}"`;
    return `
      <div class="asset-card">
        <div class="asset-card-head">
          <span class="asset-label">${esc(slot.label)}</span>
          <span class="asset-spec">${esc(slot.spec)}</span>
        </div>
        <div class="asset-preview">${previewHtml}</div>
        <input class="asset-url-input" type="text" value="${esc(currentVal || '')}" placeholder="上传自动填充，或填入 /assets/ 或 https://" ${dataAttr} data-role="url-input" />
        <div class="asset-actions">
          <label class="btn btn-secondary" style="padding:5px 10px;font-size:12px;">
            ${currentVal ? '替换上传' : '上传文件'}
            <input type="file" accept="${esc(slot.accept || '.glb')}" style="display:none;" ${dataAttr} data-role="file-upload" data-kind="${kind}" />
          </label>
          ${
            slot.key === 'thumbnail'
              ? `<button type="button" class="btn btn-primary" style="padding:5px 10px;font-size:12px;" data-role="gen-snapshot">生成合成快照</button>`
              : ''
          }
          ${
            currentVal
              ? `<button class="btn btn-danger" style="padding:5px 10px;font-size:12px;" ${dataAttr} data-role="delete-asset">删除</button>`
              : ''
          }
        </div>
      </div>
    `;
  }

  function renderThemeAssets(item) {
    const t = item.theme || (item.theme = {});
    const icons = t.icons || (t.icons = {});
    return `
      <div class="card">
        <h3>3D 模型素材（单文件直传 COS，支持网页旋转预览）</h3>
        <div class="asset-grid">
          ${MODEL_SLOTS.map((s) => renderAssetCard(s, t[s.key] || '', 'model')).join('')}
        </div>
      </div>
      <div class="card">
        <h3>2D 视觉素材（逐项独立上传 / 替换 / 删除）</h3>
        <div class="asset-grid">
          ${IMAGE_SLOTS.map((s) => renderAssetCard(s, t[s.key] || '', 'image')).join('')}
        </div>
      </div>
      <div class="card">
        <h3>底部操作图标</h3>
        <div class="asset-grid">
          ${ICON_SLOTS.map((s) => renderAssetCard(s, icons[s.key] || '', 'image', s.key)).join('')}
        </div>
      </div>
    `;
  }

  let previewAudioCtx = null;
  let previewNoiseBuf = null;
  function getPreviewAudioCtx() {
    if (!previewAudioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) throw new Error('浏览器不支持 WebAudio');
      previewAudioCtx = new AC();
      const rate = previewAudioCtx.sampleRate || 44100;
      previewNoiseBuf = previewAudioCtx.createBuffer(1, rate, rate);
      const d = previewNoiseBuf.getChannelData(0);
      for (let i = 0; i < rate; i++) d[i] = Math.random() * 2 - 1;
    }
    if (previewAudioCtx.state === 'suspended') previewAudioCtx.resume();
    return previewAudioCtx;
  }

  function playDefaultSynth(group, variant, params = {}) {
    try {
      const ctx = getPreviewAudioCtx();
      const now = ctx.currentTime;
      if (group === 'crack') {
        const big = variant === 'heavy';
        const heavyFreq = Number(params.audioCrackHeavyFreq) || 3300;
        const lightFreq = Number(params.audioCrackLightFreq) || 3900;
        const bursts = big ? Math.max(1, Math.min(8, Number(params.audioCrackBursts) || 3)) : 2;
        const qVal = Number(params.audioCrackQ) || 4.0;
        const baseFreq = (big ? heavyFreq : lightFreq) - 900;
        for (let b = 0; b < bursts; b++) {
          const t = now + b * (0.011 + Math.random() * 0.016);
          const src = ctx.createBufferSource();
          src.buffer = previewNoiseBuf;
          src.playbackRate.value = 1.0 + Math.random() * 0.45;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(Math.max(400, baseFreq + Math.random() * 1800), t);
          bp.Q.setValueAtTime(Math.max(0.5, qVal - 1 + Math.random() * 2.0), t);
          const gain = ctx.createGain();
          const peak = (b === 0 ? 0.62 : 0.38) * (big ? 1.15 : 0.85);
          const dur = 0.018 + Math.random() * 0.022;
          gain.gain.setValueAtTime(0.0001, t);
          gain.gain.exponentialRampToValueAtTime(peak, t + 0.002);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          src.connect(bp); bp.connect(gain); gain.connect(ctx.destination);
          src.start(t, Math.random() * 0.6, dur + 0.01);
        }
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(big ? 420 : 540, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.028);
        const og = ctx.createGain();
        og.gain.setValueAtTime(big ? 0.18 : 0.11, now);
        og.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
        osc.connect(og); og.connect(ctx.destination);
        osc.start(now); osc.stop(now + 0.036);
        showToast(big ? '正在试听：默认大碎咔嚓声' : '正在试听：默认轻裂咔嚓声');
      } else if (group === 'squish') {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(185, now);
        osc.frequency.exponentialRampToValueAtTime(82, now + 0.09);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.16, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(now); osc.stop(now + 0.12);
        showToast('正在试听：默认揉捏软音');
      } else if (group === 'ooze') {
        // Juicy pop / ooze bubble preview
        [240, 380].forEach((f, i) => {
          const t = now + i * 0.055;
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, t);
          osc.frequency.exponentialRampToValueAtTime(f * 1.9, t + 0.06);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.14, t + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
          osc.connect(g); g.connect(ctx.destination);
          osc.start(t); osc.stop(t + 0.10);
        });
        showToast('正在试听：默认爆浆啵啵声');
      } else if (group === 'complete') {
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
          const t = now + i * 0.08;
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.14, t + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
          osc.connect(g); g.connect(ctx.destination);
          osc.start(t); osc.stop(t + 0.26);
        });
        showToast('正在试听：默认打卡完成和弦');
      }
    } catch (err) {
      showToast(`试听失败：${err.message}`, true);
    }
  }

  function renderThemeAudio(item) {
    const t = item.theme || (item.theme = {});
    const p = t.params || {};
    const audio = t.audio || (t.audio = { crackLight: [], crackHeavy: [], squish: [], ooze: [], complete: [] });
    return AUDIO_GROUPS.map((g) => {
      const list = Array.isArray(audio[g.key]) ? audio[g.key] : [];
      const synthGroup = g.key === 'crackLight' || g.key === 'crackHeavy' ? 'crack' : g.key;
      const synthVariant = g.key === 'crackLight' ? 'light' : g.key === 'crackHeavy' ? 'heavy' : 'default';
      const defaultBtnLabel =
        g.key === 'crackLight'
          ? '▶ 试听默认轻裂'
          : g.key === 'crackHeavy'
            ? '▶ 试听默认大碎'
            : '▶ 试听默认合成音效';
      const defaultBtns = `<button type="button" class="btn-mini" data-synth-play="${esc(synthGroup)}" data-synth-variant="${esc(synthVariant)}">${defaultBtnLabel}</button>`;
      const synthMeta =
        g.key === 'crackLight'
          ? `实时读取参数：轻裂频段 ${Number(p.audioCrackLightFreq) || 3900}Hz / Q=${Number(p.audioCrackQ) || 4.0}`
          : g.key === 'crackHeavy'
            ? `实时读取参数：大碎频段 ${Number(p.audioCrackHeavyFreq) || 3300}Hz / 连响 ${Number(p.audioCrackBursts) || 3} 次 / Q=${Number(p.audioCrackQ) || 4.0}`
            : g.key === 'squish'
              ? `实时合成：145~205Hz → 82Hz 软体滑音 · 冷却 ${Number(p.audioSquishCooldown) || 0.11}s`
              : g.key === 'ooze'
                ? `默认合成：流心爆浆啵啵气泡音`
                : `默认合成：C5-E5-G5-C6 打卡完成和弦`;
      return `
        <div class="card">
          <h3>
            <span>🔊 ${esc(g.label)} <span class="field-hint" style="font-weight:400;margin-left:6px;">${esc(g.hint)}</span></span>
            <label class="btn btn-secondary" style="padding:5px 10px;font-size:12px;">
              + 批量上传音频
              <input type="file" multiple accept="audio/*,.mp3,.aac,.wav,.m4a,.ogg" style="display:none;" data-audio-upload="${esc(g.key)}" />
            </label>
          </h3>
          <div class="audio-list">
            <div class="audio-row" style="background:#fff6e6;border-color:#efd6a8;">
              <span class="pill pill-local">默认音效</span>
              <span class="audio-name" style="flex:1;max-width:none;" title="${esc(synthMeta)}">${esc(synthMeta)}</span>
              ${defaultBtns}
            </div>
            ${
              list.length
                ? list
                    .map((url, idx) => {
                      const fname = url.split('/').pop().split('?')[0];
                      return `
                        <div class="audio-row">
                          <span class="pill pill-cloud">自定义</span>
                          <span class="audio-name" title="${esc(url)}">${esc(fname)}</span>
                          <audio controls preload="metadata" src="${esc(resolvePreviewUrl(url))}"></audio>
                          <button class="btn btn-danger" style="padding:5px 10px;font-size:12px;" data-audio-del="${esc(g.key)}" data-audio-idx="${idx}">删除</button>
                        </div>`;
                    })
                    .join('')
                : `<div class="field-hint">尚未上传自定义音频文件（小游戏将播放上方默认合成音效）</div>`
            }
          </div>
        </div>
      `;
    }).join('');
  }

  function renderThemeEditor() {
    const prov = getSelectedProvince();
    const item = getSelectedItem();
    if (!prov || !item) return `<div class="empty-state">请选择左侧主题</div>`;

    let body = '';
    if (state.themeTab === 'params') body = renderThemeParams(item);
    else if (state.themeTab === 'assets') body = renderThemeAssets(item);
    else body = renderThemeAudio(item);

    return `
      <div class="panel-header">
        <div>
          <h2>${esc(item.name)}</h2>
          <div class="panel-header-sub">
            <span class="pill pill-muted">${esc(prov.name)} / ${esc(item.id)}</span>
            <span class="pill ${item.deliveryMode === 'local' ? 'pill-local' : 'pill-cloud'}">${item.deliveryMode === 'local' ? '本地打包主题' : '云端热更主题'}</span>
            <span class="pill pill-muted">v${esc(item.version || '1.0.0')}</span>
          </div>
        </div>
        <button id="btnDeleteItem" class="btn btn-danger">删除该主题</button>
      </div>
      <div class="tabs">
        <button class="tab ${state.themeTab === 'params' ? 'active' : ''}" data-tab="params">参数与文案</button>
        <button class="tab ${state.themeTab === 'assets' ? 'active' : ''}" data-tab="assets">2D / 3D 素材</button>
        <button class="tab ${state.themeTab === 'audio' ? 'active' : ''}" data-tab="audio">声音素材</button>
      </div>
      ${body}
    `;
  }

  function renderGlobalSettings() {
    const flags = (state.draft && state.draft.featureFlags) || {};
    const plates = (state.draft && state.draft.plates) || [];
    return `
      <div class="panel-header">
        <div>
          <h2>⚙️ 公共设置与底盘库</h2>
          <div class="panel-header-sub">通用飞行素材、流量主开关与跨主题复用底盘</div>
        </div>
      </div>
      ${flightCards()}
      <div class="card">
        <h3>微信流量主广告位开关</h3>
        <label class="switch-row" style="margin-bottom:12px;">
          <input id="gEnableAd" type="checkbox" ${flags.enableRewardedAd ? 'checked' : ''} />
          <span>开启激励视频广告位（未开通流量主前请保持关闭，避免显示死按钮）</span>
        </label>
        <label class="field">
          <span>激励视频 adUnitId</span>
          <input id="gAdUnitId" type="text" value="${esc(flags.rewardedAdUnitId || '')}" placeholder="adunit-xxxxxxxx" />
        </label>
      </div>
      <div class="card">
        <h3>公共底盘库 <label class="btn-mini" style="cursor:pointer;">+ 上传新底盘 .glb<input id="gUploadPlate" type="file" accept=".glb" style="display:none;" /></label></h3>
        <div class="asset-list">
          ${plates
            .map(
              (pl, i) => `
            <div class="audio-row">
              <strong>${esc(pl.name || pl.id)}</strong>
              <span class="audio-name" style="flex:1;max-width:none;">${esc(pl.url)}</span>
              ${
                resolvePreviewUrl(pl.url)
                  ? `<button class="btn-mini" data-preview-3d="${esc(resolvePreviewUrl(pl.url))}" data-preview-title="${esc(pl.name)}">预览</button>`
                  : ''
              }
              <button class="btn btn-danger" style="padding:4px 9px;font-size:12px;" data-del-plate="${i}">移除</button>
            </div>`
            )
            .join('')}
        </div>
      </div>
    `;
  }

  function landingRoute() {
    const provinces = state.draft.provinces;
    const ids = state.draft.featureFlags?.landingOrder;
    const remaining = new Map(provinces.map(p => [p.id, p]));
    const route = [];
    for (const id of Array.isArray(ids) ? ids : []) {
      if (remaining.has(id)) route.push(remaining.get(id));
      remaining.delete(id);
    }
    return route.concat(Array.from(remaining.values()));
  }

  function saveRoute(route) {
    (state.draft.featureFlags ||= {}).landingOrder = route.map(p => p.id);
    markDirty();
  }

  function renderLandingOrder(panel) {
    const route = landingRoute();
    panel.innerHTML = `
      <div class="panel-header"><div>
        <h2>落地顺序</h2>
        <div class="panel-header-sub">新旅程从第 1 站开始，最后一站之后回到首站。老玩家续玩时保留所在城市。</div>
      </div></div>
      <section class="card">
        <h3>航线预览</h3>
        <p aria-live="polite">${route.map(p => esc(p.name)).join(' → ') || '请先新增城市'}</p>
        <div class="field-hint">新城市自动追加到末尾。调整后请保存草稿并发布，游戏启动读取新配置后生效。</div>
      </section>
      <section class="card route-list">
        ${route.map((p, i) => `
          <div class="audio-row" data-stop="${i}">
            <span class="pill ${i ? 'pill-muted' : 'pill-ok'}">第 ${i + 1} 站</span>
            <div class="stop-title"><strong>${esc(p.name)}</strong><div class="field-hint">${esc(p.city || '')}</div></div>
            <button class="btn-mini" data-move="first" ${i ? '' : 'disabled'}>设为首站</button>
            <button class="btn-mini" data-move="up" ${i ? '' : 'disabled'}>↑ 上移</button>
            <button class="btn-mini" data-move="down" ${i === route.length - 1 ? 'disabled' : ''}>↓ 下移</button>
          </div>`).join('')}
      </section>`;
    panel.querySelectorAll('[data-move]').forEach(button => {
      button.onclick = () => {
        const from = Number(button.closest('[data-stop]').dataset.stop);
        const action = button.dataset.move;
        const to = action === 'first' ? 0 : from + (action === 'up' ? -1 : 1);
        const [stop] = route.splice(from, 1);
        route.splice(to, 0, stop);
        saveRoute(route);
        renderAll();
      };
    });
  }

  function renderMain() {
    const panel = $('mainPanel');
    $('btnLandingOrder').setAttribute('aria-pressed', String(state.view === 'route'));
    if (state.view === 'route') {
      renderLandingOrder(panel);
    } else if (state.view === 'global') {
      panel.innerHTML = renderGlobalSettings();
      bindGlobalEvents();
    } else if (state.view === 'province') {
      panel.innerHTML = renderProvinceEditor();
      bindProvinceEvents();
    } else {
      panel.innerHTML = renderThemeEditor();
      bindThemeEvents();
    }
  }

  function renderAll() {
    updateHeaderBadges();
    renderSidebar();
    renderMain();
  }

  function bindProvinceEvents() {
    const prov = getSelectedProvince();
    if (!prov) return;
    bindFlightCards(prov.id);
    const bindVal = (id, fn) => {
      const el = $(id);
      if (!el) return;
      el.oninput = () => {
        fn(el.value);
        markDirty();
        renderSidebar();
      };
    };
    bindVal('pName', (v) => (prov.name = v));
    bindVal('pCity', (v) => (prov.city = v));
    bindVal('pWelcome', (v) => (prov.welcome = v));
    bindVal('pAccent', (v) => (prov.accentColor = v));
    bindVal('pBgTint', (v) => (prov.bgTint = v));

    const delBtn = $('btnDeleteProv');
    if (delBtn) {
      delBtn.onclick = () => {
        if (!confirm(`确定删除城市「${prov.name}」及其下的 ${(prov.items || []).length} 个主题吗？（保存草稿后生效）`)) return;
        state.draft.provinces = state.draft.provinces.filter((p) => p.id !== prov.id);
        saveRoute(landingRoute());
        state.selectedProvinceId = state.draft.provinces[0] ? state.draft.provinces[0].id : null;
        state.selectedItemId = null;
        markDirty();
        renderAll();
      };
    }

    const addQuiz = $('btnAddQuiz');
    if (addQuiz) {
      addQuiz.onclick = () => {
        prov.quizzes = prov.quizzes || [];
        prov.quizzes.push({ q: '新题目', options: ['选项A', '选项B', '选项C'], answer: 0, tip: '' });
        markDirty();
        renderMain();
      };
    }
    document.querySelectorAll('[data-del-quiz]').forEach((btn) => {
      btn.onclick = () => {
        prov.quizzes.splice(Number(btn.dataset.delQuiz), 1);
        markDirty();
        renderMain();
      };
    });
    document.querySelectorAll('[data-qfield]').forEach((el) => {
      el.oninput = () => {
        prov.quizzes[Number(el.dataset.qidx)][el.dataset.qfield] = el.value;
        markDirty();
      };
    });
    document.querySelectorAll('[data-qopt]').forEach((el) => {
      el.oninput = () => {
        const q = prov.quizzes[Number(el.dataset.qidx)];
        q.options = q.options || ['', '', ''];
        q.options[Number(el.dataset.qopt)] = el.value;
        markDirty();
      };
    });
    document.querySelectorAll('[data-qans]').forEach((el) => {
      el.onchange = () => {
        prov.quizzes[Number(el.dataset.qidx)].answer = Number(el.dataset.qans);
        markDirty();
        renderMain();
      };
    });
  }

  function bindGlobalEvents() {
    bindFlightCards();
    const flags = state.draft.featureFlags || (state.draft.featureFlags = {});
    const en = $('gEnableAd');
    if (en) en.onchange = () => { flags.enableRewardedAd = en.checked; markDirty(); };
    const ad = $('gAdUnitId');
    if (ad) ad.oninput = () => { flags.rewardedAdUnitId = ad.value.trim(); markDirty(); };
    const up = $('gUploadPlate');
    if (up) {
      up.onchange = async () => {
        const file = up.files[0];
        if (!file) return;
        try {
          const uploaded = await uploadFileToCos(file, 'plates');
          state.draft.plates = state.draft.plates || [];
          state.draft.plates.push({ id: file.name.replace(/\.glb$/i, ''), name: file.name, url: uploaded.url });
          markDirty();
          renderMain();
          showToast('底盘模型已上传至 COS');
        } catch (err) {
          showToast(err.message, true);
        }
      };
    }
    document.querySelectorAll('[data-del-plate]').forEach((btn) => {
      btn.onclick = () => {
        state.draft.plates.splice(Number(btn.dataset.delPlate), 1);
        markDirty();
        renderMain();
      };
    });
    bindPreview3DButtons();
  }

  function bindPreview3DButtons() {
    document.querySelectorAll('[data-preview-3d]').forEach((btn) => {
      btn.onclick = () => open3DPreview(btn.getAttribute('data-preview-3d') || '', btn.getAttribute('data-preview-title') || '3D 预览');
    });
  }

  async function uploadFileToCos(file, folder) {
    showToast(`正在上传 ${file.name}...`);
    const base64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('读取文件失败'));
      reader.readAsDataURL(file);
    });
    return api('/api/upload', {
      method: 'POST',
      body: JSON.stringify({
        filename: file.name,
        folder,
        contentType: file.type,
        dataBase64: base64,
      }),
    });
  }

  function bindThemeEvents() {
    const prov = getSelectedProvince();
    const item = getSelectedItem();
    if (!prov || !item) return;
    const t = item.theme || (item.theme = {});
    const pc = t.progressCopy || (t.progressCopy = {});

    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.onclick = () => {
        state.themeTab = btn.dataset.tab;
        renderMain();
      };
    });

    const delItem = $('btnDeleteItem');
    if (delItem) {
      delItem.onclick = () => {
        if (!confirm(`确定删除主题「${item.name}」吗？（保存草稿后生效）`)) return;
        prov.items = prov.items.filter((x) => x.id !== item.id);
        state.selectedItemId = prov.items[0] ? prov.items[0].id : null;
        state.view = state.selectedItemId ? 'theme' : 'province';
        markDirty();
        renderAll();
      };
    }

    const bindInput = (id, fn, rerenderSidebar = false) => {
      const el = $(id);
      if (!el) return;
      el.oninput = () => {
        fn(el.value);
        markDirty();
        if (rerenderSidebar) renderSidebar();
      };
      if (el.tagName === 'SELECT') el.onchange = el.oninput;
    };

    bindInput('itName', (v) => { item.name = v; t.name = v; }, true);
    bindInput('itBadge', (v) => (item.badge = v));
    bindInput('itUnlock', (v) => (item.unlockType = v));
    bindInput('itDelivery', (v) => { item.deliveryMode = v; }, true);
    bindInput('itVersion', (v) => (item.version = v));
    bindInput('itDesc', (v) => (item.desc = v));
    bindInput('tProgressStyle', (v) => (t.progressStyle = v));
    bindInput('tStageTitle', (v) => (t.stageTitle = v));
    bindInput('tOozeSub', (v) => (t.oozeSub = v));
    bindInput('tDropTitle', (v) => (t.dropTitle = v));
    bindInput('tPcActive', (v) => (pc.active = v));
    bindInput('tPcFew', (v) => (pc.fewLeft = v));
    bindInput('tPcDone', (v) => (pc.done = v));

    const bumpBtn = $('btnBumpVersion');
    if (bumpBtn) {
      bumpBtn.onclick = () => {
        item.version = bumpSemver(item.version);
        markDirty();
        renderMain();
      };
    }

    const sp = $('tSprinkles');
    if (sp) sp.onchange = () => { t.showSprinkles = sp.checked; markDirty(); };
    const pl = $('tPleats');
    if (pl) pl.onchange = () => { t.showPleats = pl.checked; markDirty(); };

    // Detailed configurable parameters (theme.params)
    t.params = t.params || {};
    document.querySelectorAll('[data-param-key]').forEach((el) => {
      const key = el.dataset.paramKey;
      const ptype = el.dataset.paramType;
      const handler = () => {
        if (ptype === 'checkbox') {
          t.params[key] = el.checked;
          const span = el.nextElementSibling;
          if (span) span.textContent = el.checked ? '已开启' : '已关闭';
        } else if (ptype === 'select') {
          t.params[key] = el.value;
        } else {
          if (el.value === '') delete t.params[key];
          else t.params[key] = Math.min(Number(el.max), Math.max(Number(el.min), Number(el.value)));
        }
        markDirty();
      };
      el.oninput = handler;
      el.onchange = handler;
    });
    document.querySelectorAll('[data-reset-group]').forEach((btn) => {
      btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const grp = PARAM_GROUPS.find((g) => g.id === btn.dataset.resetGroup);
        if (!grp) return;
        grp.fields.forEach((f) => { t.params[f.key] = f.def; });
        markDirty();
        renderMain();
        showToast(`已恢复「${grp.title}」默认值`);
      };
    });

    // Colors
    document.querySelectorAll('[data-color-hex]').forEach((el) => {
      el.oninput = () => {
        const key = el.dataset.colorHex;
        const rgb = hexToRgb(el.value);
        if (key === 'crackLineColor') {
          const alpha = (t[key] && t[key][3] !== undefined) ? t[key][3] : 0.88;
          t[key] = [rgb[0], rgb[1], rgb[2], alpha];
        } else {
          t[key] = rgb;
        }
        markDirty();
        // Update numeric inputs inline without breaking color picker drag
        [0, 1, 2].forEach((i) => {
          const inp = document.querySelector(`[data-color-idx="${key}:${i}"]`);
          if (inp) inp.value = rgb[i];
        });
      };
    });
    document.querySelectorAll('[data-color-idx]').forEach((el) => {
      el.oninput = () => {
        const [key, idxStr] = el.dataset.colorIdx.split(':');
        const idx = Number(idxStr);
        t[key] = Array.isArray(t[key]) ? t[key].slice() : (key === 'crackLineColor' ? [0.5, 0.3, 0.1, 0.88] : [0.5, 0.5, 0.5]);
        t[key][idx] = Math.max(0, Math.min(1, Number(el.value) || 0));
        const picker = document.querySelector(`[data-color-hex="${key}"]`);
        if (picker && idx < 3) picker.value = rgbToHex(t[key]);
        markDirty();
      };
    });

    // 2D / 3D URL inputs
    document.querySelectorAll('[data-role="url-input"]').forEach((el) => {
      el.onchange = () => {
        if (el.dataset.slotIcon) {
          t.icons = t.icons || {};
          t.icons[el.dataset.slotIcon] = el.value.trim();
        } else {
          t[el.dataset.slotKey] = el.value.trim();
        }
        markDirty();
        renderMain();
      };
    });

    // 2D / 3D per-slot upload
    document.querySelectorAll('[data-role="file-upload"]').forEach((input) => {
      input.onchange = async () => {
        const file = input.files[0];
        if (!file) return;
        const folder = input.dataset.slotIcon
          ? `themes/${item.id}/icons`
          : input.dataset.kind === 'model'
            ? `themes/${item.id}/models`
            : `themes/${item.id}`;
        try {
          const uploaded = await uploadFileToCos(file, folder);
          if (input.dataset.slotIcon) {
            t.icons = t.icons || {};
            t.icons[input.dataset.slotIcon] = uploaded.url;
          } else {
            t[input.dataset.slotKey] = uploaded.url;
          }
          markDirty();
          renderMain();
          showToast(`已上传并绑定 ${file.name} (${(uploaded.size / 1024).toFixed(1)} KB)`);
        } catch (err) {
          showToast(err.message, true);
        }
      };
    });

    // 2D / 3D per-slot delete
    document.querySelectorAll('[data-role="delete-asset"]').forEach((btn) => {
      btn.onclick = async () => {
        const isIcon = Boolean(btn.dataset.slotIcon);
        const curUrl = isIcon ? (t.icons && t.icons[btn.dataset.slotIcon]) : t[btn.dataset.slotKey];
        if (!curUrl) return;
        const alsoCos = isCosOwnedUrl(curUrl) && confirm('是否同时从腾讯云 COS 删除该文件？（取消则仅解除当前主题绑定）');
        try {
          if (alsoCos) {
            await api(`/api/object?url=${encodeURIComponent(curUrl)}`, { method: 'DELETE' });
          }
          if (isIcon) t.icons[btn.dataset.slotIcon] = '';
          else t[btn.dataset.slotKey] = '';
          markDirty();
          renderMain();
          showToast(alsoCos ? '已解除绑定并从 COS 删除' : '已解除当前槽位绑定');
        } catch (err) {
          showToast(err.message, true);
        }
      };
    });

    // Audio multi-file upload & delete
    document.querySelectorAll('[data-audio-upload]').forEach((input) => {
      input.onchange = async () => {
        const files = Array.from(input.files || []);
        if (!files.length) return;
        const group = input.dataset.audioUpload;
        try {
          t.audio = t.audio || {};
          t.audio[group] = Array.isArray(t.audio[group]) ? t.audio[group] : [];
          for (const file of files) {
            const uploaded = await uploadFileToCos(file, `themes/${item.id}/audio/${group}`);
            t.audio[group].push(uploaded.url);
          }
          markDirty();
          renderMain();
          showToast(`已批量上传 ${files.length} 条音频至 ${group}`);
        } catch (err) {
          showToast(err.message, true);
        }
      };
    });
    document.querySelectorAll('[data-audio-del]').forEach((btn) => {
      btn.onclick = async () => {
        const group = btn.dataset.audioDel;
        const idx = Number(btn.dataset.audioIdx);
        const url = t.audio[group][idx];
        const alsoCos = isCosOwnedUrl(url) && confirm('是否同时从腾讯云 COS 删除该音频文件？');
        try {
          if (alsoCos) {
            await api(`/api/object?url=${encodeURIComponent(url)}`, { method: 'DELETE' });
          }
          t.audio[group].splice(idx, 1);
          markDirty();
          renderMain();
          showToast('已删除音频');
        } catch (err) {
          showToast(err.message, true);
        }
      };
    });

    document.querySelectorAll('[data-synth-play]').forEach((btn) => {
      btn.onclick = () => {
        playDefaultSynth(btn.getAttribute('data-synth-play'), btn.getAttribute('data-synth-variant'), t.params || {});
      };
    });

    // Auto-generate composed 3D + sugar shell + sprinkles + face snapshot -> upload directly to COS
    const snapBtn = document.querySelector('[data-role="gen-snapshot"]');
    if (snapBtn) {
      snapBtn.onclick = async () => {
        if (!t.squishyModel) return showToast('请先配置 3D 捏捏本体 (.glb)', true);
        snapBtn.disabled = true;
        snapBtn.textContent = '合成中...';
        try {
          const dataUrl = await window.captureComposedSnapshot({
            modelUrl: resolvePreviewUrl(t.squishyModel),
            shellTexUrl: resolvePreviewUrl(t.matcapShell),
            faceUrl: resolvePreviewUrl(t.faceSticker),
            rimColor: t.rimColor || [0.76, 0.48, 0.14],
            showSprinkles: Boolean(t.showSprinkles),
            size: 256,
          });
          const uploaded = await api('/api/upload', {
            method: 'POST',
            body: JSON.stringify({
              filename: `${item.id}_snap.png`,
              folder: 'v2_thumbs',
              contentType: 'image/png',
              dataBase64: dataUrl,
            }),
          });
          t.thumbnail = uploaded.url;
          markDirty();
          renderMain();
          showToast(`已生成并上传完整合成快照 (${(uploaded.size / 1024).toFixed(1)} KB)`);
        } catch (err) {
          showToast(`生成快照失败：${err.message}`, true);
        } finally {
          snapBtn.disabled = false;
          snapBtn.textContent = '生成合成快照';
        }
      };
    }

    bindPreview3DButtons();
  }

  // Modal helpers
  function openModal(title, html) {
    $('modalTitle').textContent = title;
    $('modalBody').innerHTML = html;
    $('modalOverlay').classList.remove('hidden');
  }
  function closeModal() {
    $('modalOverlay').classList.add('hidden');
    $('modalBody').innerHTML = '';
  }

  async function open3DPreview(url, title) {
    openModal(
      `🧊 ${title}`,
      `<div id="glbStage" style="width:100%;height:420px;border-radius:12px;background:#f3ece0;display:flex;align-items:center;justify-content:center;overflow:hidden;">正在加载 3D 模型...</div>
       <div id="glbMeta" class="field-hint" style="margin-top:8px;">拖拽可 360° 旋转，滚轮缩放 · 来源：${esc(url)}</div>`
    );
    try {
      const stats = await window.mountGlbViewer($('glbStage'), url);
      if ($('glbMeta') && stats) {
        $('glbMeta').textContent = `顶点数: ${stats.verts} · 三角面: ${stats.tris} · 大小: ${stats.sizeKB} KB · 拖拽 360° 旋转 / 滚轮缩放`;
      }
    } catch (err) {
      if ($('glbStage')) {
        $('glbStage').innerHTML = `<div style="text-align:center;color:#9a5610;">3D 预览加载失败：${esc(err.message)}<br><a href="${esc(url)}" target="_blank">点击直接下载 .glb 文件</a></div>`;
      }
    }
  }

  async function openCosBrowser() {
    openModal('☁️ 腾讯云 COS 存储桶资源库', `<div class="field-hint">正在读取对象列表...</div>`);
    try {
      const data = await api('/api/objects');
      const items = data.items || [];
      $('modalBody').innerHTML = `
        <div style="margin-bottom:10px;color:var(--muted);font-size:12.5px;">共 ${items.length} 个对象 · 桶：${esc(state.cos.bucket)}</div>
        <table class="cos-table">
          <thead><tr><th>路径 Key</th><th>大小</th><th>操作</th></tr></thead>
          <tbody>
            ${items
              .map(
                (o) => `
              <tr>
                <td style="word-break:break-all;">${esc(o.key)}</td>
                <td style="white-space:nowrap;">${(o.size / 1024).toFixed(1)} KB</td>
                <td style="white-space:nowrap;">
                  <button class="btn-mini" data-copy-url="${esc(o.url)}">复制链接</button>
                  ${
                    o.key !== 'cms/config.json' && o.key !== 'themes/manifest.json'
                      ? `<button class="btn-mini" style="color:#c94635;" data-cos-del="${esc(o.key)}">删除</button>`
                      : ''
                  }
                </td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      `;
      $('modalBody').querySelectorAll('[data-copy-url]').forEach((b) => {
        b.onclick = () => {
          navigator.clipboard.writeText(b.dataset.copyUrl).then(() => showToast('已复制资源 URL'));
        };
      });
      $('modalBody').querySelectorAll('[data-cos-del]').forEach((b) => {
        b.onclick = async () => {
          if (!confirm(`确定永久删除 COS 对象 ${b.dataset.cosDel} 吗？`)) return;
          try {
            await api(`/api/object?key=${encodeURIComponent(b.dataset.cosDel)}`, { method: 'DELETE' });
            showToast('已删除 COS 文件');
            openCosBrowser();
          } catch (err) {
            showToast(err.message, true);
          }
        };
      });
    } catch (err) {
      $('modalBody').innerHTML = `<div class="error-text">${esc(err.message)}</div>`;
    }
  }

  async function saveDraft() {
    const btn = $('btnSaveDraft');
    btn.disabled = true;
    try {
      const res = await api('/api/config', { method: 'PUT', body: JSON.stringify(state.draft) });
      state.draft = res.draft;
      state.dirty = false;
      updateHeaderBadges();
      showToast(`草稿已保存至 COS（v${state.draft.draftRevision}）`);
    } catch (err) {
      showToast(err.message, true);
    } finally {
      btn.disabled = false;
    }
  }

  function fmtDiffVal(v) {
    if (v === null || v === undefined || v === '') return '（空）';
    if (typeof v === 'object') return JSON.stringify(v);
    return String(v);
  }

  function validateTravel(draft) {
    const seen = new Set();
    if (!draft.provinces?.length) return '请至少配置一个城市';
    for (const p of draft.provinces) {
      if (!p.items?.length || p.items[0].unlockType !== 'free') return p.name + ' 的首款捏捏应设为免费，供首次降落使用';
      for (const entry of [p, ...p.items]) {
        if (!/^[\w-]+$/.test(entry.id) || entry.id in Object.prototype || seen.has(entry.id)) return '无效或重复的 ID · ' + entry.id;
        seen.add(entry.id);
      }
      if (p.items.some(i => i.unlockType === 'quiz') &&
          !p.quizzes?.some(q => q.q?.trim() && q.options?.length === 3 && q.options.every(o => o.trim()) && [0,1,2].includes(q.answer))) {
        return p.name + ' 需要至少一道完整的解锁题';
      }
    }
    return '';
  }

  async function publishDraft() {
    const invalid = validateTravel(state.draft);
    if (invalid) return showToast(invalid, true);
    if (state.dirty) {
      await saveDraft();
      if (state.dirty) return;
    }
    const btn = $('btnPublish');
    btn.disabled = true;
    try {
      const { diff } = await api('/api/publish-diff');
      const addCount =
        diff.provinceDiffs.filter((d) => d.type === 'add').length +
        diff.themeDiffs.filter((d) => d.type === 'add').length;
      const modCount =
        (diff.flagChanges.length ? 1 : 0) +
        diff.provinceDiffs.filter((d) => d.type === 'modify').length +
        diff.themeDiffs.filter((d) => d.type === 'modify').length;
      const delCount =
        diff.provinceDiffs.filter((d) => d.type === 'remove').length +
        diff.themeDiffs.filter((d) => d.type === 'remove').length;

      const renderRows = (changes) =>
        changes
          .map(
            (c) => `
          <div class="diff-row">
            <span class="diff-field">${esc(c.field === 'landingOrder' ? '落地顺序' : c.field)}</span>
            <span><span class="diff-old">${esc(fmtDiffVal(c.before))}</span> → <span class="diff-new">${esc(fmtDiffVal(c.after))}</span></span>
          </div>`
          )
          .join('');

      let bodyHtml = `
        <div class="diff-summary">
          <span class="pill pill-muted">线上 v${diff.fromRevision} → 发布后 v${diff.toRevision}</span>
          <span class="diff-tag-add">+${addCount} 新增</span>
          <span class="diff-tag-mod">~${modCount} 修改</span>
          <span class="diff-tag-del">-${delCount} 删除</span>
        </div>
      `;

      if (diff.totalChanges === 0) {
        bodyHtml += `<div class="diff-card" style="text-align:center;color:var(--muted);padding:24px;">当前草稿与线上 <code>themes/manifest.json</code> 完全一致，没有检测到变更。</div>`;
      } else {
        if (diff.flagChanges.length) {
          bodyHtml += `<div class="diff-card"><div class="diff-card-head"><span class="diff-tag-mod">修改</span> 公共设置、落地顺序与飞行素材</div>${renderRows(diff.flagChanges)}</div>`;
        }
        diff.provinceDiffs.forEach((pd) => {
          const tag = pd.type === 'add' ? '<span class="diff-tag-add">新增城市</span>' : pd.type === 'remove' ? '<span class="diff-tag-del">删除城市</span>' : '<span class="diff-tag-mod">修改城市</span>';
          bodyHtml += `<div class="diff-card"><div class="diff-card-head">${tag} 📍 ${esc(pd.name)} (${esc(pd.id)})</div>${pd.changes.length ? renderRows(pd.changes) : ''}</div>`;
        });
        diff.themeDiffs.forEach((td) => {
          const tag = td.type === 'add' ? '<span class="diff-tag-add">新增主题</span>' : td.type === 'remove' ? '<span class="diff-tag-del">删除主题</span>' : '<span class="diff-tag-mod">修改主题</span>';
          bodyHtml += `<div class="diff-card"><div class="diff-card-head">${tag} ${esc(td.provName)} / ${esc(td.name)}</div>${td.changes.length ? renderRows(td.changes) : ''}</div>`;
        });
      }

      bodyHtml += `
        <div class="diff-footer">
          <button type="button" class="btn btn-ghost" id="btnCancelPublish">取消</button>
          <button type="button" class="btn btn-primary" id="btnConfirmPublish">${diff.totalChanges === 0 ? '仍要重新发布' : '确认发布到线上'}</button>
        </div>
      `;

      openModal('发布前变更对比 (Diff)', bodyHtml);
      $('btnCancelPublish').onclick = closeModal;
      $('btnConfirmPublish').onclick = async () => {
        const cb = $('btnConfirmPublish');
        cb.disabled = true;
        cb.textContent = '发布中...';
        try {
          const res = await api('/api/publish', { method: 'POST' });
          state.publishedMeta = {
            revision: res.revision,
            publishedAt: res.publishedAt,
            themeCount: res.themeCount,
          };
          if (state.draft) state.draft.publishedRevision = res.revision;
          updateHeaderBadges();
          closeModal();
          showToast(`发布成功！线上 v${res.revision}（共 ${res.themeCount} 款主题）`);
        } catch (err) {
          showToast(err.message, true);
          cb.disabled = false;
          cb.textContent = '确认发布到线上';
        }
      };
    } catch (err) {
      showToast(`对比失败：${err.message}`, true);
    } finally {
      btn.disabled = false;
    }
  }

  async function loadWorkspace() {
    const me = await api('/api/me');
    state.user = me.user;
    state.cos = me.cos;
    const cfg = await api('/api/config');
    state.draft = cfg.draft;
    state.publishedMeta = cfg.publishedMeta;
    state.dirty = false;
    if (state.draft.provinces && state.draft.provinces.length) {
      state.selectedProvinceId = state.draft.provinces[0].id;
      const items = state.draft.provinces[0].items || [];
      if (items.length) {
        state.selectedItemId = items[0].id;
        state.view = 'theme';
      } else {
        state.view = 'province';
      }
    }
    $('loginView').classList.add('hidden');
    $('appView').classList.remove('hidden');
    renderAll();
  }

  // Global bindings
  $('loginForm').onsubmit = async (e) => {
    e.preventDefault();
    $('loginError').textContent = '';
    try {
      const loginRes = await api('/api/login', {
        method: 'POST',
        body: JSON.stringify({
          username: $('loginUser').value.trim(),
          password: $('loginPass').value,
        }),
      });
      if (loginRes.token) setToken(loginRes.token);
      await loadWorkspace();
    } catch (err) {
      $('loginError').textContent = err.message;
    }
  };
  $('btnLogout').onclick = async () => {
    await api('/api/logout', { method: 'POST' }).catch(() => {});
    setToken('');
    location.reload();
  };
  $('btnAddProvince').onclick = addProvince;
  $('btnSaveDraft').onclick = saveDraft;
  $('btnPublish').onclick = publishDraft;
  $('btnCosBrowser').onclick = openCosBrowser;
  $('btnLandingOrder').onclick = () => { state.view = 'route'; renderAll(); };
  $('btnGlobalSettings').onclick = () => { state.view = 'global'; renderAll(); };
  $('modalClose').onclick = closeModal;
  $('modalOverlay').onclick = (e) => { if (e.target === $('modalOverlay')) closeModal(); };

  // Auto-resume session if already logged in
  loadWorkspace().catch(() => {
    $('loginView').classList.remove('hidden');
    $('appView').classList.add('hidden');
  });
})();
