// The Hunter combat prototype - static damage-taking target dummy.
#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "EnemyDummy.generated.h"

/**
 * A target dummy that can take damage, show a hit reaction, and die at zero
 * health. Deliberately passive - no AI, no controller, no retaliation.
 *
 * Hook point for later: give this pawn an AIController + Behavior Tree (or
 * swap it for one) to turn it into an actual enemy. Everything here about
 * health/damage/death stays the same either way.
 */
UCLASS()
class THEHUNTER_API AEnemyDummy : public ACharacter
{
	GENERATED_BODY()

public:
	AEnemyDummy();

	virtual float TakeDamage(float DamageAmount, struct FDamageEvent const& DamageEvent,
		AController* EventInstigator, AActor* DamageCauser) override;

	UFUNCTION(BlueprintPure, Category = "Combat")
	bool IsDead() const { return CurrentHealth <= 0.f; }

protected:
	virtual void BeginPlay() override;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = Combat)
	float MaxHealth = 50.f;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = Combat)
	float CurrentHealth = 50.f;

	/** How long after death the dummy is removed from the level. */
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = Combat)
	float DestroyDelayAfterDeath = 5.f;

	/**
	 * Called every time the dummy takes damage, before death is checked.
	 * Add a hit-flash material, sound, or hit-react animation here in a
	 * Blueprint child - the base C++ implementation is intentionally empty.
	 */
	UFUNCTION(BlueprintImplementableEvent, Category = Combat)
	void OnHitReaction(float DamageAmount);

	/**
	 * Called once when CurrentHealth reaches zero, after the base C++ death
	 * handling (ragdoll/disable collision) has already run. Add death VFX,
	 * loot drops, etc. here in a Blueprint child.
	 */
	UFUNCTION(BlueprintImplementableEvent, Category = Combat)
	void OnDeath();

private:
	void Die();
};
