#include "QingxiMode.h"
#include "SwordFighter.h"
#include "SwordPlayer.h"
#include "SwordHUD.h"

AQingxiMode::AQingxiMode()
{
    DefaultPawnClass=ASwordFighter::StaticClass();
    PlayerControllerClass=ASwordPlayer::StaticClass();
    HUDClass=ASwordHUD::StaticClass();
}
