# Real room left and right of the 1920 film: same scene, same camera, only the strips that the film does not have.
import bpy,time,os
D='/home/claude/word/strips/'
def scene(v):                                     # the film was made of two renders: frames 1-187 match v17, the rest from v18
    global s,r,c
    bpy.ops.wm.open_mainfile(filepath=f'/mnt/user-data/outputs/Morpho_cena_{v}.blend'); s=bpy.context.scene; r=s.render; c=s.camera.data
    c.sensor_width=36*2720/1920; r.resolution_x=2720; r.resolution_y=1080; r.resolution_percentage=50; r.use_border=True; r.use_crop_to_border=True; r.use_persistent_data=True; s.cycles.device='CPU'; s.cycles.samples=16
    r.image_settings.file_format='PNG'; r.image_settings.color_depth='16'; r.image_settings.compression=15
def one(f):
    for t,a,b in(('L',0,440/2720),('R',2280/2720,1)):
        p=f'{D}{t}_{f:04d}.png'
        if os.path.exists(p): continue
        s.frame_set(f); r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=a,b,0,1; r.filepath=D+'tmp.png'; bpy.ops.render.render(write_still=True); os.replace(D+'tmp.png',p)
scene('v17_livros')
for f in[77,150]+list(range(2,188)): one(f)
scene('v18')
for f in range(188,241): one(f)
open(D+'done','w').write('ok')
