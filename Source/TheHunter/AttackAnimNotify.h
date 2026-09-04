// The Hunter combat prototype - precise animation-driven attack trigger point.
#pragma once

#include "CoreMinimal.h"
#include "Animation/AnimNotifies/AnimNotify.h"
#include "AttackAnimNotify.generated.h"

/**
 * Place this notify on an attack montage at the exact frame the fist/weapon
 * should connect. It calls AHunterCharacter::ExecuteAttackTrace() on the
 * animation's owner, replacing the fallback timer in HunterCharacter with a
 * precisely-timed hit check once you have a real attack animation.
 *
 * Not required for the prototype to work - StartLightAttack() already fires
 * the trace off a timer so combat is testable with no animation assets at
 * all. Add this notify only once you have a montage to put it on.
 */
UCLASS()
class THEHUNTER_API UAttackAnimNotify : public UAnimNotify
{
	GENERATED_BODY()

public:
	virtual void Notify(USkeletalMeshComponent* MeshComp, UAnimSequenceBase* Animation) override;
};
