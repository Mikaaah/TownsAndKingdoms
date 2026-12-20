// Orthographic, depth-tested cuboids. All lengths use Minecraft skin pixels.
// Only redraw on a loadout, view or size change, including on low-power devices.
const RAD = Math.PI / 180;
const startAngle = -16;
// layers.webp contains eight sets per row. Each 64×64 tile stacks
// the outer texture over the matching 64×32 leggings texture.
const materials = [
  'iron','chainmail','leather','gold','diamond','netherite','turtle','copper',
  'gravitite','neptune','obsidian','phoenix','sentry','valkyrie','zanite',
  'lunar_stone','solar_crystal','skyjade','stormforged','stratus','resonarium','warden',
  'armor_faraday','armor_steel','blastproof','atmospheric','legendary_monsters:fiery','mossy',
  'shulker','chorus_mask','withered_ribcage','anchor','arctic','fiery','ironwood','knightmetal','naga','phantom','steeleaf',
  'travellers','yeti','backpack','stray','cursed_mask','unholy_cursed_mask',
  'diamond_artefacts','emerald_artefacts','netherite_artefacts','copper_diving','netherite_diving','cardboard','shield','elytra'
];

function texture(url, icon = false) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const image = document.createElement('canvas');
        image.width = img.naturalWidth;
        image.height = Math.min(img.naturalHeight, img.naturalWidth);
        const ctx = image.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0);
        const w = image.width, h = image.height;
        const data = ctx.getImageData(0, 0, w, h).data;
        if (!icon) return resolve({ w, h, data });
        // The handbook has both native-size sprites and nearest-neighbour enlargements.
        let stride = 1;
        outer: for (const n of [16, 24, 32, 48]) {
          if (w % n || w <= n || h !== w) continue;
          const step = w / n;
          for (let y = 0; y < h; y++) for (let x = 1; x < w; x++) {
            const i = (y * w + x) * 4;
            if (x % step && (data[i+3] !== data[i-1] || data[i] !== data[i-4])) continue outer;
          }
          stride = step;
          break;
        }
        resolve({ w, h, data, stride: Math.max(stride, Math.ceil(w / 48)) });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

// Sample the item's actual palette for a custom armor model without a humanoid UV layer.
function tint(icon) {
  if (!icon) return [0.7, 0.6, 0.82];
  let total = 0, red = 0, green = 0, blue = 0;
  const pixels = icon.data;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i+3] < 128) continue;
    const r = pixels[i], g = pixels[i+1], b = pixels[i+2];
    const weight = 1 + (Math.max(r,g,b) - Math.min(r,g,b)) / 22;
    red += r * weight;
    green += g * weight;
    blue += b * weight;
    total += weight;
  }
  return [red,green,blue].map((n) => Math.min(1.3, 0.08 + n / (Math.max(1,total) * 158)));
}

function pose(x, y, z, tilt = 0, turn = 0, roll = 0) {
  const c = Math.cos(tilt*RAD), s = Math.sin(tilt*RAD);
  const a = Math.cos(turn*RAD), b = Math.sin(turn*RAD);
  const m = Math.cos(roll*RAD), n = Math.sin(roll*RAD);
  return (u,v,w) => {
    const Y = v*c-w*s, Z = v*s+w*c;
    const X = u*m-Y*n;
    return [x+X*a+Z*b, y+u*n+Y*m, z+Z*a-X*b];
  };
}

function robeName(item) {
  if (!item) return;
  const [ns,key] = item.id.split(':');
  if (ns==='irons_spellbooks') return key.replace(/_(helmet|chestplate|leggings|boots)$/, '');
  if (ns==='ars_nouveau' || ns==='legendary_spellbooks') return key.split('_')[0];
  if (ns==='ars_elemental') {
    const [element,kind,weight] = key.split('_');
    const type = weight==='heavy' || ['helmet','chestplate'].includes(kind) ? 'heavy'
      : ['hood','pants','shoes','tunic'].includes(kind) ? 'light' : 'medium';
    return type+'_'+element;
  }
}

function geometry(skin, atlas, equipment, icons, robes) {
  const faces = [];
  const plain = { ...skin, u:0, v:0 };
  const layer = (item, leggings = false) => {
    if (!item || !atlas) return null;
    const mesh = robes?.sets[robeName(item)];
    if (mesh) {
      const [tile,name] = mesh;
      return { ...robes.atlas, u:tile%6*128, v:Math.floor(tile/6)*128, enchanted:item.enchanted,
        parts:robes.models[name], dye:tint(icons.get(item.image)) };
    }
    const [ns, name] = item.id.split(':');
    let key = name.replace(/_(helmet|chestplate|leggings|boots|goggles)$/, '').replace(/^golden$/, 'gold');
    if (ns === 'legendary_monsters' && key === 'fiery') key = 'legendary_monsters:fiery';
    if (ns === 'wom' && /^(diamond|emerald|netherite)_/.test(key)) key = key.split('_')[0]+'_artefacts';
    if (ns === 'epicfight' && key.startsWith('stray_')) key = 'stray';
    if (ns === 'twilightforest' && key.startsWith('travellers_')) key = 'travellers';
    if (item.kind === 'shield') key = 'shield';
    if (item.kind === 'elytra') key = 'elytra';
    const index = materials.indexOf(key), i = Math.max(0, index);
    const color = index < 0 || (key === 'shield' && ns !== 'minecraft') ? tint(icons.get(item.image)) : null;
    return { ...atlas, u:i%8*64, v:Math.floor(i/8)*64 + (leggings ? 32 : 0), enchanted:item.enchanted, color };
  };
  // Three corners define the entire parallelogram, including its depth and UV gradients.
  function face(mat, p, q, r, u, v, w, h) {
    faces.push({ mat,p,q,r,u:u+mat.u,v:v+mat.v,w,h });
  }
  function box(mat, transform, u, v, width, height, depth, cy, grow = 0, mirror = false, uv = null) {
    if (!mat) return;
    const x = width/2 + grow, y = height/2 + grow, z = depth/2 + grow;
    const point = (a,b,c) => transform((mirror ? -a : a)*x, cy+b*y, c*z);
    const A = point(-1,-1,1), B = point(1,-1,1), C = point(1,1,1), D = point(-1,1,1);
    const E = point(-1,-1,-1), F = point(1,-1,-1), G = point(1,1,-1), H = point(-1,1,-1);
    let index = 0;
    const side = (p,q,r,s,du,dv,w,h) => {
      if (uv) {
        const rect = uv[index++];
        if (rect) face(mat,p,q,r,...rect);
        return;
      }
      if (mirror) face(mat,q,p,s,u+du+w,v+dv,-w,h);
      else face(mat,p,q,r,u+du,v+dv,w,h);
    };
    side(A,B,D,C,depth,depth,width,height);
    side(B,F,C,G,depth+width,depth,depth,height);
    side(F,E,G,H,depth*2+width,depth,width,height);
    side(E,A,H,D,0,depth,depth,height);
    side(E,F,A,B,depth,0,width,depth);
    side(D,C,H,G,depth+width,0,width,depth);
  }

  // robes.json maps a set to [128px atlas tile, model name]. Its compact model
  // stores each cube relative to its animated body part, with baked rotations.
  function armor(mat, bone, joint, ...fallback) {
    if (!mat?.parts) return box(mat,joint,...fallback);
    for (const [center,size,pad,uv,m,mirror,dyed] of mat.parts[bone] ?? []) {
      const [x,y,z] = center;
      const place = (a,b,c) => m.length ? joint(
        x+m[0]*a+m[1]*b+m[2]*c, y+m[3]*a+m[4]*b+m[5]*c, z+m[6]*a+m[7]*b+m[8]*c
      ) : joint(x+a,y+b,z+c);
      const mapped = uv.length===6;
      box(dyed ? {...mat,color:mat.dye} : mat,place,mapped?0:uv[0],mapped?0:uv[1],
        ...size,0,pad,mirror,mapped?uv:null);
    }
  }

  const head = pose(0,4,0,-1,6), body = pose(0,14,0);
  const chest = layer(equipment.chestplate), pants = layer(equipment.leggings,true);
  const boots = layer(equipment.boots);
  const backpack = equipment.chestplate?.id === 'quark:backpack';
  const wings = equipment.chestplate?.kind === 'elytra';
  box(plain,head,0,0,8,8,8,0);
  box(plain,head,32,0,8,8,8,0,0.5);
  armor(layer(equipment.helmet),"Head",head,0,0,8,8,8,0,1);
  box(plain,body,16,16,8,12,4,0);
  box(plain,body,16,32,8,12,4,0,0.25);
  armor(pants,"LeggingTorsoLayer",body,16,16,8,12,4,0,0.5);
  if (backpack) {
    box(chest, pose(0,14,-4.5), 0,0,8,10,4,0);
    for (const x of [-2.5,2.5]) {
      box(chest, pose(x,14,0), 0,0,1,13,5,0,0,false,
        [[30,0,1,13],null,[35,0,1,13],null,[38,0,1,5],[43,0,1,5]]);
    }
  } else if (!wings) armor(chest,"Body",body,16,16,8,12,4,0,1);

  for (const sign of [-1,1]) {
    const left = sign === 1;
    const side = left ? 'Left' : 'Right';
    const item = left ? equipment.offhand : equipment.mainhand;
    const shield = item?.kind === 'shield';
    const arm = pose(sign*5.5,10,0,item ? (shield ? 24 : 21) : sign*3,0,-sign*(item ? 12 : 5));
    const leg = pose(sign*2,20,0,-sign*7,sign*5,-sign*4);
    // Slim (Alex) sleeves use independent 3×12×4 UV islands on each side.
    box(plain,arm,left?32:40,left?48:16,3,12,4,4);
    box(plain,arm,left?48:40,left?48:32,3,12,4,4,0.25);
    if (wings) box(chest,pose(sign*5.2,8,-3,-12,0,-sign*12),22,0,10,20,2,10,0,left);
    else if (!backpack) armor(chest,side+"Arm",arm,40,16,4,12,4,4,1,left);
    box(plain,leg,left?16:0,left?48:16,4,12,4,6);
    box(plain,leg,0,left?48:32,4,12,4,6,0.25);
    armor(pants,side+"Leg",leg,0,16,4,12,4,6,0.5,left);
    armor(boots,side+"Boot",leg,0,16,4,12,4,6,1,left);
    if (!item) continue;
    const [x,y,z] = arm(0,8,0);
    if (shield) {
      const mat = layer(item);
      const turn = sign*48;
      const base = pose(x+sign*1.65,y,z+1.6,-4,turn,0);
      box(mat,(a,b,c)=>base(a*0.78,b*0.78,c),0,0,12,22,1,0);
      box(mat,(a,b,c)=>base(a,b,c-2),26,0,2,6,6,0);
      continue;
    }
    const sprite = icons.get(item.image);
    if (!sprite) continue;
    const bow = item.kind === 'bow';
    // Rotate the blade out from the grip. Extrude the silhouette to keep side views solid.
    const orient = pose(x,y+0.45,z+1.3,-22,-sign*9,-sign*(bow ? 44 : 32));
    const {w,h,data,stride} = sprite;
    const mat = {...sprite,u:0,v:0,enchanted:item.enchanted};
    const length = bow ? 14 : 14.3;
    const pivot = bow ? 0.32 : 0.22;
    const pos = (a,b,c) => orient(sign*(a/w-pivot)*length,(b/h-(bow ? pivot : 1-pivot))*length,c*0.43);
    const quad = (p,q,r,s,u,v,du,dv) => {
      if (left) face(mat,p,q,r,u,v,du,dv);
      else face(mat,q,p,s,u+du,v,-du,dv);
    };
    quad(pos(0,0,1),pos(w,0,1),pos(0,h,1),pos(w,h,1),0,0,w,h);
    quad(pos(w,0,-1),pos(0,0,-1),pos(w,h,-1),pos(0,h,-1),w,0,-w,h);
    const filled = (u,v) => u>=0 && v>=0 && u<w && v<h && data[(v*w+u)*4+3]>100;
    for (let v=0; v<h; v+=stride) for (let u=0; u<w; u+=stride) {
      if (!filled(u,v)) continue;
      const right=u+stride, bottom=v+stride;
      const edge = (a,b,c,d) => quad(pos(a,b,1),pos(a,b,-1),pos(c,d,1),pos(c,d,-1),u+0.5,v+0.5,0,0);
      if (!filled(right,v)) edge(right,v,right,bottom);
      if (!filled(u-stride,v)) edge(u,bottom,u,v);
      if (!filled(u,v-stride)) edge(u,v,right,v);
      if (!filled(u,bottom)) edge(right,bottom,u,bottom);
    }
  }
  // Bound rotations with the silhouette of the item, excluding transparent sprite corners.
  const extent = faces.filter(f => !f.mat.stride || !f.w).flatMap(f => [f.p,f.q,f.r]);
  const radius = extent.reduce((r,[x,,z]) => Math.max(r,Math.hypot(x,z)),0);
  const top = extent.reduce((y,p) => Math.min(y,p[1]),-1);
  return {faces,radius,top};
}

// Orthographic projection makes it possible to invert the two projected edge vectors
// once per face. Interpolating z per pixel resolves overlapping armor, hands and weapons.
function paint(ctx, image, depth, {faces,radius,top}, yaw, pitch) {
  const {width:w, height:h, data:rgba} = image;
  depth.fill(-Infinity);
  rgba.fill(0);
  const c = Math.cos(yaw*RAD), s = Math.sin(yaw*RAD);
  const a = Math.cos(pitch*RAD), b = Math.sin(pitch*RAD);
  const scale = Math.min(w/Math.max(31,2*radius + 1.1), h/(36.5-top));
  const project = ([x,y,z]) => {
    const d = z*c-x*s;
    return [(x*c+z*s)*scale+w/2,((y-16-(top+1)/2)*a+d*b)*scale+h/2,d*a-(y-16)*b];
  };
  for (const f of faces) {
    const [x,y,z] = project(f.p), [qx,qy,qz] = project(f.q), [rx,ry,rz] = project(f.r);
    const dx = qx-x, dy = qy-y, dz = qz-z, ex = rx-x, ey = ry-y, ez = rz-z;
    const det = dx*ey-dy*ex;
    if (det <= 0.00001) continue;
    const x0 = Math.max(0, Math.floor(x+Math.min(dx,0)+Math.min(ex,0)));
    const x1 = Math.min(w, Math.ceil(x+Math.max(dx,0)+Math.max(ex,0)));
    const y0 = Math.max(0, Math.floor(y+Math.min(dy,0)+Math.min(ey,0)));
    const y1 = Math.min(h, Math.ceil(y+Math.max(dy,0)+Math.max(ey,0)));
    const nx = (dy*ez-dz*ey)*scale, ny = (dz*ex-dx*ez)*scale;
    const light = 0.71 + 0.36 * (0.74*det-0.42*ny-0.28*nx)/Math.hypot(nx,ny,det);
    const {w:stride,data,enchanted,color} = f.mat;
    const lr = light*(color?.[0]??1), lg = light*(color?.[1]??1), lb = light*(color?.[2]??1);
    const du = ey/det, dv = -dy/det;
    for (let py=y0; py<y1; py++) {
      let u = (x0+0.5-x)*du-(py+0.5-y)*ex/det;
      let v = (x0+0.5-x)*dv+(py+0.5-y)*dx/det;
      for (let px=x0, idx=py*w+x0; px<x1; px++,idx++,u+=du,v+=dv) {
        if (u<0 || v<0 || u>=1 || v>=1) continue;
        const d = z+u*dz+v*ez;
        if (d<depth[idx]) continue;
        const tx = Math.floor(f.u+u*f.w), ty = Math.floor(f.v+v*f.h);
        const src = (ty*stride+tx)*4;
        if (data[src+3]<100) continue;
        const out=idx*4;
        const shimmer = enchanted ? 1 + (0.5 + 0.5*Math.cos((px+py*0.68)*0.77/scale + yaw*RAD*3))**5*2.7 : 0;
        rgba[out] = data[src]*lr+shimmer*13;
        rgba[out+1] = data[src+1]*lg+shimmer*4;
        rgba[out+2] = data[src+2]*lb+shimmer*27;
        rgba[out+3] = 255;
        depth[idx] = d;
      }
    }
  }
  ctx.putImageData(image,0,0);
}

export function mountPreview(canvas, base) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return { update(){}, rotate(){}, reset(){}, destroy(){} };
  const assets = base.replace(/\/?$/,'/') + 'media/gear/';
  const model = Promise.all([texture(assets+'mikaaah.webp'),texture(assets+'layers.webp')]);
  // Download the mage mesh and atlas only for a matching piece.
  let robeAssets;
  const cache = new Map();
  let view = startAngle, pitch = 7, drag, frame, image, depth, faces;
  let revision = 0, destroyed = false;
  function draw() {
    frame = null;
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if (!faces || !w || !h || destroyed) return;
    const ratio = Math.min(Math.max(1.5, window.devicePixelRatio || 1), 2.5, 720/Math.max(w,h));
    const width = Math.round(w*ratio), height = Math.round(h*ratio);
    if (!image || width!==image.width || height!==image.height) {
      canvas.width = width;
      canvas.height = height;
      image = ctx.createImageData(width,height);
      depth = new Float32Array(width*height);
    }
    paint(ctx,image,depth,faces,view,pitch);
  }
  function invalidate() {
    if (!frame && !destroyed) frame = requestAnimationFrame(draw);
  }
  async function update(equipment = {}) {
    const pending = ++revision;
    const needed = new Set(Object.values(equipment).map(item=>item?.image).filter(Boolean));
    for (const key of cache.keys()) if (!needed.has(key)) cache.delete(key);
    const loads = Array.from(needed, async (url) => {
      if (!cache.has(url)) cache.set(url, texture(url,true));
      return [url,await cache.get(url)];
    });
    const usesRobes = [equipment.helmet,equipment.chestplate,equipment.leggings,equipment.boots].some(robeName);
    if (usesRobes && !robeAssets) {
      robeAssets = Promise.all([fetch(assets+'robes.json').then(r=>r.json()),texture(assets+'robes.webp')])
        .then(([data,atlas])=>atlas ? {...data,atlas} : null).catch(()=>null);
    }
    const robes = usesRobes ? await robeAssets : null;
    const [skin,atlas] = await model;
    const icons = new Map(await Promise.all(loads));
    if (destroyed || pending !== revision || !skin) return;
    faces = geometry(skin,atlas,equipment,icons,robes);
    invalidate();
  }
  function rotate(degrees) {
    view = (view+degrees)%360;
    invalidate();
  }
  function reset() {
    view = startAngle;
    pitch = 7;
    invalidate();
  }
  const listener = new AbortController();
  const options = {signal:listener.signal};
  canvas.style.touchAction='pan-y';
  canvas.style.cursor='grab';
  canvas.addEventListener('pointerdown', e=>{
    if (e.button!==0 || !e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor='grabbing';
    drag={ x:e.clientX,y:e.clientY,id:e.pointerId,view,pitch };
  },options);
  canvas.addEventListener('pointermove', e=>{
    if (drag?.id!==e.pointerId) return;
    view = (drag.view+(e.clientX-drag.x)*260/canvas.clientWidth)%360;
    pitch = Math.max(-28,Math.min(33,drag.pitch+(e.clientY-drag.y)*0.3));
    invalidate();
  },options);
  canvas.addEventListener('lostpointercapture', ()=>{
    drag = null;
    canvas.style.cursor='grab';
  },options);
  canvas.addEventListener('dblclick',reset,options);
  const observer = new ResizeObserver(invalidate);
  observer.observe(canvas);
  update();
  return {
    update, rotate, reset,
    destroy() {
      destroyed = true;
      observer.disconnect();
      listener.abort();
      cancelAnimationFrame(frame);
      cache.clear();
    }
  };
}
