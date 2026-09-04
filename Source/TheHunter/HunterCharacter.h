// The Hunter combat prototype - player character.
#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "InputActionValue.h"
#include "HunterCharacter.generated.h"

class USpringArmComponent;
class UCameraComponent;
class UBoxComponent;
class UInputMappingContext;
class UInputAction;
class UAnimMontage;

/**
 * Player-controlled character for The Hunter prototype.
 *
 * Self-contained third-person setup (camera boom + follow camera + Enhanced
 * Input move/look/jump) plus a minimal melee combat loop: one light attack,
 * a box-trace hit check, and a standard TakeDamage health pool.
 *
 * Intentionally NOT here yet (see project SETUP.md for where these hook in):
 * combos, dodge, block, multiple weapons.
 */
UCLASS()
class THEHUNTER_API AHunterCharacter : public ACharacter
{
	GENERATED_BODY()

public:
	AHunterCharacter();

	virtual float TakeDamage(float DamageAmount, struct FDamageEvent const& DamageEvent,
		AController* EventInstigator, AActor* DamageCauser) override;

	/** True while CurrentHealth has reached zero. */
	UFUNCTION(BlueprintPure, Category = "Combat")
	bool IsDead() const { return CurrentHealth <= 0.f; }

	/**
	 * Does the actual hit check for the light attack: a box trace in front of
	 * the character that applies damage to whatever it hits.
	 *
	 * This is the "attack animation trigger point" the prototype asks for.
	 * Right now it's fired by a fallback timer (see AttackTraceDelay) so the
	 * combat loop is testable with zero animation assets. Once you have a
	 * real attack animation, add an AttackAnimNotify (see AttackAnimNotify.h)
	 * at the moment the fist/weapon connects and it will call this instead -
	 * no other code needs to change.
	 */
	UFUNCTION(BlueprintCallable, Category = "Combat")
	void ExecuteAttackTrace();

protected:
	virtual void BeginPlay() override;
	virtual void SetupPlayerInputComponent(class UInputComponent* PlayerInputComponent) override;

	// -- Third person camera (standard template setup) --

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = Camera, meta = (AllowPrivateAccess = "true"))
	TObjectPtr<USpringArmComponent> CameraBoom;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = Camera, meta = (AllowPrivateAccess = "true"))
	TObjectPtr<UCameraComponent> FollowCamera;

	// -- Enhanced Input --
	// Assign these in the Blueprint child of this class. Move/Look/Jump can
	// reuse the Input Actions the Third Person Template already created for
	// you; LightAttackAction is new and needs to be created (see SETUP.md).

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = Input, meta = (AllowPrivateAccess = "true"))
	TObjectPtr<UInputMappingContext> DefaultMappingContext;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = Input, meta = (AllowPrivateAccess = "true"))
	TObjectPtr<UInputAction> MoveAction;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = Input, meta = (AllowPrivateAccess = "true"))
	TObjectPtr<UInputAction> LookAction;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = Input, meta = (AllowPrivateAccess = "true"))
	TObjectPtr<UInputAction> JumpAction;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = Input, meta = (AllowPrivateAccess = "true"))
	TObjectPtr<UInputAction> LightAttackAction;

	void Move(const FInputActionValue& Value);
	void Look(const FInputActionValue& Value);
	void StartLightAttack(const FInputActionValue& Value);

	// -- Health --

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = Combat)
	float MaxHealth = 100.f;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = Combat)
	float CurrentHealth = 100.f;

	/** Called once when CurrentHealth reaches zero. Add ragdoll/respawn logic in a Blueprint override. */
	UFUNCTION(BlueprintImplementableEvent, Category = Combat)
	void OnDeath();

	// -- Light attack --

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = Combat)
	float LightAttackDamage = 10.f;

	/** How far in front of the character the attack trace reaches. */
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = Combat)
	float AttackRange = 150.f;

	/** Radius of the box trace used for the hit check. */
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = Combat)
	float AttackRadius = 50.f;

	/**
	 * Fallback delay (seconds) between throwing the attack and the hit trace
	 * firing, used only when no AttackAnimNotify calls ExecuteAttackTrace()
	 * first. Tune this to roughly match where the "hit" lands in whatever
	 * placeholder animation you're using.
	 */
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = Combat)
	float AttackTraceDelay = 0.3f;

	/** How long the whole attack locks out a follow-up attack. Combos would replace this. */
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = Combat)
	float AttackRecoveryTime = 0.6f;

	/** Optional placeholder attack animation. Leave null to rely purely on the fallback timer. */
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = Combat)
	TObjectPtr<UAnimMontage> LightAttackMontage;

	/** Draws the attack trace box in the world for a couple of seconds so you can see hit detection while testing. */
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Combat|Debug")
	bool bDrawDebugTrace = true;

	bool bIsAttacking = false;

	FTimerHandle AttackTraceTimerHandle;
	FTimerHandle AttackRecoveryTimerHandle;

	void FinishAttack();
};
