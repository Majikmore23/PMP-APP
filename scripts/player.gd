extends CharacterBody3D
## The Hunter combat prototype - player character.
##
## Handles third-person movement, mouse look, and a single light attack: a
## box (Area3D) in front of the character is checked for overlapping bodies
## at a fixed moment after the attack starts, and damage is applied to
## anything found that can take it.
##
## Deliberately not here yet (see SETUP.md for where these would hook in):
## combos, dodge, block, multiple weapons.

# -- Movement --
@export var move_speed: float = 6.0
@export var jump_velocity: float = 4.5
@export var mouse_sensitivity: float = 0.003

var gravity: float = ProjectSettings.get_setting("physics/3d/default_gravity")

@onready var spring_arm: SpringArm3D = $SpringArm3D
@onready var attack_hitbox: Area3D = $AttackHitbox
@onready var attack_trigger_timer: Timer = $AttackTriggerTimer
@onready var attack_recovery_timer: Timer = $AttackRecoveryTimer

# -- Health --
@export var max_health: float = 100.0
var current_health: float = max_health
var is_dead: bool = false

# -- Light attack --
@export var light_attack_damage: float = 10.0

## Delay (seconds) between throwing the attack and the hit check firing.
## This is the "attack animation trigger point" the prototype needs. It's
## driven by a Timer for now so the combat loop is testable with zero
## animation assets. Once you have a real attack animation, add an
## AnimationPlayer with a Call Method Track calling execute_attack_hit() at
## the frame the hit should land, and this timer becomes redundant for that
## swing (calling execute_attack_hit() twice is harmless - it's just an
## overlap check).
@export var attack_trigger_delay: float = 0.3

## How long the whole attack locks out a follow-up attack. A combo system
## would replace this with a combo-window check instead of a flat lockout.
@export var attack_recovery_time: float = 0.6

var is_attacking: bool = false
var _hit_this_swing: Array = []


func _ready() -> void:
	current_health = max_health
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

	attack_trigger_timer.one_shot = true
	attack_trigger_timer.wait_time = attack_trigger_delay
	attack_trigger_timer.timeout.connect(execute_attack_hit)

	attack_recovery_timer.one_shot = true
	attack_recovery_timer.wait_time = attack_recovery_time
	attack_recovery_timer.timeout.connect(_finish_attack)


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		rotate_y(-event.relative.x * mouse_sensitivity)
		spring_arm.rotate_x(-event.relative.y * mouse_sensitivity)
		spring_arm.rotation.x = clamp(spring_arm.rotation.x, deg_to_rad(-80), deg_to_rad(30))

	if event.is_action_pressed("light_attack"):
		start_light_attack()

	if event.is_action_pressed("ui_cancel"):
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE


func _physics_process(delta: float) -> void:
	if is_dead:
		return

	if not is_on_floor():
		velocity.y -= gravity * delta

	if Input.is_action_just_pressed("jump") and is_on_floor():
		velocity.y = jump_velocity

	var input_dir := Input.get_vector("move_left", "move_right", "move_forward", "move_back")
	var direction := (transform.basis * Vector3(input_dir.x, 0, input_dir.y)).normalized()

	if direction:
		velocity.x = direction.x * move_speed
		velocity.z = direction.z * move_speed
	else:
		velocity.x = move_toward(velocity.x, 0, move_speed)
		velocity.z = move_toward(velocity.z, 0, move_speed)

	move_and_slide()


func start_light_attack() -> void:
	# No combos in this prototype: a swing already in progress just eats the input.
	if is_attacking or is_dead:
		return

	is_attacking = true
	_hit_this_swing.clear()
	attack_trigger_timer.start()
	attack_recovery_timer.start()


## The actual hit check. Called by the fallback timer now; call it from an
## AnimationPlayer method track later for precise animation-driven timing.
func execute_attack_hit() -> void:
	for body in attack_hitbox.get_overlapping_bodies():
		if body == self or body in _hit_this_swing:
			continue
		if body.has_method("take_damage"):
			_hit_this_swing.append(body)
			body.take_damage(light_attack_damage, self)


func _finish_attack() -> void:
	is_attacking = false


func take_damage(amount: float, _instigator: Node) -> void:
	if is_dead:
		return

	current_health = clamp(current_health - amount, 0.0, max_health)
	print("Hunter took %s damage (%s/%s HP)" % [amount, current_health, max_health])

	if current_health <= 0.0:
		is_dead = true
		print("Hunter died.")
