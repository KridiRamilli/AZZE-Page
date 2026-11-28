"""Build, render and export the AZZE laboratory using Blender's Python."""
import argparse
import json
import math
from pathlib import Path
import sys

import bpy
import bmesh
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

TAU = 2 * math.pi
LAYOUTS = {
    'desktop': {
        'size': (1672, 941), 'span': 14.0, 'stretch': 1,
        'position': {
            'main': (.497, .668), 'cnn': (.743, .654), 'jar': (.272, .646),
            'plant': (.882, .620), 'flask': (.162, .726), 'tubes': (.316, .773),
            'books': (.22, .840), 'orb': (.663, .782), 'notebook': (.825, .806),
            'molecule': (.621, .887), 'chip': (.5, .827),
        },
    },
    'mobile': {
        'size': (941, 1672), 'span': 8.75, 'stretch': 1.11,
        'position': {
            'main': (.49, .629), 'cnn': (.844, .623), 'jar': (.164, .601),
            'plant': (.946, .496), 'flask': (.092, .675), 'tubes': (.257, .672),
            'books': (.193, .752), 'orb': (.737, .687), 'notebook': (.891, .74),
            'molecule': (.665, .762), 'chip': (.51, .718),
        },
    },
}

def linear(hex_color):
    rgb = [int(hex_color[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in rgb)

def rgba(color):
    return (*linear(color), 1)

def material(name, color, *, metal=0, rough=.32, coat=.28, emit=None, emit_strength=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = rgba(color)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    for key, value in {
        'Base Color': rgba(color), 'Metallic': metal, 'Roughness': rough,
        'Coat Weight': coat, 'Coat Roughness': rough * .7,
        'Emission Color': rgba(emit or color), 'Emission Strength': emit_strength,
    }.items():
        bsdf.inputs[key].default_value = value
    return mat

def glazing(name, tint, roughness, transmission):
    mat = material(name, tint, rough=roughness, coat=.35)
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = nodes.get('Principled BSDF')
    bsdf.inputs['Transmission Weight'].default_value = transmission
    bsdf.inputs['IOR'].default_value = 1.36
    path, clear, mix = [nodes.new(key) for key in ('ShaderNodeLightPath','ShaderNodeBsdfTransparent','ShaderNodeMixShader')]
    clear.inputs[0].default_value = rgba('efedff')
    links.new(path.outputs['Is Shadow Ray'], mix.inputs[0])
    links.new(bsdf.outputs[0], mix.inputs[1])
    links.new(clear.outputs[0], mix.inputs[2])
    links.new(mix.outputs[0], nodes.get('Material Output').inputs['Surface'])
    return mat

def textured(name, directory, key, display=False):
    mat = material(name, 'f6f0ff', rough=.4, coat=.19)
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    image = nodes.new('ShaderNodeTexImage')
    image.image = bpy.data.images.load(str(directory / (key + '.png')), check_existing=True)
    image.image.pack()
    image.extension = 'CLIP'
    bsdf = nodes.get('Principled BSDF')
    links.new(image.outputs['Color'], bsdf.inputs['Base Color'])
    if display:
        emission = nodes.new('ShaderNodeEmission')
        emission.inputs['Strength'].default_value = .98
        links.new(image.outputs['Color'], emission.inputs[0])
        mix = nodes.new('ShaderNodeMixShader')
        mix.inputs[0].default_value = .19
        links.new(emission.outputs[0], mix.inputs[1])
        links.new(bsdf.outputs[0], mix.inputs[2])
        links.new(mix.outputs[0], nodes.get('Material Output').inputs['Surface'])
        bsdf.inputs['Roughness'].default_value = .25
        bsdf.inputs['Coat Weight'].default_value = .21
    else:
        transparent = nodes.new('ShaderNodeBsdfTransparent')
        mix = nodes.new('ShaderNodeMixShader')
        links.new(image.outputs['Alpha'], mix.inputs[0])
        links.new(transparent.outputs[0], mix.inputs[1])
        links.new(bsdf.outputs[0], mix.inputs[2])
        links.new(mix.outputs[0], nodes.get('Material Output').inputs['Surface'])
    return mat

def palette(directory):
    return {
        'pearl': material('Satin lavender pearl', 'dfd8f4', rough=.28, coat=.47),
        'trim': material('Brushed lilac silver', 'c0b5dc', metal=.72, rough=.31, coat=.22),
        'rim': material('Polished high edge', 'd5cbed', metal=.51, rough=.28, coat=.34),
        'violet': material('Satin violet binding', '9380e2', rough=.37),
        'pages': material('Ivory book block', 'e2daee', rough=.57, coat=.04),
        'frost': glazing('Frosted borosilicate capsule', 'f3ecff', .086, .94),
        'glass': glazing('Laboratory borosilicate', 'ded7ff', .13, .87),
        'liquid': material('Lavender liquid', 'a58eea', rough=.24, coat=.48),
        'ice': material('Cyan liquid', '78cddb', rough=.19, coat=.34),
        'blue': material('Blue liquid', '8b98ee', rough=.22, coat=.34),
        'pink': material('Rose liquid', 'dfa0e6', rough=.23, coat=.34),
        'orb': material('Iridescent lavender pearl', 'c6b7ee', rough=.37, coat=.48),
        'soil': material('Slate lavender pot interior', '6e6665', rough=.82, coat=0),
        'leaf': material('Muted botanical jade', '678d36', rough=.49, coat=.15),
        'leaf_light': material('Pistachio leaf highlights', '86a64c', rough=.48, coat=.15),
        'pin': material('Soft violet processor pins', 'eed4ff', rough=.31, emit='ce9cff', emit_strength=1.3),
        'blue_logo': material('Cyan AZZE icon', '51ccf5', rough=.4, emit='66d3f2', emit_strength=.12),
        'pink_logo': material('Violet AZZE icon', 'bb81f0', rough=.4, emit='be86fb', emit_strength=.12),
        'gradient': textured('Gradient descent display', directory, 'gradient', True),
        'cnn': textured('Convolution diagram display', directory, 'cnn', True),
        **{key: textured(key + ' lettering', directory, key)
           for key in ('deep','optimization','notebook','jar')},
    }

def smooth(obj):
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    return obj

def assign(obj, name, mat, parent=None):
    obj.name = name
    obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj

def root(name, xy, angle=0):
    obj = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = (*xy, 0)
    obj.rotation_euler.z = angle
    return obj

def bevel(obj, radius):
    modifier = obj.modifiers.new('Radiused machined edges', 'BEVEL')
    modifier.width = radius
    modifier.segments = 2 if radius < .012 else 6
    modifier.harden_normals = True
    normal = obj.modifiers.new('Broad face normals', 'WEIGHTED_NORMAL')
    normal.keep_sharp = True
    return smooth(obj)

def box(name, parent, xyz, dims, radius, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=xyz)
    obj = bpy.context.object
    obj.dimensions = dims
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    assign(obj, name, mat, parent)
    return bevel(obj, radius)

def cylinder(name, parent, xyz, radius, height, mat, rounding=.03):
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=radius, depth=height, location=xyz)
    obj = assign(bpy.context.object, name, mat, parent)
    return bevel(obj, rounding) if rounding else smooth(obj)

def sphere(name, parent, xyz, radius, mat, scale=(1,1,1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=radius, location=xyz)
    obj = smooth(assign(bpy.context.object, name, mat, parent))
    obj.scale = scale
    return obj

def stick(name, parent, a, b, radius, mat):
    a, b = Vector(a), Vector(b)
    obj = cylinder(name, parent, (a+b)/2, radius, (b-a).length, mat, radius*.18)
    obj.rotation_euler = (b-a).to_track_quat('Z', 'Y').to_euler()
    return obj

def mesh(name, parent, vertices, faces, mat):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    return assign(obj, name, mat, parent)

def lathe(name, parent, profile, mat, close=False):
    sides = 64
    vertices = [(r*math.cos(TAU*i/sides), r*math.sin(TAU*i/sides), h)
                for r,h in profile for i in range(sides)]
    faces = []
    for row in range(len(profile) if close else len(profile)-1):
        previous, following = row*sides, ((row+1)%len(profile))*sides
        for i in range(sides):
            j=(i+1)%sides
            faces.append((previous+i, previous+j, following+j, following+i))
    obj = mesh(name, parent, vertices, faces, mat)
    bm=bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(obj.data)
    bm.free()
    return smooth(obj)

def rectangle(name, parent, center, width, height, mat, horizontal=False, rounding=0):
    x, y, z = center
    if rounding:
        positions=[]
        for cx,cy,offset in [(width/2-rounding,height/2-rounding,0),
                             (-width/2+rounding,height/2-rounding,90),
                             (-width/2+rounding,-height/2+rounding,180),
                             (width/2-rounding,-height/2+rounding,270)]:
            positions.extend((cx+rounding*math.cos(math.radians(offset+i*90/8)),
                              cy+rounding*math.sin(math.radians(offset+i*90/8))) for i in range(9))
    else:
        positions = [(-width/2,-height/2),(width/2,-height/2),(width/2,height/2),(-width/2,height/2)]
    vertices=[(x+a,y+b,z) if horizontal else (x+a,y,z+b) for a,b in positions]
    obj=mesh(name,parent,vertices,[tuple(range(len(vertices)))],mat)
    layer=obj.data.uv_layers.new()
    for i, (a,b) in enumerate(positions):
        layer.data[i].uv = (a/width+.5,b/height+.5)
    return obj

def pedestal(name, parent, width, depth, z, height, mat):
    rad=depth/2
    extension=width/2-rad
    outline=[(extension+rad*math.cos(math.pi*i/36-math.pi/2),
              .10+rad*math.sin(math.pi*i/36-math.pi/2)) for i in range(37)]
    outline.extend((-extension+rad*math.cos(math.pi*i/36+math.pi/2),
                    .10+rad*math.sin(math.pi*i/36+math.pi/2)) for i in range(37))
    count=len(outline)
    verts=[(x,y,h) for h in (z,z+height) for x,y in outline]
    faces=[tuple(reversed(range(count))),tuple(range(count,2*count))]
    faces.extend((i,(i+1)%count,(i+1)%count+count,i+count) for i in range(count))
    return bevel(mesh(name,parent,verts,faces,mat),min(.035,height*.34))

def monitor(parent, width, height, m, small=False):
    pedestal('Polished monitor pedestal',parent,width*.97,.735,0,.152,m['trim'])
    pedestal('Pearlescent upper surface',parent,width*.970,.732,.137,.042,m['rim'])
    support=.40 if small else .48
    box('Short brushed monitor stem',parent,(0,.13,support*.57),(width*.21,.255,support),.045,m['trim'])
    center=support+height/2
    box('Pearl monitor housing',parent,(0,0,center),(width,.232,height),.116,m['pearl'])
    box('Polished inset bezel',parent,(0,-.097,center),(width*.988,.067,height*.988),.032,m['trim'])
    box('Dark edge of the panel',parent,(0,-.133,center),(width*.969,.034,height*.956),.016,m['violet'])
    w,h=width*.95,height*.929
    rectangle('Translucent blue display',parent,(0,-.154,center),w,h,
              m['cnn' if small else 'gradient'],rounding=.091)
    return [Vector((u*w/2,-.154,center+v*h/2)) for u,v in [(-1,1),(1,1),(1,-1),(-1,-1)]]

def network(parent, m, jar=False):
    if jar:
        nodes=[(0,.02,1.73),(-.49,0,1.45),(.47,.01,1.46),
               (0,-.23,1.26),(-.46,-.05,.99),(.46,0,1.0),
               (0,-.13,.77),(-.16,.16,1.26),(.24,.15,1.25)]
        edges=[(0,1),(0,2),(0,3),(1,3),(1,4),(1,7),(2,3),(2,5),(2,8),(3,4),
               (3,5),(3,6),(4,6),(5,6),(7,8),(7,6),(8,6)]
    else:
        nodes=[(-.59,0,.13),(0,.22,.58),(.56,.04,.15),(.05,-.52,.14)]
        edges=[(0,1),(0,2),(0,3),(1,2),(1,3),(2,3)]
    for i,j in edges:
        stick('Molecular bond',parent,nodes[i],nodes[j],.017,m['rim' if jar else 'trim'])
    for i, location in enumerate(nodes):
        size=.145 if i<7 else .105
        sphere('Molecule node',parent,location,size, m['pearl' if i%3==0 else 'orb'])

def jar(parent,m):
    cylinder('Capsule base',parent,(0,0,.16),.9,.32,m['trim'],.055)
    cylinder('Illuminated interior platform',parent,(0,0,.315),.833,.07,m['pearl'],.03)
    outer=[(.855,.31),(.86,.40),(.86,1.70),(.85,1.82),(.81,1.96),(.74,2.07),(.64,2.14),(.56,2.18)]
    inner=[(r-.039,h) for r,h in reversed(outer)]
    lathe('Double-walled frosted glass',parent,outer+inner,m['frost'],True)
    cylinder('Brushed capsule cap',parent,(0,0,2.175),.627,.14,m['trim'],.052)
    sphere('Domed light catcher',parent,(0,0,2.235),.552,m['rim'],(1,1,.24))
    rectangle('Engraved capsule wordmark',parent,(0,-.901,.17),.78,.31,m['jar'])
    network(parent,m,True)

def flask(parent,m):
    outer=[(.30,.012),(.38,.025),(.43,.073),(.433,.121),(.385,.26),(.27,.55),
           (.138,.91),(.13,1.15),(.145,1.18),(.177,1.2),(.172,1.24)]
    inner=[(r-.023,h+.008) for r,h in reversed(outer)]
    lathe('Continuous glass flask',parent,outer+inner,m['glass'],True)
    lathe('Purple solution',parent,[(0,.035),(.365,.036),(.393,.078),(.4,.12),
          (.349,.26),(.277,.47),(.273,.5),(0,.49)],m['liquid'],True)
    cylinder('Glass lip highlight',parent,(0,0,1.212),.177,.067,m['pearl'],.024)

def tubes(parent,m):
    box('Rack foot',parent,(0,0,.04),(1.29,.45,.08),.027,m['trim'])
    box('Rack lip',parent,(0,0,.505),(1.29,.45,.075),.021,m['rim'])
    for x in (-.60,.60):
        box('Rack side',parent,(x,0,.27),(.085,.45,.50),.019,m['pearl'])
    for i, color in enumerate(('ice','blue','violet','pink')):
        x=(i-1.5)*.286
        tube=root('Tube ' + color,(0,0))
        tube.parent=parent
        tube.location=(x,-.035,.073)
        lathe('Thin glass tube',tube,[(0,0),(.067,.008),(.078,.04),(.078,.58),(.086,.6),
             (.086,.634),(.06,.634),(.06,.083),(.045,.043),(0,.043)],m['glass'],True)
        cylinder('Colored solution',tube,(0,0,.225),.062,.37+(.015 if i%2 else 0),m[color],.024)
        cylinder('Frosted lip',tube,(0,0,.618),.090,.048,m['pearl'],.019)

def notebooks(parent, m, single):
    widths, depth = (2.03,.97) if single else (1.81,1.00)
    for i, color in enumerate(('pearl',) if single else ('violet','pearl')):
        z=.27*i
        box('Page block',parent,(0,0,z+.13),(widths*.974,depth*.94,.207),.031,m['pages'])
        for level in (.034,.223):
            box('Bound book cover',parent,(0,0,z+level),(widths,depth,.068),.038,m[color])
        box('Rounded book spine',parent,(0,-depth/2+.017,z+.132),(widths,.084,.244),.041,m[color])
        if single:
            decal=rectangle('Notebook title',parent,(.12,.03,z+.26),1.35,.60,m['notebook'],True)
            decal.rotation_euler.z=math.radians(4)
        else:
            rectangle('Book spine title',parent,(.048,-depth/2-.027,z+.14),widths*.86,.244,
                      m['optimization' if i==0 else 'deep'])
    if single:
        end=(-.99,-.63,.051)
        tip=(.33,-.70,.053)
        stick('Brushed metal pen',parent,end,tip,.04,m['trim'])
        stick('Polished pen clip',parent,(-.87,-.654,.093),(-.55,-.675,.092),.012,m['rim'])
        stick('Pen nose',parent,tip,(.45,-.706,.052),.019,m['rim'])

def plant(parent,m):
    outer=[(.28,.009),(.32,.022),(.345,.064),(.379,.47),(.374,.49)]
    inner=[(.341,.49),(.335,.47),(.30,.086),(.09,.08),(0,.08)]
    lathe('Turned pearl plant pot',parent,outer+inner,m['pearl'],True)
    cylinder('Inset soil',parent,(0,0,.447),.333,.039,m['soil'],.006)
    stem=[(0,0,.45),(.012,0,.77),(.025,.023,1.02),(.078,.02,1.26),(.13,.028,1.48)]
    for a,b in zip(stem,stem[1:]):
        stick('Green stem',parent,a,b,.014,m['leaf'])
    tips=[(-.46,.035,.96),(.44,.025,1.02),(-.42,.058,1.23),(.49,.071,1.36),(.31,.06,1.69)]
    for i,(a,b) in enumerate(zip(stem[1:]+[stem[-1]],tips)):
        a,b=Vector(a),Vector(b)
        axis=b-a
        cross=axis.cross(Vector((0,-1,0))).normalized()
        vertices=[]
        for row in range(13):
            u=row/12
            center=a+axis*u+Vector((0,-.08*math.sin(math.pi*u),.038*math.sin(math.pi*u)))
            w=.14*math.sin(math.pi*u)**.82
            vertices.extend([center-cross*w,center+Vector((0,-w*.37,0)),center+cross*w])
        faces=[(r*3+i,r*3+i+1,(r+1)*3+i+1,(r+1)*3+i) for r in range(12) for i in range(2)]
        leaf=smooth(mesh('Curved pointed leaf',parent,vertices,faces,m['leaf_light' if i%2==0 else 'leaf']))
        solid=leaf.modifiers.new('Leaf thickness','SOLIDIFY')
        solid.thickness=.008

def orb(parent,m):
    cylinder('Iridescent orb plinth',parent,(0,0,.075),.49,.15,m['trim'],.04)
    radius=.54
    sphere('Pearlescent spherical shell',parent,(0,0,.677),radius,m['orb'])
    dots = [material('Orb ' + color, color, rough=.44, emit=color, emit_strength=.66)
            for color in ['d9a4fa','bb9cef','a3b1fe','78ddfa']]
    vertices=[[] for _ in dots]
    faces=[[] for _ in dots]
    for i in range(60):
        u=i/59
        x=(u-.5)*1.015
        for j in range(13):
            z=.12+.145*math.sin(u*8-1.6)+(j/12-.5)*.245*math.sin(math.pi*u)
            depth=math.sqrt(max(.01,.543*.543-x*x-z*z))
            c=min(3,int(u*4))
            start=len(vertices[c])
            r=.0091
            vertices[c].extend([(x-r,-depth,.677+z),(x,-depth-.003,.677+z+r),
                (x+r,-depth,.677+z),(x,-depth-.003,.677+z-r)])
            faces[c].append((start,start+1,start+2,start+3))
    for i, mat in enumerate(dots):
        mesh('Luminous wave pixels',parent,vertices[i],faces[i],mat)

def chip(parent,m):
    box('Pearl alloy processor plinth',parent,(0,0,.12),(1.99,1.89,.24),.115,m['trim'])
    box('Pastel illuminated band',parent,(0,0,.351),(1.51,1.42,.25),.115,m['violet'])
    box('Closed satin ceramic lid',parent,(0,0,.526),(1.56,1.47,.15),.075,m['pearl'])
    for i in range(-9,10):
        p=i*.066
        for x,y,dx,dy in [(p,-.709,.025,.021),(p,.709,.025,.021),
                          (-.754,p,.021,.025),(.754,p,.021,.025)]:
            box('Lavender light bar',parent,(x,y,.358),(dx,dy,.129),.009,m['pin'])
    outlines=[
        ([(-.28,-.135),(-.08,.15),(.029,.148),(.072,.06),(-.13,-.125),(-.26,-.163)],m['pink_logo']),
        ([(-.08,.15),(.01,.19),(.29,-.111),(.24,-.154),(.16,-.145),(-.014,.071)],m['blue_logo']),
        ([(-.198,-.071),(.036,.017),(.138,-.035),(-.181,-.126)],m['pink_logo']),
    ]
    for points,mat in outlines:
        mesh('AZZE processor emblem',parent,[(x*1.16,y*1.13,.606) for x,y in points],
             [tuple(range(len(points)))],mat)

def camera(scene, name, width, target, position):
    data=bpy.data.cameras.new(name)
    obj=bpy.data.objects.new(name,data)
    scene.collection.objects.link(obj)
    scene.camera=obj
    data.type='ORTHO'
    data.sensor_fit='HORIZONTAL'
    pose(obj,width,target,position)
    return obj

def pose(cam,width,target,position):
    cam.location=position
    cam.rotation_euler=(Vector(target)-Vector(position)).to_track_quat('-Z','Y').to_euler()
    cam.data.ortho_scale=width
    bpy.context.view_layer.update()

def area(scene,name,location,target,power,color,size,height=None):
    data=bpy.data.lights.new(name,'AREA')
    data.energy=power
    data.color=tuple(int(color[i:i+2],16)/255 for i in (0,2,4))
    data.shape='RECTANGLE' if height else 'DISK'
    data.size=size
    if height:
        data.size_y=height
    obj=bpy.data.objects.new(name,data)
    scene.collection.objects.link(obj)
    obj.location=location
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()

def world(scene, mobile):
    data=bpy.data.worlds.new('Periwinkle studio')
    data.use_nodes=True
    scene.world=data
    nodes,links=data.node_tree.nodes,data.node_tree.links
    background=nodes.get('Background')
    background.inputs[0].default_value=rgba('d8dbff')
    background.inputs[1].default_value=.41
    path=nodes.new('ShaderNodeLightPath')
    coordinates=nodes.new('ShaderNodeTexCoord')
    split=nodes.new('ShaderNodeSeparateXYZ')
    links.new(coordinates.outputs['Normal'],split.inputs[0])
    gradient=nodes.new('ShaderNodeMapRange')
    gradient.inputs['From Min'].default_value=-.61
    gradient.inputs['From Max'].default_value=-.17
    links.new(split.outputs['Z'],gradient.inputs['Value'])
    mix_color=nodes.new('ShaderNodeMixRGB')
    mix_color.inputs[1].default_value=rgba('9592e4' if mobile else 'a3aaf0')
    mix_color.inputs[2].default_value=rgba('8eaceb' if mobile else 'aab6f6')
    links.new(gradient.outputs[0],mix_color.inputs[0])
    visible=nodes.new('ShaderNodeBackground')
    visible.inputs[1].default_value=.98
    links.new(mix_color.outputs[0],visible.inputs[0])
    mix=nodes.new('ShaderNodeMixShader')
    links.new(path.outputs['Is Camera Ray'],mix.inputs[0])
    links.new(background.outputs[0],mix.inputs[1])
    links.new(visible.outputs[0],mix.inputs[2])
    links.new(mix.outputs[0],nodes.get('World Output').inputs['Surface'])

def ground_point(cam, aspect, x, y):
    right=cam.rotation_euler.to_matrix() @ Vector((1,0,0))
    up=cam.rotation_euler.to_matrix() @ Vector((0,1,0))
    look=cam.rotation_euler.to_matrix() @ Vector((0,0,-1))
    origin=cam.location + right*((x-.5)*cam.data.ortho_scale) + up*((.5-y)*cam.data.ortho_scale/aspect)
    return origin - look*(origin.z/look.z)

def render_settings(scene, size, samples):
    scene.render.engine='CYCLES'
    scene.cycles.device='CPU'
    scene.cycles.samples=samples
    scene.cycles.use_denoising=True
    scene.cycles.max_bounces=7
    scene.cycles.transmission_bounces=5
    scene.cycles.glossy_bounces=4
    scene.cycles.sample_clamp_indirect=4
    scene.render.resolution_x,scene.render.resolution_y=size
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGB'
    scene.view_settings.view_transform='Standard'
    scene.view_settings.look='None'
    scene.view_settings.exposure=-.14

def build(name,m,args):
    layout=LAYOUTS[name]
    mobile=name=='mobile'
    scene=bpy.data.scenes.new('AZZE ' + name.title())
    bpy.context.window.scene=scene
    render_settings(scene,layout['size'],args.samples)
    start_position=(0,-27.6,11.5) if mobile else (0,-13.8,6.25)
    cam=camera(scene,'Lab camera',layout['span'],(0,0,1),start_position)
    aspect=layout['size'][0]/layout['size'][1]
    world(scene,mobile)
    floor=material('Diffuse lilac desktop ' + name,'a9a5de',rough=.43,coat=.13)
    edge=[(-4,.89),(-.1,.54),(.50,.416),(1.1,.54),(5,.89),(5,2),(-4,2)]
    if mobile:
        edge=[(-4,.68),(-.1,.54),(.50,.489),(1.1,.515),(5,.72),(5,2),(-4,2)]
    mesh('Tabletop',None,[ground_point(cam,aspect,*v) for v in reversed(edge)],
         [tuple(range(len(edge)))],floor)
    # Mix a soft key with two large reflected panels and a subdued lavender fill.
    area(scene,'Large warm-white key',(5,-4.5,8.0),(0,0,0),980,'f6edff',4.6,3.3)
    area(scene,'Cool left softbox',(-6,-1,5.2),(0,0,1),650,'c2d2ff',5.9,3.6)
    area(scene,'Back rim',(1.6,4.5,6.5),(0,0,.4),790,'e0d2ff',5.1,3.7)
    area(scene,'Front reflection strip',(-2,-7,4.8),(0,0,1.5),205,'f8efff',6.5,1.2)

    angles={'main':.104,'cnn':-.159,'chip':-.66,'books':.38,'notebook':-.32,
            'plant':-.06,'molecule':-.2,'tubes':-.09}
    if mobile:
        angles['main']=.063
        angles['cnn']=-.092
    roots={key:root(key.title(),ground_point(cam,aspect,*position).xy,angles.get(key,0))
           for key,position in layout['position'].items()}
    for key,obj in roots.items():
        obj.scale.z=layout['stretch'] if key in ('main','cnn','jar','plant','flask') else 1
    screen_corners={
        'gradient':(roots['main'],monitor(roots['main'],3.94,2.61,m)),
        'cnn':(roots['cnn'],monitor(roots['cnn'],2.48,1.67,m,True)),
    }
    jar(roots['jar'],m)
    flask(roots['flask'],m)
    tubes(roots['tubes'],m)
    notebooks(roots['books'],m,False)
    notebooks(roots['notebook'],m,True)
    network(roots['molecule'],m)
    plant(roots['plant'],m)
    orb(roots['orb'],m)
    chip(roots['chip'],m)

    bpy.context.view_layer.update()
    screens={key:[[round(p.x,6),round(1-p.y,6)] for p in
         [world_to_camera_view(scene,cam,obj.matrix_world@corner) for corner in corners]]
        for key,(obj,corners) in screen_corners.items()}
    chip_pos=roots['chip'].location.copy()
    start=cam.location.copy()
    target=Vector((0,0,1))
    destination=chip_pos+Vector((-.05,-.16,.38))
    end=destination+Vector((.7,-8.6,7.1))
    end_width=3.92 if mobile else 5.64
    poses=[]
    for i in range(args.frames+1):
        t=i/args.frames
        weight=t*t*(3-2*t)
        width=layout['span']+(end_width-layout['span'])*weight
        pos=start.lerp(end,weight)
        aim=target.lerp(destination,weight)
        poses.append((width,aim,pos))
        pose(cam,width,aim,pos)
        cam.keyframe_insert('location',frame=i+1)
        cam.keyframe_insert('rotation_euler',frame=i+1)
        cam.data.keyframe_insert('ortho_scale',frame=i+1)
    scene.frame_end=args.frames+1
    scene.frame_set(1)
    bpy.context.view_layer.update()
    return scene,cam,roots['chip'],poses,screens

def render(scene,path):
    scene.render.filepath=str(path)
    bpy.ops.render.render(write_still=True, scene=scene.name)

def three_coords(v):
    return [round(v.x,6),round(v.z,6),round(-v.y,6)]

def export_chip(chip_root,output):
    bpy.ops.object.select_all(action='DESELECT')
    chip_root.select_set(True)
    for child in chip_root.children_recursive:
        child.select_set(True)
    origin=chip_root.location.copy()
    chip_root.location=(0,0,0)
    bpy.context.view_layer.update()
    try:
        bpy.ops.export_scene.gltf(filepath=str(output/'processor.glb'),use_selection=True,
                                  export_cameras=False,export_lights=False,export_animations=False,
                                  export_apply=True)
    finally:
        chip_root.location=origin
        bpy.context.view_layer.update()

def main(args):
    args.output.mkdir(parents=True,exist_ok=True)
    args.source.parent.mkdir(parents=True,exist_ok=True)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    original=bpy.context.scene
    m=palette(args.textures)
    variants={}
    for name in LAYOUTS:
        variants[name]=build(name,m,args)
        if args.preview and name=='desktop':
            scene=variants[name][0]
            render_settings(scene,(1000,563),12)
            render(scene,args.output/'desktop-draft.png')
            return
    bpy.context.window.scene=variants['desktop'][0]
    bpy.data.scenes.remove(original)
    export_chip(variants['desktop'][2],args.output)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(args.source))
    metadata={}
    for name,(scene,cam,chip_root,poses,screens) in variants.items():
        bpy.context.window.scene=scene
        scene.frame_set(1)
        width,height=LAYOUTS[name]['size']
        render_settings(scene,(width,height),args.samples)
        hero=args.output/(name+'-hero.png')
        if (not args.only or name == args.only) and (not args.reuse_hero or not hero.exists()):
            render(scene,hero)
        end_width,end_target,end_position=poses[-1]
        metadata[name]={
            'width':width,'height':height,'frames':args.frames,'screens':screens,
            'camera':{'width':end_width,'position':three_coords(end_position-chip_root.location),
                      'target':three_coords(end_target-chip_root.location)},
        }
    (args.output/'layout.json').write_text(json.dumps(metadata,indent=2),encoding='utf-8')
    for name,(scene,cam,chip_root,poses,_) in variants.items():
        if args.only and name != args.only:
            continue
        bpy.context.window.scene=scene
        size=(896,504) if name=='desktop' else (432,768)
        samples=min(args.motion_samples,7) if name == 'mobile' else args.motion_samples
        render_settings(scene,size,samples)
        directory=args.output/name
        directory.mkdir(exist_ok=True)
        for i in range(1,args.frames+1):
            scene.frame_set(i+1)
            render(scene,directory/(f'{i:02d}.png'))
        for child in chip_root.children_recursive:
            child.visible_camera = False
        try:
            render(scene,args.output/(name+'-cleared.png'))
        finally:
            for child in chip_root.children_recursive:
                child.visible_camera = True

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--textures',required=True,type=Path)
    parser.add_argument('--output',required=True,type=Path)
    parser.add_argument('--source',required=True,type=Path)
    parser.add_argument('--samples',type=int,default=42)
    parser.add_argument('--motion-samples',type=int,default=14)
    parser.add_argument('--frames',type=int,default=18)
    parser.add_argument('--preview',action='store_true')
    parser.add_argument('--only',choices=LAYOUTS)
    parser.add_argument('--reuse-hero',action='store_true')
    main(parser.parse_args(sys.argv[sys.argv.index('--')+1:]))

