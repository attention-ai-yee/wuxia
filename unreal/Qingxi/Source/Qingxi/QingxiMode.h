#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "QingxiMode.generated.h"

/** Only the two sparring levels use this class. Free cameras and Sequencer are independent. */
UCLASS()
class AQingxiMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    AQingxiMode();
};
