#include "AttackAnimNotify.h"

#include "Components/SkeletalMeshComponent.h"
#include "HunterCharacter.h"

void UAttackAnimNotify::Notify(USkeletalMeshComponent* MeshComp, UAnimSequenceBase* Animation)
{
	if (AHunterCharacter* Hunter = MeshComp ? Cast<AHunterCharacter>(MeshComp->GetOwner()) : nullptr)
	{
		Hunter->ExecuteAttackTrace();
	}
}
