"""Shapes, materials, lights and the camera shared by the rooms and the small objects.

One unit is about ten centimetres. Props are placed by the middle of their base, so
`at=(x, y, 0)` stands a thing on the bench. Colours are written as sRGB hex, as in the game.
"""

import itertools
import math
import random

import bpy  # isort: skip (it makes bmesh and mathutils available)

import bmesh
import numpy as np
from mathutils import Euler, Matrix, Vector

# ---------------------------------------------------------------- colour


def linear(colour, gain=1.0):
    """'#rrggbb' as the linear RGBA that Cycles wants."""
    parts = [int(colour[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return (
        *[gain * (c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4) for c in parts],
        1,
    )


# ---------------------------------------------------------------- materials


class Nodes:
    """A thin wrapper that keeps node set-ups to one line each."""

    def __init__(self, name):
        self.material = bpy.data.materials.new(name)
        self.tree = self.material.node_tree
        self.shader = self.tree.nodes['Principled BSDF']
        self.out = self.tree.nodes['Material Output']

    def add(self, kind, inputs=None, **settings):
        node = self.tree.nodes.new('ShaderNode' + kind)
        for key, value in settings.items():
            setattr(node, key, value)
        for key, value in (inputs or {}).items():
            self.set(node.inputs[key], value)
        return node

    def set(self, socket, value):
        if hasattr(value, 'is_output'):
            self.tree.links.new(value, socket)
        else:
            socket.default_value = value

    def surface(self, **inputs):
        for key, value in inputs.items():
            self.set(self.shader.inputs[key.replace('_', ' ')], value)

    def coords(self, stretch=(1, 1, 1), space='Object'):
        """Object coordinates, stretched. A large number packs the grain tightly along that axis."""
        place = self.add('TexCoord')
        return self.add('Mapping', {'Vector': place.outputs[space], 'Scale': stretch}).outputs[0]

    def noise(self, scale, stretch=(1, 1, 1), detail=4, space='Object'):
        vector = self.coords(stretch, space)
        return self.add('TexNoise', {'Vector': vector, 'Scale': scale, 'Detail': detail}).outputs[0]

    def ramp(self, value, stops):
        """A colour picked from (place, colour) stops, in order from 0 to 1."""
        node = self.add('ValToRGB', {'Fac': value})
        scale = node.color_ramp.elements
        ends = scale[0], scale[1]
        for end, (place, colour) in zip(ends, (stops[0], stops[-1]), strict=True):
            end.position, end.color = place, colour
        for place, colour in stops[1:-1]:
            scale.new(place).color = colour
        return node.outputs[0]

    def between(self, amount, low, high):
        """Two colours mixed by a noise value, with the middle of the noise pulled apart."""
        return self.ramp(amount, [(0.32, low), (0.68, high)])

    def bump(self, height, strength, distance=0.05):
        node = self.add('Bump', {'Height': height, 'Strength': strength, 'Distance': distance})
        self.surface(Normal=node.outputs[0])

    def span(self, value, low, high):
        node = self.add('MapRange', {'Value': value, 'To Min': low, 'To Max': high})
        return node.outputs[0]


def paint(colour, rough=0.5, metal=0, coat=0, wear=0, scale=1.5, bump=0, sheen=0):
    """Paint, plastic, paper, plaster or plain metal. `wear` breaks up the colour and the gloss."""
    n = Nodes('paint')
    n.surface(Base_Color=linear(colour), Roughness=rough, Metallic=metal, Coat_Weight=coat)
    if sheen:
        n.surface(Sheen_Weight=sheen, Sheen_Tint=linear(colour))
    if wear:
        cloud = n.noise(scale)
        n.surface(
            Base_Color=n.between(cloud, linear(colour, 1 - wear), linear(colour, 1 + wear * 0.6)),
            Roughness=n.span(cloud, min(1, rough * (1 + wear)), rough * (1 - wear * 0.5)),
        )
    if bump:
        n.bump(n.noise(scale * 6, detail=8), bump)
    return n.material


def brushed(colour, rough=0.28, along=(1, 40, 40), scale=2.0):
    """Metal with a grain. `along` is large across the brush strokes."""
    n = Nodes('brushed')
    grain = n.noise(scale, along)
    n.surface(
        Base_Color=linear(colour), Metallic=1.0, Roughness=n.span(grain, rough * 0.6, rough * 1.5)
    )
    n.bump(grain, 0.06, 0.02)
    return n.material


def wood(dark, light, along=(0.6, 9, 9), rough=0.42, scale=1.0, coat=0.0):
    """Timber: long streaks between two browns. `along` is small in the direction of the grain."""
    n = Nodes('wood')
    grain = n.noise(scale, along, detail=8)
    n.surface(
        Base_Color=n.between(grain, linear(dark), linear(light)),
        Roughness=n.span(grain, rough * 1.25, rough * 0.8),
        Coat_Weight=coat,
        Coat_Roughness=0.2,
    )
    n.bump(grain, 0.12, 0.02)
    return n.material


def glass(colour='#ffffff', rough=0.0, ior=1.45, clear=1.0):
    """Clear or tinted glass. Its shadow lets light through, which saves tracing caustics."""
    n = Nodes('glass')
    n.surface(Base_Color=linear(colour), Roughness=rough, IOR=ior, Transmission_Weight=clear)
    ray = n.add('LightPath')
    shadow = n.add('BsdfTransparent', {'Color': linear(colour, 0.85)})
    mix = n.add('MixShader', {0: ray.outputs['Is Shadow Ray']})
    n.set(mix.inputs[1], n.shader.outputs[0])
    n.set(mix.inputs[2], shadow.outputs[0])
    n.set(n.out.inputs['Surface'], mix.outputs[0])
    return n.material


def glow(colour, power):
    """A lamp, a screen or anything else that gives light."""
    n = Nodes('glow')
    n.surface(
        Base_Color=(0, 0, 0, 1),
        Specular_IOR_Level=0.0,
        Emission_Color=linear(colour),
        Emission_Strength=power,
    )
    return n.material


def glow_fade(stops, power, axis=2):
    """A glow that runs through (place, colour) stops along an axis, such as a dusk sky."""
    n = Nodes('glow fade')
    axes = n.add('SeparateXYZ', {'Vector': n.add('TexCoord').outputs['Generated']})
    colour = n.ramp(axes.outputs[axis], [(place, linear(c)) for place, c in stops])
    n.surface(
        Base_Color=(0, 0, 0, 1),
        Specular_IOR_Level=0.0,
        Emission_Color=colour,
        Emission_Strength=power,
    )
    return n.material


# ---------------------------------------------------------------- shapes


def _finish(obj, material, at, turn, bevel=0.0, steps=3):
    """Common ending: material, place, soft edges and smooth shading."""
    obj.data.materials.append(material)
    obj.location = at
    obj.rotation_euler = Euler([math.radians(a) for a in turn])
    if obj.name not in bpy.context.scene.collection.objects:
        bpy.context.scene.collection.objects.link(obj)
    if obj.type == 'MESH':
        obj.data.polygons.foreach_set('use_smooth', [True] * len(obj.data.polygons))
        obj.data.set_sharp_from_angle(angle=math.radians(38))
    if bevel:
        soft = obj.modifiers.new('soft edge', 'BEVEL')
        soft.width, soft.segments, soft.angle_limit = bevel, steps, math.radians(38)
        soft.harden_normals = True
    return obj


def _mesh(name, verts, faces):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    data.update()
    return bpy.data.objects.new(name, data)


def solid(name, verts, faces, material, at=(0, 0, 0), turn=(0, 0, 0)):
    """Any shape from its own points and faces."""
    return _finish(_mesh(name, verts, faces), material, at, turn)


def box(size, material, at=(0, 0, 0), turn=(0, 0, 0), bevel=0.03):
    w, d, h = (s / 2 for s in size)
    verts = [(x, y, z) for z in (0, 2 * h) for x, y in ((-w, -d), (w, -d), (w, d), (-w, d))]
    faces = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return _finish(
        _mesh('box', verts, faces), material, at, turn, min(bevel, w, d, h) if bevel else 0
    )


def lathe(profile, material, at=(0, 0, 0), turn=(0, 0, 0), bevel=0.0, steps=64):
    """A shape turned round its upright axis from (radius, height) points, bottom to top."""
    mesh = bmesh.new()
    rings = []
    for r, z in profile:
        if r < 1e-6:
            rings.append([mesh.verts.new((0, 0, z))])
        else:
            spin = (2 * math.pi * i / steps for i in range(steps))
            rings.append([mesh.verts.new((r * math.cos(a), r * math.sin(a), z)) for a in spin])
    for low, high in itertools.pairwise(rings):
        for i in range(steps):
            j = (i + 1) % steps
            corners = [
                low[i % len(low)],
                low[j % len(low)],
                high[j % len(high)],
                high[i % len(high)],
            ]
            face = list(dict.fromkeys(corners))
            if len(face) > 2:
                mesh.faces.new(face)
    data = bpy.data.meshes.new('lathe')
    mesh.to_mesh(data)
    mesh.free()
    return _finish(bpy.data.objects.new('lathe', data), material, at, turn, bevel)


def rod(radius, length, material, at=(0, 0, 0), turn=(0, 0, 0), bevel=0.02, steps=48):
    profile = [(0, 0), (radius, 0), (radius, length), (0, length)]
    return lathe(profile, material, at, turn, min(bevel, radius * 0.4), steps)


def pipe(outer, inner, length, material, at=(0, 0, 0), turn=(0, 0, 0), bevel=0.01, steps=64):
    """A hollow tube, such as a rolled plan or a lens barrel."""
    profile = [(inner, 0), (outer, 0), (outer, length), (inner, length), (inner, 0)]
    return lathe(profile, material, at, turn, bevel, steps)


def ball(radius, material, at=(0, 0, 0), squash=1.0, steps=48):
    """A sphere resting on `at`; `squash` flattens it."""
    arc = [math.pi * i / 24 for i in range(25)]
    profile = [(radius * math.sin(a), radius * squash * (1 - math.cos(a))) for a in arc]
    return lathe(profile, material, at, steps=steps)


def ring(radius, thick, material, at=(0, 0, 0), turn=(0, 0, 0)):
    arc = [2 * math.pi * i / 20 for i in range(21)]
    profile = [(radius + thick * math.cos(a), thick * math.sin(a)) for a in arc]
    return lathe(profile, material, at, turn)


def wire(points, radius, material, smooth=True, closed=False, at=(0, 0, 0), turn=(0, 0, 0)):
    """A cable, rail or coil along points in space."""
    data = bpy.data.curves.new('wire', 'CURVE')
    data.dimensions = '3D'
    data.bevel_depth, data.bevel_resolution, data.use_fill_caps = radius, 5, True
    line = data.splines.new('NURBS' if smooth else 'POLY')
    line.points.add(len(points) - 1)
    line.points.foreach_set('co', [c for p in points for c in (*p, 1)])
    line.use_cyclic_u, line.use_endpoint_u, line.order_u = closed, True, 4
    line.use_smooth = True
    return _finish(bpy.data.objects.new('wire', data), material, at, turn)


def coil(radius, height, turns, thick, material, at=(0, 0, 0), turn=(0, 0, 0)):
    steps = int(turns * 16)
    points = [
        (
            radius * math.cos(2 * math.pi * turns * i / steps),
            radius * math.sin(2 * math.pi * turns * i / steps),
            thick + (height - 2 * thick) * i / steps,
        )
        for i in range(steps + 1)
    ]
    return wire(points, thick, material, at=at, turn=turn)


def plate(outline, thick, material, holes=(), at=(0, 0, 0), turn=(0, 0, 0), bevel=0.02):
    """A flat sheet cut to an outline, with holes: a set square, a tag, a gauge face.

    The outline lies in x and z facing the camera; `at` is its own origin.
    """
    data = bpy.data.curves.new('plate', 'CURVE')
    data.dimensions, data.fill_mode = '2D', 'BOTH'
    data.extrude, data.bevel_depth, data.bevel_resolution = thick / 2 - bevel, bevel, 3
    for loop in (outline, *holes):
        line = data.splines.new('POLY')
        line.points.add(len(loop) - 1)
        line.points.foreach_set('co', [c for x, y in loop for c in (x, y, 0, 1)])
        line.use_cyclic_u = True
    obj = bpy.data.objects.new('plate', data)
    _finish(obj, material, at, (0, 0, 0))
    lean = Euler([math.radians(a) for a in turn]).to_matrix()
    obj.rotation_euler = (lean @ Matrix.Rotation(math.radians(90), 3, 'X')).to_euler()
    return obj


def circle(radius, at=(0, 0), steps=48):
    spin = (2 * math.pi * i / steps for i in range(steps))
    return [(at[0] + radius * math.cos(a), at[1] + radius * math.sin(a)) for a in spin]


def rounded(width, height, radius, at=(0, 0), steps=8):
    """A rounded rectangle round `at`."""
    points = []
    for cx, cy, start in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(steps + 1):
            a = math.radians(start + 90 * i / steps)
            points.append(
                (
                    at[0] + cx * (width / 2 - radius) + radius * math.cos(a),
                    at[1] + cy * (height / 2 - radius) + radius * math.sin(a),
                )
            )
    return points


def sheet(corners, material):
    """A single flat face through points in space, such as a wall."""
    return solid('sheet', corners, [tuple(range(len(corners)))], material)


def group(objects, at=(0, 0, 0), turn=(0, 0, 0), scale=1.0):
    """Moves several objects as one."""
    parent = bpy.data.objects.new('group', None)
    bpy.context.scene.collection.objects.link(parent)
    for obj in objects:
        if obj.parent is None:
            obj.parent = parent
    parent.location, parent.scale = at, (scale,) * 3
    parent.rotation_euler = Euler([math.radians(a) for a in turn])
    return parent


class made:
    """Collects everything made inside a `with` block, to group it: `with made() as lamp:`."""

    def __enter__(self):
        self.before = set(bpy.data.objects)
        self.objects = []
        return self

    def __exit__(self, *_):
        self.objects = [o for o in bpy.data.objects if o not in self.before]

    def place(self, at=(0, 0, 0), turn=(0, 0, 0), scale=1.0):
        return group(self.objects, at, turn, scale)


# ---------------------------------------------------------------- lights


def _aim(obj, at, target):
    obj.location = at
    obj.rotation_euler = (Vector(target) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.collection.objects.link(obj)
    return obj


def area(at, target, size, power, colour='#ffffff', spread=180, height=None):
    """A soft box. The camera never sees it. A small `spread` keeps its light in a beam."""
    data = bpy.data.lights.new('area', 'AREA')
    data.energy, data.color, data.size = power, linear(colour)[:3], size
    data.spread = math.radians(spread)
    if height:
        data.shape, data.size_y = 'RECTANGLE', height
    obj = _aim(bpy.data.objects.new('area', data), at, target)
    obj.visible_camera = False
    return obj


def spot(at, target, angle, power, colour='#ffffff', edge=0.6, size=0.2):
    data = bpy.data.lights.new('spot', 'SPOT')
    data.energy, data.color, data.shadow_soft_size = power, linear(colour)[:3], size
    data.spot_size, data.spot_blend = math.radians(angle), edge
    return _aim(bpy.data.objects.new('spot', data), at, target)


# ---------------------------------------------------------------- scene and camera


def new_scene(ambient='#000000', power=0.0, seed=7):
    """An empty scene. `ambient` tints the shadows, so the dark parts keep the room's colour."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(seed)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    cycles = scene.cycles
    cycles.device, cycles.use_denoising = 'CPU', True
    cycles.denoiser, cycles.denoising_prefilter = 'OPENIMAGEDENOISE', 'ACCURATE'
    cycles.caustics_reflective = cycles.caustics_refractive = False
    cycles.sample_clamp_indirect = 6
    cycles.use_adaptive_sampling, cycles.adaptive_threshold = True, 0.025
    cycles.max_bounces, cycles.transparent_max_bounces = 8, 16
    cycles.transmission_bounces = 8
    world = scene.world or bpy.data.worlds.new('world')
    scene.world = world
    sky = world.node_tree.nodes['Background']
    sky.inputs[0].default_value, sky.inputs[1].default_value = linear(ambient), power
    return scene


class Camera:
    """A view camera: it looks level, and its lens is shifted down, so uprights stay upright."""

    def __init__(
        self, width, height, lens=40, at=(0, -11, 2.8), shift=-0.1, focus=7.0, blur=26, blur_at=12.0
    ):
        """`blur` is how wide a small light `blur_at` units away looks, in 1600ths of the width."""
        scene = bpy.context.scene
        data = bpy.data.cameras.new('camera')
        self.lens, self.at, self.shift = lens, Vector(at), shift
        self.wide, self.tall = 36 / lens, 36 / lens * height / width
        data.lens, data.shift_y, data.clip_end = lens, shift, 400
        eye = blur / 1600 * self.wide * blur_at * focus / abs(blur_at - focus)
        data.dof.use_dof, data.dof.focus_distance = True, focus
        data.dof.aperture_fstop = lens / 1000 / eye
        # A slightly tall opening gives the oval points of light of a film lens.
        data.dof.aperture_ratio = 1.25
        obj = bpy.data.objects.new('camera', data)
        obj.location, obj.rotation_euler = at, (math.radians(90), 0, 0)
        scene.collection.objects.link(obj)
        scene.camera = obj
        scene.render.resolution_x, scene.render.resolution_y = width, height

    def blur_off(self):
        bpy.context.scene.camera.data.dof.use_dof = False

    def spot(self, u, v, y):
        """The point in space seen at `u` across and `v` up the picture (0 to 1), at depth `y`."""
        far = y - self.at.y
        return Vector(
            (
                self.at.x + (u - 0.5) * self.wide * far,
                y,
                self.at.z + ((v - 0.5) * self.tall + self.shift * self.wide) * far,
            )
        )

    def x(self, u, y):
        return self.spot(u, 0, y).x

    def z(self, v, y):
        return self.spot(0, v, y).z


def frame_object(pitch=30, fill=0.94):
    """A square camera looking down from in front, set so that all there is fills the picture."""
    scene = bpy.context.scene
    data = bpy.data.cameras.new('camera')
    obj = bpy.data.objects.new('camera', data)
    scene.collection.objects.link(obj)
    scene.camera = obj
    turn = Euler((math.radians(90 - pitch), 0, 0)).to_matrix()
    scene.render.resolution_x = scene.render.resolution_y = 576
    seen = bpy.context.evaluated_depsgraph_get()
    seen.update()
    points = []
    for item in seen.object_instances:
        if item.object.type in ('MESH', 'CURVE', 'FONT'):
            mesh = item.object.to_mesh()
            points += [turn.transposed() @ (item.matrix_world @ v.co) for v in mesh.vertices]
            item.object.to_mesh_clear()
    low = [min(p[i] for p in points) for i in range(3)]
    high = [max(p[i] for p in points) for i in range(3)]
    data.type, data.ortho_scale = 'ORTHO', max(high[0] - low[0], high[1] - low[1]) / fill
    middle = Vector(((low[0] + high[0]) / 2, (low[1] + high[1]) / 2, high[2] + 6))
    obj.location, obj.rotation_euler = turn @ middle, turn.to_euler()


# ---------------------------------------------------------------- pictures


def only_left(part):
    """Skips the right of the picture, which the grading paints over."""
    settings = bpy.context.scene.render
    settings.use_border, settings.use_crop_to_border = True, False
    settings.border_min_x, settings.border_max_x = 0, part
    settings.border_min_y, settings.border_max_y = 0, 1


def render(samples, scale=1.0, transparent=False, path='/tmp/render.exr'):
    """Renders the scene and returns linear RGBA, top row first."""
    scene = bpy.context.scene
    scene.cycles.samples = samples
    scene.render.film_transparent = transparent
    scene.render.resolution_percentage = round(scale * 100)
    settings = scene.render.image_settings
    settings.file_format, settings.color_mode, settings.color_depth = 'OPEN_EXR', 'RGBA', '32'
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    return load(path)


def load(path, colourspace=None):
    image = bpy.data.images.load(path)
    if colourspace:
        image.colorspace_settings.name = colourspace
    width, height = image.size
    pixels = np.empty(width * height * 4, dtype=np.float32)
    image.pixels.foreach_get(pixels)
    bpy.data.images.remove(image)
    return pixels.reshape(height, width, 4)[::-1]


def _picture(pixels, is_float):
    height, width = pixels.shape[:2]
    image = bpy.data.images.new('picture', width, height, alpha=True, float_buffer=is_float)
    image.alpha_mode = 'STRAIGHT'
    image.pixels.foreach_set(pixels[::-1].astype(np.float32).ravel())
    image.update()
    return image


def develop(pixels, exposure=0.0, look='AgX - Medium High Contrast', path='/tmp/develop.png'):
    """Linear light to the 0 to 1 values of a screen, through a film-like curve."""
    scene = bpy.context.scene
    view = scene.view_settings
    view.view_transform, view.look, view.exposure = 'AgX', look, exposure
    settings = scene.render.image_settings
    settings.file_format, settings.color_mode, settings.color_depth = 'PNG', 'RGBA', '16'
    image = _picture(pixels, True)
    image.save_render(path, scene=scene)
    bpy.data.images.remove(image)
    return load(path, 'Non-Color')


def save(pixels, path, kind, quality=90):
    image = _picture(pixels, False)
    image.file_format = kind
    image.save(filepath=path, quality=quality)
    bpy.data.images.remove(image)


def soften(pixels, sigma):
    """A wide Gaussian blur, by way of a small copy when the blur is large."""
    step = max(1, int(sigma / 4))
    height, width = pixels.shape[:2]
    pad = int(sigma * 3 / step) + 2
    small = pixels[: height // step * step, : width // step * step]
    small = small.reshape(height // step, step, width // step, step, -1).mean(axis=(1, 3))
    small = np.pad(small, ((pad, pad), (pad, pad), (0, 0)), mode='edge')
    reach = np.arange(-pad, pad + 1)
    kernel = np.exp(-0.5 * (reach * step / sigma) ** 2)
    kernel /= kernel.sum()
    for axis in (0, 1):
        small = np.apply_along_axis(
            lambda line: np.convolve(line, kernel, mode='same'), axis, small
        )
    rows = np.clip((np.arange(height) + 0.5) / step - 0.5 + pad, 0, small.shape[0] - 1.001)
    cols = np.clip((np.arange(width) + 0.5) / step - 0.5 + pad, 0, small.shape[1] - 1.001)
    r, c = rows.astype(int), cols.astype(int)
    fr, fc = (rows - r)[:, None, None], (cols - c)[None, :, None]
    top = small[r][:, c] * (1 - fc) + small[r][:, c + 1] * fc
    low = small[r + 1][:, c] * (1 - fc) + small[r + 1][:, c + 1] * fc
    return top * (1 - fr) + low * fr


def bloom(pixels, amount=0.12):
    """The veil a real lens lays round bright things. Highlights are held first, so none explode."""
    light = np.minimum(pixels[..., :3], 12)
    width = pixels.shape[1]
    veil = 0.5 * soften(light, width * 0.008) + 0.3 * soften(light, width * 0.03)
    veil += 0.2 * soften(light, width * 0.09)
    out = pixels.copy()
    out[..., :3] = pixels[..., :3] * (1 - amount) + veil * amount
    return out
