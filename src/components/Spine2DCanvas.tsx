import React, { useEffect, useRef, useState } from 'react';
import type { ApkSpineTriplet } from '../data/apkAssetManifest';

interface AtlasRegion {
  page: string;
  x: number;
  y: number;
  w: number;
  h: number;
  origW: number;
  origH: number;
  rotate: boolean;
}

interface SpineBoneDef {
  name: string;
  parent?: string;
  x?: number;
  y?: number;
  rotation?: number;
  scaleX?: number;
  scaleY?: number;
}

interface SpineSlotDef {
  name: string;
  bone: string;
  attachment?: string | null;
}

interface SpineAttachmentDef {
  x?: number;
  y?: number;
  scaleX?: number;
  scaleY?: number;
  rotation?: number;
  width?: number;
  height?: number;
  path?: string;
}

interface SpineJsonDoc {
  bones?: SpineBoneDef[];
  slots?: SpineSlotDef[];
  skins?:
    | Array<{ name: string; attachments?: Record<string, Record<string, SpineAttachmentDef>> }>
    | Record<string, Record<string, Record<string, SpineAttachmentDef>>>;
  animations?: Record<
    string,
    {
      slots?: Record<
        string,
        {
          attachment?: Array<{ time?: number; name: string | null }>;
        }
      >;
      bones?: Record<
        string,
        {
          rotate?: Array<{ time?: number; angle?: number }>;
          translate?: Array<{ time?: number; x?: number; y?: number }>;
          scale?: Array<{ time?: number; x?: number; y?: number }>;
        }
      >;
    }
  >;
}

function parseSpineAtlas(atlasText: string): Record<string, AtlasRegion> {
  const regions: Record<string, AtlasRegion> = {};
  let currentPage = '';
  let currentReg: AtlasRegion | null = null;

  for (const raw of atlasText.split(/\r?\n/)) {
    const trimmed = raw.trim();
    if (!trimmed) {
      currentPage = '';
      currentReg = null;
      continue;
    }
    if (!currentPage) {
      if (!trimmed.includes(':')) {
        currentPage = trimmed;
      }
      continue;
    }
    if (!raw.startsWith(' ') && !raw.startsWith('\t') && !trimmed.includes(':')) {
      currentReg = {
        page: currentPage,
        x: 0,
        y: 0,
        w: 0,
        h: 0,
        origW: 0,
        origH: 0,
        rotate: false,
      };
      regions[trimmed] = currentReg;
    } else if (currentReg && trimmed.includes(':')) {
      const idx = trimmed.indexOf(':');
      const k = trimmed.slice(0, idx).trim();
      const v = trimmed.slice(idx + 1).trim();
      if (k === 'rotate') {
        currentReg.rotate = v === 'true' || v === '90' || v === '270';
      } else if (k === 'xy') {
        const [x, y] = v.split(',').map((n) => Number(n.trim()) || 0);
        currentReg.x = x;
        currentReg.y = y;
      } else if (k === 'size') {
        const [w, h] = v.split(',').map((n) => Number(n.trim()) || 0);
        currentReg.w = w;
        currentReg.h = h;
        if (!currentReg.origW) {
          currentReg.origW = w;
          currentReg.origH = h;
        }
      } else if (k === 'orig') {
        const [ow, oh] = v.split(',').map((n) => Number(n.trim()) || 0);
        currentReg.origW = ow;
        currentReg.origH = oh;
      }
    }
  }
  return regions;
}

function sampleScalarTimeline(
  keys: Array<{ time?: number; angle?: number }> | undefined,
  t: number,
  defVal = 0
): number {
  if (!keys || keys.length === 0) return defVal;
  let prev = keys[0];
  if (t <= (prev.time ?? 0)) return prev.angle ?? defVal;
  for (let i = 1; i < keys.length; i++) {
    const cur = keys[i];
    const ct = cur.time ?? 0;
    if (t <= ct) {
      const pt = prev.time ?? 0;
      const span = Math.max(0.0001, ct - pt);
      const ratio = (t - pt) / span;
      const a0 = prev.angle ?? defVal;
      const a1 = cur.angle ?? defVal;
      return a0 + (a1 - a0) * ratio;
    }
    prev = cur;
  }
  return prev.angle ?? defVal;
}

function sampleVec2Timeline(
  keys: Array<{ time?: number; x?: number; y?: number }> | undefined,
  t: number,
  defX: number,
  defY: number
): [number, number] {
  if (!keys || keys.length === 0) return [defX, defY];
  let prev = keys[0];
  if (t <= (prev.time ?? 0)) return [prev.x ?? defX, prev.y ?? defY];
  for (let i = 1; i < keys.length; i++) {
    const cur = keys[i];
    const ct = cur.time ?? 0;
    if (t <= ct) {
      const pt = prev.time ?? 0;
      const span = Math.max(0.0001, ct - pt);
      const ratio = (t - pt) / span;
      const x0 = prev.x ?? defX;
      const y0 = prev.y ?? defY;
      const x1 = cur.x ?? defX;
      const y1 = cur.y ?? defY;
      return [x0 + (x1 - x0) * ratio, y0 + (y1 - y0) * ratio];
    }
    prev = cur;
  }
  return [prev.x ?? defX, prev.y ?? defY];
}

/**
 * Lightweight Spine 3.8 Canvas 2D Player with automatic graceful fallback to static WebP / Chibi 3D.
 */
export const Spine2DCanvas: React.FC<{
  triplet: ApkSpineTriplet;
  width: number;
  height: number;
  className?: string;
  fallback?: React.ReactNode;
}> = ({ triplet, width, height, className = '', fallback = null }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    if (triplet.isBinarySkel) {
      setFailed(true);
      return;
    }

    let cancelled = false;
    let rafId = 0;

    async function boot() {
      try {
        const [atlasRes, jsonRes] = await Promise.all([
          fetch(triplet.atlasUrl),
          fetch(triplet.skelUrl),
        ]);
        if (!atlasRes.ok || !jsonRes.ok) throw new Error('Spine fetch failed');
        const [atlasText, doc] = (await Promise.all([
          atlasRes.text(),
          jsonRes.json(),
        ])) as [string, SpineJsonDoc];

        const regions = parseSpineAtlas(atlasText);
        const baseDir = triplet.atlasUrl.slice(0, triplet.atlasUrl.lastIndexOf('/') + 1);
        const pageNames = Array.from(new Set(Object.values(regions).map((r) => r.page)));
        if (pageNames.length === 0) throw new Error('Empty Spine atlas');

        const pageImages: Record<string, HTMLImageElement> = {};
        await Promise.all(
          pageNames.map(
            (pg) =>
              new Promise<void>((resolve, reject) => {
                const im = new Image();
                im.onload = () => {
                  pageImages[pg] = im;
                  resolve();
                };
                im.onerror = () => reject(new Error(`Missing page ${pg}`));
                im.src = `${baseDir}${pg}`;
              })
          )
        );

        if (cancelled) return;

        // Normalize skin attachments (Spine 3.8 array or 3.7 object)
        let skinMap: Record<string, Record<string, SpineAttachmentDef>> = {};
        if (Array.isArray(doc.skins)) {
          const defSkin = doc.skins.find((s) => s.name === 'default') ?? doc.skins[0];
          skinMap = defSkin?.attachments ?? {};
        } else if (doc.skins && typeof doc.skins === 'object') {
          skinMap = doc.skins.default ?? Object.values(doc.skins)[0] ?? {};
        }

        const bones = doc.bones ?? [{ name: 'root' }];
        const slots = doc.slots ?? [];
        const animEntries = Object.values(doc.animations ?? {});
        const anim = animEntries[0];

        // Compute loop duration
        let duration = 2.0;
        if (anim) {
          let maxT = 0;
          for (const sl of Object.values(anim.slots ?? {})) {
            for (const k of sl.attachment ?? []) maxT = Math.max(maxT, k.time ?? 0);
          }
          for (const bn of Object.values(anim.bones ?? {})) {
            for (const k of bn.rotate ?? []) maxT = Math.max(maxT, k.time ?? 0);
            for (const k of bn.translate ?? []) maxT = Math.max(maxT, k.time ?? 0);
            for (const k of bn.scale ?? []) maxT = Math.max(maxT, k.time ?? 0);
          }
          if (maxT > 0.05) duration = maxT;
        }

        // Compute bounding box at t=0 so we auto-fit nicely inside (width, height)
        const computeWorldBones = (t: number) => {
          const world: Record<
            string,
            { a: number; b: number; c: number; d: number; tx: number; ty: number }
          > = {};
          for (const b of bones) {
            const bt = anim?.bones?.[b.name];
            const [dx, dy] = sampleVec2Timeline(bt?.translate, t, 0, 0);
            const dRot = sampleScalarTimeline(bt?.rotate, t, 0);
            const [sxMul, syMul] = sampleVec2Timeline(bt?.scale, t, 1, 1);

            const lx = (b.x ?? 0) + dx;
            const ly = (b.y ?? 0) + dy;
            const rad = (((b.rotation ?? 0) + dRot) * Math.PI) / 180;
            const sx = (b.scaleX ?? 1) * sxMul;
            const sy = (b.scaleY ?? 1) * syMul;

            const cos = Math.cos(rad);
            const sin = Math.sin(rad);
            const la = cos * sx;
            const lb = -sin * sy;
            const lc = sin * sx;
            const ld = cos * sy;

            const p = b.parent ? world[b.parent] : undefined;
            if (!p) {
              world[b.name] = { a: la, b: lb, c: lc, d: ld, tx: lx, ty: ly };
            } else {
              world[b.name] = {
                a: p.a * la + p.b * lc,
                b: p.a * lb + p.b * ld,
                c: p.c * la + p.d * lc,
                d: p.c * lb + p.d * ld,
                tx: p.a * lx + p.b * ly + p.tx,
                ty: p.c * lx + p.d * ly + p.ty,
              };
            }
          }
          return world;
        };

        const w0 = computeWorldBones(0);
        let minX = Infinity;
        let maxX = -Infinity;
        let minY = Infinity;
        let maxY = -Infinity;
        for (const sl of slots) {
          const attName = sl.attachment;
          if (!attName) continue;
          const att = skinMap[sl.name]?.[attName];
          const wb = w0[sl.bone];
          if (!att || !wb) continue;
          const ax = att.x ?? 0;
          const ay = att.y ?? 0;
          const wx = wb.a * ax + wb.b * ay + wb.tx;
          const wy = wb.c * ax + wb.d * ay + wb.ty;
          const rHalf = Math.max(att.width ?? 64, att.height ?? 64) * 0.65;
          minX = Math.min(minX, wx - rHalf);
          maxX = Math.max(maxX, wx + rHalf);
          minY = Math.min(minY, wy - rHalf);
          maxY = Math.max(maxY, wy + rHalf);
        }
        if (!Number.isFinite(minX)) {
          minX = -150;
          maxX = 150;
          minY = -150;
          maxY = 150;
        }
        const spanW = Math.max(40, maxX - minX);
        const spanH = Math.max(40, maxY - minY);
        const fitScale = Math.min((width * 0.86) / spanW, (height * 0.86) / spanH);
        const centerX = (minX + maxX) * 0.5;
        const centerY = (minY + maxY) * 0.5;

        const startMs = performance.now();

        const renderFrame = (nowMs: number) => {
          if (cancelled) return;
          const canvas = canvasRef.current;
          const ctx = canvas?.getContext('2d');
          if (!canvas || !ctx) return;

          const t = ((nowMs - startMs) / 1000) % duration;
          const world = computeWorldBones(t);

          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.save();
          // Spine world is +Y up; Canvas is +Y down
          ctx.translate(width * 0.5, height * 0.5);
          ctx.scale(fitScale, -fitScale);
          ctx.translate(-centerX, -centerY);

          for (const sl of slots) {
            let activeAtt: string | null | undefined = sl.attachment;
            const attKeys = anim?.slots?.[sl.name]?.attachment;
            if (attKeys && attKeys.length > 0) {
              for (const k of attKeys) {
                if ((k.time ?? 0) <= t) activeAtt = k.name;
                else break;
              }
            }
            if (!activeAtt) continue;
            const att = skinMap[sl.name]?.[activeAtt];
            if (!att) continue;
            const regKey = att.path ?? activeAtt;
            const reg = regions[regKey];
            const wb = world[sl.bone];
            if (!reg || !wb) continue;
            const img = pageImages[reg.page];
            if (!img) continue;

            ctx.save();
            ctx.transform(wb.a, wb.c, wb.b, wb.d, wb.tx, wb.ty);
            ctx.translate(att.x ?? 0, att.y ?? 0);
            const attRad = ((att.rotation ?? 0) * Math.PI) / 180;
            if (attRad !== 0) ctx.rotate(attRad);
            ctx.scale(att.scaleX ?? 1, -(att.scaleY ?? 1));

            const dw = att.width ?? reg.origW;
            const dh = att.height ?? reg.origH;
            if (reg.rotate) {
              ctx.rotate(-Math.PI / 2);
              ctx.drawImage(img, reg.x, reg.y, reg.h, reg.w, -dh / 2, -dw / 2, dh, dw);
            } else {
              ctx.drawImage(img, reg.x, reg.y, reg.w, reg.h, -dw / 2, -dh / 2, dw, dh);
            }
            ctx.restore();
          }

          ctx.restore();
          rafId = requestAnimationFrame(renderFrame);
        };

        rafId = requestAnimationFrame(renderFrame);
      } catch {
        if (!cancelled) setFailed(true);
      }
    }

    void boot();
    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [triplet, width, height]);

  if (failed) {
    return <>{fallback}</>;
  }

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{ width, height }}
      className={`pointer-events-none select-none ${className}`}
    />
  );
};
