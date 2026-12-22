"""Blender -b --factory-startup -P tools/render_cast.py -- Show/V18 32 33 34 35"""
import sys, bpy as b, numpy as np
from pathlib import Path
from mathutils import Vector

args = sys.argv[sys.argv.index('--')+1:]
src = Path(args[0]).resolve() / 'cast'
out = Path(__file__).resolve().parents[1] / 'docs/assets/park/cast'
out.mkdir(exist_ok=True)
for number in args[1:]:
    k = int(number)
    data = np.load(src / f'{k}.npz')
    v, ids = data['vertices'], data['indices'].ravel()
    b.ops.wm.read_factory_settings(use_empty=True)
    sc = b.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = 8
    sc.cycles.max_bounces = 2
    sc.cycles.use_denoising = True
    sc.render.film_transparent = True
    sc.render.resolution_x, sc.render.resolution_y = 264, 300
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'WEBP'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.render.image_settings.quality = 91
    sc.view_settings.view_transform = 'Standard'
    sc.world = b.data.worlds.new('Fill')
    sc.world.color = (.64, .64, .64)
    m = b.data.meshes.new(str(k))
    m.from_pydata(v[:,:3].tolist(),[],ids.reshape(-1,3).tolist())
    m.update()
    m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),bool))
    m.uv_layers.new().data.foreach_set('uv',v[ids,6:8].ravel())
    obj = b.data.objects.new(str(k),m)
    sc.collection.objects.link(obj)
    mat = b.data.materials.new('Costume')
    mat.use_nodes = True
    tree = mat.node_tree
    tex = tree.nodes.new('ShaderNodeTexImage')
    tex.image = b.data.images.load(str(src / f'{k}.jpg'))
    tree.links.new(tex.outputs[0],tree.nodes.get('Principled BSDF').inputs[0])
    m.materials.append(mat)
    h = float(np.ptp(v[:,2]))
    z = float(v[:,2].min())+h*.5
    b.ops.object.camera_add(location=(0,-4,z),rotation=(np.pi/2,0,0))
    sc.camera = b.context.object
    sc.camera.data.type = 'ORTHO'
    sc.camera.data.ortho_scale = h*1.07
    for loc,power in [((-1,-2,2),48),((1,1,2),35)]:
        b.ops.object.light_add(type='AREA',location=loc)
        light = b.context.object
        light.data.energy = power
        light.data.size = 2
        light.rotation_euler = (Vector((0,0,z))-light.location).to_track_quat('-Z','Y').to_euler()
    sc.render.filepath = str(out / f'{k}.webp')
    b.ops.render.render(write_still=True)
