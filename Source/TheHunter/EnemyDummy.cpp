#include "EnemyDummy.h"

#include "Components/CapsuleComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "GameFramework/CharacterMovementComponent.h"

AEnemyDummy::AEnemyDummy()
{
	// Static target: no movement input, doesn't rotate to face anything.
	GetCharacterMovement()->DisableMovement();
	bUseControllerRotationYaw = false;

	CurrentHealth = MaxHealth;
}

void AEnemyDummy::BeginPlay()
{
	Super::BeginPlay();
	CurrentHealth = MaxHealth;
}

float AEnemyDummy::TakeDamage(float DamageAmount, FDamageEvent const& DamageEvent, AController* EventInstigator, AActor* DamageCauser)
{
	const float ActualDamage = Super::TakeDamage(DamageAmount, DamageEvent, EventInstigator, DamageCauser);

	if (ActualDamage <= 0.f || IsDead())
	{
		return ActualDamage;
	}

	CurrentHealth = FMath::Clamp(CurrentHealth - ActualDamage, 0.f, MaxHealth);

	if (GEngine)
	{
		GEngine->AddOnScreenDebugMessage(-1, 2.f, FColor::Yellow,
			FString::Printf(TEXT("Dummy took %.0f damage (%.0f/%.0f HP)"), ActualDamage, CurrentHealth, MaxHealth));
	}

	OnHitReaction(ActualDamage);

	if (IsDead())
	{
		Die();
	}

	return ActualDamage;
}

void AEnemyDummy::Die()
{
	// Stop it from absorbing further hits and let it fall out of the way, then clean it up.
	GetCapsuleComponent()->SetCollisionEnabled(ECollisionEnabled::NoCollision);
	GetCharacterMovement()->DisableMovement();
	GetMesh()->SetSimulatePhysics(true);
	GetMesh()->SetCollisionEnabled(ECollisionEnabled::PhysicsOnly);

	SetLifeSpan(DestroyDelayAfterDeath);

	OnDeath();
}
