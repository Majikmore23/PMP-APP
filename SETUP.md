# The Hunter — combat prototype setup (Godot 4)

This repo does not contain a full Godot project (no `project.godot`, no
`.tscn` scene files) because those carry a lot of editor-generated,
version-specific formatting that's easy to get subtly wrong by hand and
hard to debug without the editor open. Instead, `scripts/` contains the
two GDScript files for the combat loop; you build the (very small) scene
structure yourself in the editor and attach these.

## 1. Create the project

Open Godot 4.x → **New Project** → name it whatever you like → **Renderer:
Forward+** (or Mobile if your GPU is weak) is fine for this prototype.

Copy `scripts/player.gd` and `scripts/enemy_dummy.gd` from this repo into
your new project's folder (a `scripts/` subfolder works, or the project
root — either is fine, Godot just needs the `.gd` files somewhere inside
the project).

## 2. Set up the Input Map

Project → Project Settings → **Input Map** tab. Add these actions with
these bindings:

| Action name     | Binding            |
|------------------|---------------------|
| `move_forward`   | W                   |
| `move_back`      | S                   |
| `move_left`      | A                   |
| `move_right`     | D                   |
| `jump`           | Space               |
| `light_attack`   | Left Mouse Button   |

(`ui_cancel` already exists by default, bound to Escape — the player
script uses it to release the mouse cursor.)

## 3. Build the Player scene

Create a new scene, root node type **CharacterBody3D**, name it `Player`.
Add these children (exact names matter — the script references them by
node name):

- **CollisionShape3D** — assign a new `CapsuleShape3D` resource (defaults are fine).
- **MeshInstance3D** — assign a new `CapsuleMesh` resource, so you have a
  visible placeholder body.
- **SpringArm3D**, named exactly `SpringArm3D` — set `Spring Length` to
  something like 4, position it at head height (e.g. Y = 1.6).
  - Child of the SpringArm3D: a **Camera3D**.
- **Area3D**, named exactly `AttackHitbox` — positioned about 1–1.5m in
  front of the character (locally, Z = -1.2 or so — Godot's forward is -Z)
  at chest height. Add a child **CollisionShape3D** with a `BoxShape3D`
  resource sized roughly 1×1×1.
- **Timer**, named exactly `AttackTriggerTimer`.
- **Timer**, named exactly `AttackRecoveryTimer`.

Select the `Player` root node, attach `scripts/player.gd` as its script
(Attach Script, or drag the file onto the node in the Inspector's Script
slot). Save the scene as `player.tscn`.

## 4. Build the EnemyDummy scene

Create a new scene, root node type **CharacterBody3D**, name it
`EnemyDummy`. Add:

- **CollisionShape3D**, named exactly `CollisionShape3D` — a `CapsuleShape3D` resource.
- **MeshInstance3D**, named exactly `MeshInstance3D` — a `CapsuleMesh` resource.

Attach `scripts/enemy_dummy.gd` to the root node. Save as `enemy_dummy.tscn`.

Leave both scenes' collision layer/mask on the default (Layer 1) — the
player's `AttackHitbox` Area3D detects any physics body on a matching
layer with no extra setup needed for this prototype.

## 5. Build a test level

Create a new scene, root node type **Node3D**, name it `Main`. Add:

- **DirectionalLight3D**, so you can actually see things.
- **StaticBody3D** (ground) with a **CollisionShape3D** (large flat
  `BoxShape3D`) and a **MeshInstance3D** (a `PlaneMesh` or flat `BoxMesh`),
  scaled up so you have somewhere to stand.
- An instance of `player.tscn` (drag it into the scene tree).
- An instance of `enemy_dummy.tscn`, positioned a couple of meters in
  front of the player's start position.

Save as `main.tscn`, then Project → Project Settings → Application → Run →
**Main Scene**, set it to `main.tscn`.

## 6. Test it

Press F5 (or the Play button). You should be able to:

- Walk with WASD, look around with the mouse, jump with Space.
- Left-click near the dummy to swing. After a short delay
  (`attack_trigger_delay`, default 0.3s) it checks the `AttackHitbox` box
  for overlaps and applies damage.
- See console output (`print`) showing the dummy's HP dropping, the dummy
  flashing red on hit, and it disappearing after ~3 hits (10 damage per
  hit vs. 50 HP by default) and a 3-second delay.

If nothing happens when you attack: check the `AttackHitbox`'s position
and size actually overlap the dummy when you're close to it (turn on
Debug → Visible Collision Shapes from the Play menu to see the boxes), and
confirm both scripts are attached to the correct root nodes.

## 7. (Optional) Wire up a real attack animation later

Once you have a placeholder or real attack animation, add an
**AnimationPlayer** to the Player scene, import/create the animation, and
add a **Call Method Track** on it that calls `execute_attack_hit()` at the
frame the hit should land. Call `play("attack")` (or whatever you name it)
from `start_light_attack()` in `player.gd` in place of/alongside the
timer. Nothing else in the combat code needs to change.

## Where things are deliberately unfinished

This prototype is scoped to one light attack + hit detection + a
health/damage loop, nothing more. Hook-in points for what's explicitly out
of scope:

- **Combos** — `start_light_attack()` currently ignores input while
  `is_attacking` is true; a combo system would replace that early-return
  with a combo-window check and a counter for which attack in the chain to play.
- **Dodge / block** — new input actions + states alongside `is_attacking` on `player.gd`.
- **Multiple weapons** — `light_attack_damage`/hitbox size/animation would
  move from fixed `@export` values into a swappable weapon resource the
  player holds a reference to.
- **Enemy AI** — `enemy_dummy.gd` has no navigation or decision-making.
  Add a `NavigationAgent3D` + behavior logic to make it actually fight
  back; `take_damage()`/health/death doesn't need to change.
- **Open world / level content** — out of scope entirely; this only needs
  a single flat test level.
