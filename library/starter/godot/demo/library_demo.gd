extends Node3D
## Starter material library demo. Builds a swatch for every res://materials/*/M_*.tres at runtime:
## tiling materials get a sphere + a flat tile, trim sheets get a wall panel showing the whole sheet.
## Run with `-- --capture <dir>` to save one preview PNG per material, then quit.

const MATERIALS_DIR := "res://materials"
const SPACING := 3.2

var _entries: Array = []

func _ready() -> void:
	_build_environment()
	_build_swatches()
	var args := OS.get_cmdline_user_args()
	var i := args.find("--capture")
	if i >= 0 and i + 1 < args.size():
		await _capture(args[i + 1])
		get_tree().quit()

func _build_environment() -> void:
	var env := Environment.new()
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color(0.32, 0.42, 0.6)
	sky_mat.sky_horizon_color = Color(0.7, 0.68, 0.62)
	sky_mat.ground_bottom_color = Color(0.12, 0.11, 0.1)
	sky_mat.ground_horizon_color = Color(0.45, 0.42, 0.38)
	var sky := Sky.new()
	sky.sky_material = sky_mat
	env.sky = sky
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.13, 0.14, 0.17)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	env.ambient_light_energy = 0.8
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-50, -35, 0)
	sun.light_energy = 1.2
	sun.shadow_enabled = true
	add_child(sun)

func _material_paths() -> PackedStringArray:
	var out := PackedStringArray()
	for dir_name in DirAccess.get_directories_at(MATERIALS_DIR):
		for f in DirAccess.get_files_at(MATERIALS_DIR.path_join(dir_name)):
			if f.begins_with("M_") and (f.ends_with(".tres") or f.ends_with(".tres.remap")):
				out.append(MATERIALS_DIR.path_join(dir_name).path_join(f.trim_suffix(".remap")))
	out.sort()
	return out

func _build_swatches() -> void:
	var paths := _material_paths()
	var cols := 5
	for idx in paths.size():
		var mat: Material = load(paths[idx])
		var name := paths[idx].get_base_dir().get_file()
		var root := Node3D.new()
		root.name = name
		root.position = Vector3((idx % cols) * SPACING * 1.6, -(idx / cols) * SPACING, 0)
		add_child(root)
		if name.begins_with("trim_"):
			var wall := MeshInstance3D.new()
			var q := QuadMesh.new()
			q.size = Vector2(2.4, 2.4)
			wall.mesh = q
			wall.material_override = mat
			wall.position = Vector3(1.2, 1.2, 0)
			root.add_child(wall)
		else:
			var sphere := MeshInstance3D.new()
			var s := SphereMesh.new()
			s.radius = 0.9
			s.height = 1.8
			sphere.mesh = s
			sphere.material_override = mat
			sphere.position = Vector3(0, 0.9, 0)
			root.add_child(sphere)
			var tile := MeshInstance3D.new()
			var b := BoxMesh.new()
			b.size = Vector3(1.8, 1.8, 0.1)
			tile.mesh = b
			tile.material_override = mat
			tile.position = Vector3(2.1, 0.9, 0)
			root.add_child(tile)
		var label := Label3D.new()
		label.text = name.replace("_", " ")
		label.pixel_size = 0.004
		label.position = Vector3(1.1, -0.25, 0.3)
		root.add_child(label)
		_entries.append(root)

func _capture(dir: String) -> void:
	DirAccess.make_dir_recursive_absolute(dir)
	var cam := Camera3D.new()
	cam.fov = 40
	add_child(cam)
	cam.make_current()
	for e in _entries:
		for other in _entries:
			other.visible = other == e
		cam.position = e.position + Vector3(1.1, 1.05, 4.2)
		cam.look_at(e.position + Vector3(1.1, 0.95, 0))
		await _frames(8)
		get_viewport().get_texture().get_image().save_png(dir.path_join(e.name + ".png"))
	for other in _entries:
		other.visible = true

func _frames(n: int) -> void:
	for i in n:
		await RenderingServer.frame_post_draw
