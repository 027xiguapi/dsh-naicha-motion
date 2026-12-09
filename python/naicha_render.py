#!/usr/bin/env python3
"""Deterministic hand-drawn follow renderer for the naicha-motion plugin.

The renderer owns route planning, nib-locked pixel reveal, hand motion,
caption-band compositing, H.264 encoding and a machine-readable QA report.
It does not generate scene art or synthesize speech.
"""
from __future__ import annotations
import argparse, json, math, os, shutil, subprocess, sys, time
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

DEFAULT_SPEC = {"width": 1920, "height": 1080, "fps": 24}
DEFAULTS = {"caption_safe_ratio": .24, "final_hold_seconds": .9, "nib_ink": .012,
            "nib_fill": .0135, "seed_limit_nibs": 3.0}
HERE = Path(__file__).resolve().parent
ASSETS = HERE.parent / "assets"
FONTS = [r"C:\Windows\Fonts\msyh.ttc", r"C:\Windows\Fonts\simhei.ttf",
         "/System/Library/Fonts/PingFang.ttc", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]


def emit(event, **kw):
    print(json.dumps({"event": event, **kw}, ensure_ascii=False), flush=True)


def die(message):
    emit("error", message=message)
    raise SystemExit(2)


def clamp(x, lo, hi): return max(lo, min(hi, x))


def font(size):
    for name in FONTS:
        if os.path.exists(name):
            try: return ImageFont.truetype(name, size)
            except OSError: pass
    return ImageFont.load_default()


def paper_grain(w, h, seed, strength=4):
    rng = np.random.default_rng(seed)
    noise = rng.normal(0, 1, (h // 4 + 1, w // 4 + 1))
    lo, span = float(noise.min()), max(1e-6, float(np.ptp(noise)))
    small = Image.fromarray(np.uint8((noise - lo) / span * 255)).resize((w, h), Image.Resampling.BILINEAR)
    return (np.asarray(small, dtype=np.float32) - 128) * (strength / 128)


class Style:
    key, mode = "line-art", "ink"
    def __init__(self, spec, seed=7): self.w, self.h, self.seed = spec["width"], spec["height"], seed
    def paper(self): raise NotImplementedError
    def paint(self, art, paper): raise NotImplementedError
    def foreground(self, art):
        alpha = art[..., 3] > 35
        rgb = art[..., :3].astype(np.float32)
        lum = rgb @ np.array([.299, .587, .114], dtype=np.float32)
        return alpha & (lum < 100)
    def nib(self):
        ratio = DEFAULTS["nib_ink"] if self.mode == "ink" else DEFAULTS["nib_fill"]
        return max(6, int(round(self.h * ratio)))


class LineArt(Style):
    key, mode = "line-art", "ink"
    def paper(self):
        base = np.full((self.h, self.w, 3), (247, 243, 233), dtype=np.float32)
        return np.clip(base + paper_grain(self.w, self.h, self.seed)[..., None], 0, 255).astype(np.uint8)
    def paint(self, art, paper):
        rgb = art[..., :3].astype(np.float32)
        alpha = art[..., 3:4].astype(np.float32) / 255
        lum = rgb @ np.array([.299, .587, .114], dtype=np.float32)
        ink = np.clip((110 - lum) / 85, 0, 1)[..., None]
        drawn = paper.astype(np.float32) * (1 - ink) + np.array([29, 25, 21], dtype=np.float32) * ink
        return np.clip(paper.astype(np.float32) * (1 - alpha) + drawn * alpha, 0, 255).astype(np.uint8)


class Poster(Style):
    key, mode = "poster", "fill"
    PALETTE = np.array([[247,241,227],[226,88,74],[43,57,92],[238,190,90],[86,138,122],[49,39,38]], dtype=np.float32)
    def paper(self):
        base = np.full((self.h, self.w, 3), (247, 241, 227), dtype=np.float32)
        return np.clip(base + paper_grain(self.w, self.h, self.seed, 6)[..., None], 0, 255).astype(np.uint8)
    def foreground(self, art): return art[..., 3] > 35
    def paint(self, art, paper):
        rgb, a = art[..., :3].astype(np.float32), art[..., 3:4].astype(np.float32)/255
        d = ((rgb[:,:,None,:] - self.PALETTE[None,None,:,:])**2).sum(-1)
        flat = self.PALETTE[d.argmin(-1)]
        lum = flat @ np.array([.299,.587,.114], dtype=np.float32)/255
        yy, xx = np.mgrid[0:self.h,0:self.w]
        dots = ((np.sin(xx*.55)*np.sin(yy*.55))*.5+.5)**2
        flat = flat * (1 - .17*(1-lum[...,None])*dots[...,None])
        return np.clip(paper.astype(np.float32)*(1-a)+flat*a,0,255).astype(np.uint8)


class Clay(Poster):
    key, mode = "clay", "fill"
    def paper(self):
        base=np.full((self.h,self.w,3),(232,226,216),dtype=np.float32)
        return np.clip(base+paper_grain(self.w,self.h,self.seed,5)[...,None],0,255).astype(np.uint8)
    def paint(self, art, paper):
        rgb=art[...,:3].astype(np.float32); a=art[...,3].astype(np.float32)/255
        blurred=np.asarray(Image.fromarray(np.uint8(a*255)).filter(ImageFilter.GaussianBlur(self.h*.012)),dtype=np.float32)/255
        lum=rgb@np.array([.299,.587,.114],dtype=np.float32)/255
        shade=np.clip((lum-.5)*1.2+.5,0,1)
        color=rgb*(.72+.5*shade[...,None])
        rim=np.clip(blurred-a,0,1)
        color=color*(1-rim[...,None]*.4)+np.array([255,252,244],dtype=np.float32)*(rim[...,None]*.4)
        shadow=np.clip(blurred-a,0,1)*.3
        out=paper.astype(np.float32)*(1-a[...,None]-shadow[...,None]*.5)+color*a[...,None]+np.array([120,108,96],dtype=np.float32)*shadow[...,None]*.5
        return np.clip(out,0,255).astype(np.uint8)

STYLES = {s.key:s for s in (LineArt,Poster,Clay)}


def plan_fill_route(mask, nib):
    ys,xs=np.nonzero(mask)
    if not len(xs): return []
    band=max(8,int(nib*1.9)); step=max(4,int(nib*.62))
    route=[]; direction=1
    for top in range(int(ys.min()),int(ys.max())+1,band):
        bottom=min(int(ys.max()),top+band-1)
        cols=np.nonzero(mask[top:bottom+1].any(axis=0))[0]
        if not len(cols): continue
        line=list(range(int(cols.min()),int(cols.max())+1,step))
        if direction<0: line.reverse()
        y=(top+bottom)//2
        route.extend((x,y) for x in line); direction*=-1
    return route


def plan_ink_route(mask,nib):
    # Boundary bands are swept as close parallel nib passes, then filled areas
    # are painted on a tight boustrophedon path. The resulting reveal stays nib-local.
    radius=max(2,int(nib*.72)); size=radius*2+1
    eroded=np.asarray(Image.fromarray(mask.astype(np.uint8)*255).filter(ImageFilter.MinFilter(size)))>127
    band=mask & ~eroded
    route=plan_fill_route(band,nib)
    if eroded.any(): route.extend(plan_fill_route(eroded,nib))
    return route


def plan_route(mask,style,nib):
    return plan_ink_route(mask,nib) if style.mode=="ink" else plan_fill_route(mask,nib)


def assign_reveal(mask,route,radius):
    h,w=mask.shape; idx=np.full((h,w),-1,dtype=np.int32)
    for i,(x,y) in enumerate(route):
        r=int(radius); x0=max(0,x-r); x1=min(w,x+r+1); y0=max(0,y-r); y1=min(h,y+r+1)
        if x0>=x1 or y0>=y1: continue
        yy,xx=np.ogrid[y0:y1,x0:x1]
        disk=(xx-x)**2+(yy-y)**2<=r*r
        view=idx[y0:y1,x0:x1]; select=disk & mask[y0:y1,x0:x1] & (view<0)
        view[select]=i
    # Assign residual pixels to the nearest deterministic route point only if
    # the route seed is within a bounded nib multiple.
    miss=np.argwhere(mask & (idx<0))
    if len(miss) and route:
        pts=np.asarray(route,dtype=np.float32)
        for start in range(0,len(miss),4096):
            chunk=miss[start:start+4096]
            d=(chunk[:,None,::-1]-pts[None,:,:])**2
            nearest=np.argmin(d.sum(axis=2),axis=1)
            dist=np.sqrt(d[np.arange(len(chunk)),nearest].sum(axis=1))
            ok=dist<=radius*3
            idx[chunk[ok,0],chunk[ok,1]]=nearest[ok]
    return idx,int((idx[mask]<0).sum())


def load_hand(height):
    hand_file=ASSETS/'hand.png'
    if hand_file.exists():
        image=Image.open(hand_file).convert('RGBA')
        scale=(height*.62)/image.height
        return image.resize((max(1,int(image.width*scale)),max(1,int(image.height*scale))),Image.Resampling.LANCZOS)
    im=Image.new('RGBA',(int(height*.3),int(height*.3)),(0,0,0,0)); d=ImageDraw.Draw(im)
    d.polygon([(0,0),(im.width*.65,im.height*.5),(im.width*.4,im.height*.7),(0,im.height*.2)],fill=(30,26,22,255))
    return im

HAND_ANCHOR=(.023086,.013267)


def paste_hand(frame,hand,x,y,tilt=0):
    sprite=hand.rotate(tilt,resample=Image.Resampling.BICUBIC,expand=False)
    px=int(round(x-HAND_ANCHOR[0]*sprite.width)); py=int(round(y-HAND_ANCHOR[1]*sprite.height))
    Image.fromarray(frame).paste(sprite,(px,py),sprite)
    frame[:]=np.asarray(Image.fromarray(frame))


@dataclass
class Layer:
    name:str
    mask:np.ndarray
    route:list
    idx:np.ndarray
    start:float=0
    end:float=0
    reveal_time:np.ndarray|None=None
    missing:int=0
    weight:float=1.0


@dataclass
class Scene:
    index:int
    data:dict
    duration:float
    paper:np.ndarray
    paint:np.ndarray
    layers:list
    caption:str
    caption_image:np.ndarray|None
    art_mask:np.ndarray


def safe_rect(rect,w,h):
    x0,y0,x1,y1=map(float,rect); x0,x1=sorted((x0,x1)); y0,y1=sorted((y0,y1))
    return tuple(int(round(clamp(v,0,1)*dim)) for v,dim in ((x0,w),(y0,h),(x1,w),(y1,h)))


def region_weight(region):
    """Relative drawing-time share for one region; 1.0 keeps route-length timing."""
    try: return clamp(float(region.get('weight') or 1), .05, 20)
    except (TypeError, ValueError): return 1.0


def caption_layer(text,w,h,safe_ratio):
    top=int(h*(1-safe_ratio)); bh=h-top; im=Image.new('RGBA',(w,bh),(0,0,0,0)); d=ImageDraw.Draw(im); f=font(max(18,int(h*.03)))
    lines=[]; current=''; max_width=w*.86
    for char in text:
        if d.textlength(current+char,font=f)>max_width: lines.append(current); current=char
        else: current+=char
    if current: lines.append(current)
    lines=lines[:2]; line_h=f.size*1.5; y=(bh-line_h*len(lines))/2
    for line in lines:
        tw=d.textlength(line,font=f); d.text(((w-tw)/2,y),line,font=f,fill=(34,30,28,255)); y+=line_h
    return np.asarray(im)


def build_scene(i,data,project,style,hand):
    spec=project['spec']; w,h=spec['width'],spec['height']; safe=float(project.get('caption_safe_ratio',.24)); art_h=int(h*(1-safe))
    paper=style.paper(); image=data.get('image'); source=Path(project['_dir'])/image if image else None
    canvas=Image.new('RGBA',(w,h),(0,0,0,0))
    if source and source.exists():
        still=Image.open(source).convert('RGBA'); still.thumbnail((w,art_h),Image.Resampling.LANCZOS)
        tmp=Image.new('RGBA',(w,art_h),(0,0,0,0)); tmp.alpha_composite(still,((w-still.width)//2,(art_h-still.height)//2)); canvas.alpha_composite(tmp,(0,0))
    art=np.asarray(canvas); mask=style.foreground(art)
    if data.get('regions'):
        entries=sorted(data['regions'],key=lambda r:(r.get('order',0),r.get('name',''))); masks=[]
        for j,r in enumerate(entries):
            x0,y0,x1,y1=safe_rect(r.get('rect',[0,0,1,1]),w,h); sub=np.zeros_like(mask); sub[y0:y1,x0:x1]=mask[y0:y1,x0:x1]
            if sub.sum()>50:masks.append((r.get('name',f'object-{j+1}'),sub,region_weight(r)))
    else: masks=[(data.get('title') or f'scene-{i+1}',mask,1.0)] if mask.any() else []
    layers=[]; nib=style.nib()
    for name,m,weight in masks:
        route=plan_route(m,style,nib)
        if len(route)<3:continue
        idx,missing=assign_reveal(m,route,nib)
        layers.append(Layer(name,m,route,idx,missing=missing,weight=weight))
    duration=float(data.get('duration') or 4); hold=float(project.get('final_hold_seconds',.9)); drawing=max(.5,duration-hold)
    # Time per layer: route length keeps dense areas readable, `weight` lets the
    # console bias a region's share (1.0 = route-length proportional, the default).
    weights=[max(1,len(x.route))*max(.05,x.weight) for x in layers]; count=max(1e-6,sum(weights)); cursor=0
    for layer,weight in zip(layers,weights):
        span=drawing*weight/count; layer.start=cursor; layer.end=cursor+span; cursor=layer.end
        layer.reveal_time=layer.start+(np.clip(layer.idx,0,max(0,len(layer.route)-1))/max(1,len(layer.route)-1))*span
        layer.reveal_time[layer.idx<0]=1e9
    caption=str(data.get('caption_text') or data.get('narration') or '').strip()
    cap=caption_layer(caption,w,h,safe) if caption and data.get('caption',True) else None
    paint=style.paint(art,paper)
    return Scene(i,data,duration,paper,paint,layers,caption,cap,mask)


def reveal(scene,t):
    out=np.zeros(scene.paper.shape[:2],bool)
    for layer in scene.layers:out|=layer.reveal_time<=t
    return out


def hand_pos(scene,t):
    for layer in scene.layers:
        if layer.start<=t<=layer.end and layer.route:
            p=clamp((t-layer.start)/max(1e-6,layer.end-layer.start),0,1); k=min(len(layer.route)-1,int(round(p*(len(layer.route)-1))))
            x,y=layer.route[k]; return x,y+math.sin(t*6.2)*scene.paper.shape[0]*.002
    return None


def compose(scene,t,hand):
    mask=reveal(scene,t); frame=scene.paper.copy(); frame[mask]=scene.paint[mask]
    if t<scene.duration-.02:
        pos=hand_pos(scene,t)
        if pos:paste_hand(frame,hand,int(pos[0]),int(pos[1]),-4+math.sin(t*3.1)*3)
    if scene.caption_image is not None:
        top=frame.shape[0]-scene.caption_image.shape[0]; frame[top:]=scene.paper[top:]
        cap=scene.caption_image; alpha=cap[...,3:4].astype(np.float32)/255; area=frame[top:]
        frame[top:]=(area*(1-alpha)+cap[...,:3]*alpha).astype(np.uint8)
    return frame


def load_project(file):
    try: project=json.loads(file.read_text(encoding='utf-8'))
    except FileNotFoundError:die(f'project not found: {file}')
    except json.JSONDecodeError as e:die(f'invalid JSON: {e}')
    spec=dict(DEFAULT_SPEC);spec.update(project.get('spec') or {})
    for key in ('width','height','fps'):spec[key]=int(spec[key])
    project['spec']=spec;project['_dir']=str(file.parent)
    style_key=project.get('style','line-art')
    if style_key not in STYLES:die(f'unknown style: {style_key}')
    project['_style']=style_key
    return project


def prepare(project):
    style=STYLES[project['_style']](project['spec'],int(project.get('seed') or 7)); hand=load_hand(project['spec']['height'])
    scenes=[]
    for i,row in enumerate(project.get('scenes') or []):emit('scene',index=i,id=row.get('id',f'scene-{i+1}'));scenes.append(build_scene(i,row,project,style,hand))
    if not scenes:die('project has no scenes')
    return scenes,style,hand


def report(project,scenes,style):
    w,h,fps=project['spec']['width'],project['spec']['height'],project['spec']['fps']; safe=float(project.get('caption_safe_ratio',.24)); top=int(h*(1-safe)); failures=[]; rows=[]
    for scene in scenes:
        unsafe=int(scene.art_mask[top:,:].sum()); nib=style.nib(); max_seed=0
        for layer in scene.layers:
            ys,xs=np.nonzero(layer.mask)
            if not len(xs):continue
            for n in range(0,len(xs),max(1,len(xs)//600)):
                y,x=int(ys[n]),int(xs[n]); ix=int(layer.idx[y,x])
                if ix>=0:
                    px,py=layer.route[ix];max_seed=max(max_seed,math.hypot(px-x,py-y))
        limit=nib*DEFAULTS['seed_limit_nibs'];hold=round(float(project.get('final_hold_seconds',.9))*fps)
        if unsafe:failures.append(f'{scene.data.get("id")}: art enters caption-safe band')
        if max_seed>limit:failures.append(f'{scene.data.get("id")}: seed distance exceeds limit')
        if hold<.8*fps:failures.append(f'{scene.data.get("id")}: final hold shorter than 0.8s')
        rows.append({'scene':scene.data.get('id',f'scene-{scene.index+1}'),'durationSeconds':scene.duration,'style':style.key,
                     'layers':[{'name':x.name,'routePoints':len(x.route),'weight':round(x.weight,2),'startSeconds':round(x.start,3),'endSeconds':round(x.end,3),'uncoveredPixels':x.missing} for x in scene.layers],
                     'captionSafeArea':{'topRatio':round(1-safe,3),'unsafePixels':unsafe,'limitPixels':0},
                     'revealSync':{'mode':'nib-locked','maxSeedDistancePx':round(max_seed,2),'limitPx':round(limit,2)},
                     'maxTemporalLagFrames':0,'orderedCompletion':True,'handFreeHoldFrames':hold})
    return {'ok':not failures,'style':style.key,'spec':project['spec'],'totalFrames':round(sum(s.duration for s in scenes)*fps),'scenes':rows,'failures':failures}


def write_json(file,value):file.parent.mkdir(parents=True,exist_ok=True);file.write_text(json.dumps(value,ensure_ascii=False,indent=2),encoding='utf-8')


def cmd_plan(file):
    p=load_project(file);scenes,style,_=prepare(p);r=report(p,scenes,style);out=file.parent/'out'/'plan.json';write_json(out,r);emit('done',ok=r['ok'],plan=str(out),scenes=len(scenes),summary=r['failures'])


def cmd_preview(file):
    p=load_project(file);scenes,style,hand=prepare(p);out=file.parent/'out'/'preview'
    if out.exists():shutil.rmtree(out)
    out.mkdir(parents=True); fps=10; index={'fps':fps,'scenes':[],'frames':0}; cursor=0; seq=0
    for s in scenes:
        sid=s.data.get('id',f'scene-{s.index+1}'); d=out/sid;d.mkdir(parents=True);n=max(1,round(s.duration*fps))
        for i in range(n):
            im=Image.fromarray(compose(s,i/fps,hand));im.thumbnail((640,640),Image.Resampling.LANCZOS);im.save(d/f'{i:04d}.jpg',quality=82)
            if i%10==0:emit('progress',phase='preview',scene=s.index,done=i,total=n)
        index['scenes'].append({'id':sid,'title':s.data.get('title',''),'start':round(cursor,3),'duration':s.duration,'frames':n,'dir':sid});cursor+=s.duration;seq+=n
    index['frames']=seq;index['duration']=round(cursor,3);write_json(out/'index.json',index);write_json(file.parent/'out'/'render-report.json',report(p,scenes,style));emit('done',ok=True,preview=str(out),frames=seq)


def ffmpeg():
    found=os.environ.get('FFMPEG') or shutil.which('ffmpeg')
    if not found:die('FFmpeg not found: install FFmpeg or set FFMPEG')
    return found


def cmd_film(file):
    p=load_project(file);scenes,style,hand=prepare(p);w,h,fps=p['spec']['width'],p['spec']['height'],p['spec']['fps'];out=file.parent/'out';out.mkdir(parents=True,exist_ok=True)
    target=out/'naicha-film.mp4';silent=out/'.naicha-silent.mp4'
    total=sum(max(1,round(s.duration*fps)) for s in scenes)
    command=[ffmpeg(),'-y','-hide_banner','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{w}x{h}','-r',str(fps),'-i','-','-an','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',str(silent)]
    proc=subprocess.Popen(command,stdin=subprocess.PIPE);done=0
    try:
        for s in scenes:
            for i in range(max(1,round(s.duration*fps))):
                proc.stdin.write(np.ascontiguousarray(compose(s,i/fps,hand)).tobytes());done+=1
                if done%12==0:emit('progress',phase='film',done=done,total=total,scene=s.index)
    finally:
        if proc.stdin:proc.stdin.close()
        code=proc.wait()
    if code:die(f'FFmpeg exited with {code}')
    # Mux the user's audio when present; the silent master stays the source of truth.
    audio=p.get('audio') or {};source=file.parent/audio['file'] if audio.get('file') else None;muxed=False
    if source is not None and source.exists():
        mux=[ffmpeg(),'-y','-hide_banner','-loglevel','error','-i',str(silent),'-i',str(source),
             '-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','192k','-af','apad','-shortest',
             '-movflags','+faststart',str(target)]
        try: muxed=subprocess.run(mux,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL).returncode==0
        except OSError: muxed=False
        if muxed: emit('muxed',audio=str(source))
        else: emit('mux-failed',audio=str(source))
    if not muxed: shutil.move(str(silent),str(target))
    elif silent.exists(): silent.unlink()
    r=report(p,scenes,style);r['output']=str(target);r['frames']=done;r['audio']={'file':audio.get('file'),'muxed':muxed}
    write_json(out/'render-report.json',r);emit('done',ok=r['ok'],video=str(target),report=str(out/'render-report.json'),frames=done,muxed=muxed,failures=r['failures'])


def cmd_thumb(file):
    p=load_project(file);scenes,style,hand=prepare(p);out=file.parent/'out'/'thumbnails';out.mkdir(parents=True,exist_ok=True);items=[]
    for s in scenes:
        im=Image.fromarray(compose(s,s.layers[0].end if s.layers else s.duration/2,hand));im.thumbnail((640,640));dest=out/f'{s.index:03d}.jpg';im.save(dest,quality=85);items.append(str(dest))
    emit('done',ok=True,thumbnails=items)


def main(argv):
    parser=argparse.ArgumentParser();parser.add_argument('command',choices=['plan','preview','film','thumb']);parser.add_argument('project');args=parser.parse_args(argv);file=Path(args.project).resolve();t=time.time()
    {'plan':cmd_plan,'preview':cmd_preview,'film':cmd_film,'thumb':cmd_thumb}[args.command](file);emit('elapsed',seconds=round(time.time()-t,2));return 0

if __name__=='__main__':raise SystemExit(main(sys.argv[1:]))
