# Real room above and below the 1920 film, for phones held upright: same scenes, same camera, only what the film does not have (columns 320-1560, 800 rows more each way, 40 of overlap).
import bpy,time,os
D='/home/claude/word/strips_tall/'; HH=2680
def scene(v):                                     # frames 1-187 match v17, the rest v18
    global s,r
    bpy.ops.wm.open_mainfile(filepath=f'/mnt/user-data/outputs/Morpho_cena_{v}.blend'); s=bpy.context.scene; r=s.render; c=s.camera.data
    c.sensor_fit='HORIZONTAL'; r.resolution_x=1920; r.resolution_y=HH; r.use_border=True; r.use_crop_to_border=True; r.use_persistent_data=True; s.cycles.device='CPU'; s.cycles.samples=16
    r.image_settings.file_format='PNG'; r.image_settings.color_depth='16'; r.image_settings.compression=15
def one(f):
    for t,a,b,q in(('T',1-840/HH,1,75 if f>=188 else 50),('B',0,840/HH,50)):
        p=f'{D}{t}_{f:04d}.png'
        if os.path.exists(p): continue
        z=time.time(); r.resolution_percentage=q; s.frame_set(f); r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=320/1920,1560/1920,a,b; r.filepath=D+'tmp.png'; bpy.ops.render.render(write_still=True); os.replace(D+'tmp.png',p); print('T',t,f,round(time.time()-z,1),flush=True)
scene('v17_livros')
for f in[77,150]+list(range(2,188)): one(f)
scene('v18')
for f in[222]+list(range(188,241)): one(f)
open(D+'done','w').write('ok')
