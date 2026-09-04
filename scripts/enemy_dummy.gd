extends CharacterBody3D
## The Hunter combat prototype - static damage-taking target dummy.
##
## Deliberately passive: no AI, no movement, no retaliation. Hook point for
## later: attach navigation/behavior logic to this same script (or swap it
## for one) to turn this into an actual enemy - take_damage()/health/death
## below doesn't need to change either way.

@export var max_health: float = 50.0
@export var destroy_delay_after_death: float = 3.0

var current_health: float = max_health
var is_dead: bool = false

@onready var collision_shape: CollisionShape3D = $CollisionShape3D
@onready var mesh: MeshInstance3D = $MeshInstance3D


func _ready() -> void:
	current_health = max_health


func take_damage(amount: float, _instigator: Node) -> void:
	if is_dead:
		return

	current_health = clamp(current_health - amount, 0.0, max_health)
	print("Dummy took %s damage (%s/%s HP)" % [amount, current_health, max_health])

	_play_hit_reaction()

	if current_health <= 0.0:
		_die()


## Minimal built-in feedback: flash the mesh red briefly. Replace with a
## real hit animation/VFX/sound once you have them - nothing else here
## depends on how this function looks.
func _play_hit_reaction() -> void:
	if mesh.material_override == null:
		mesh.material_override = StandardMaterial3D.new()

	var flash_material := mesh.material_override as StandardMaterial3D
	var original_color := flash_material.albedo_color
	flash_material.albedo_color = Color.RED

	await get_tree().create_timer(0.15).timeout
	if is_instance_valid(self) and not is_dead:
		flash_material.albedo_color = original_color


func _die() -> void:
	is_dead = true
	print("Dummy died.")

	collision_shape.set_deferred("disabled", true)

	var death_timer := get_tree().create_timer(destroy_delay_after_death)
	death_timer.timeout.connect(queue_free)
