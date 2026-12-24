(event `self.ReceiveBeginPlay`
    (bind facing (`self.GetControlRotation`))
    (`Controller.SetControlRotation` :`self` (`GameplayStatics.GetPlayerController` 0) :`NewRotation` (`KismetMathLibrary.MakeRotator` 0.0 -4.1 (.yaw facing)))
    (`KismetSystemLibrary.PrintString` "Qingxi.Player.Ready" false true))

(event `InputAxisKey|MouseX` (params (AxisValue))
    (`self.AddControllerYawInput` (`KismetMathLibrary.FClamp` (* AxisValue 1.62) -8.0 8.0)))
(event `InputAxisKey|MouseY` (params (AxisValue))
    (bind ctrl (`GameplayStatics.GetPlayerController` 0))
    (bind rot (`self.GetControlRotation`))
    (bind delta (`KismetMathLibrary.FClamp` (* AxisValue -1.31) -4.2 4.2))
    (bind pitch (`KismetMathLibrary.FClamp` (+ (`KismetMathLibrary.NormalizeAxis` (.pitch rot)) delta) -64.0 10.5))
    (`Controller.SetControlRotation` :`self` ctrl :`NewRotation` (`KismetMathLibrary.MakeRotator` 0.0 pitch (.yaw rot))))
(event `Key|Q`
    (:`Pressed`
        (`Controller.SetControlRotation` :`self` (`GameplayStatics.GetPlayerController` 0) :`NewRotation` (`KismetMathLibrary.MakeRotator` 0.0 -4.1 (.yaw (`self.K2_GetActorRotation`))))))

(event `Key|W`
    (:`Pressed` (set `self.ForwardStep` 1.0))
    (:`Released` (set `self.ForwardStep` 0.0)))
(event `Key|S`
    (:`Pressed` (set `self.BackStep` 1.0))
    (:`Released` (set `self.BackStep` 0.0)))
(event `Key|A`
    (:`Pressed` (set `self.LeftStep` 1.0))
    (:`Released` (set `self.LeftStep` 0.0)))
(event `Key|D`
    (:`Pressed` (set `self.RightStep` 1.0))
    (:`Released` (set `self.RightStep` 0.0)))
(event `Key|LeftShift`
    (:`Pressed` (set `self.Rushing` true))
    (:`Released` (set `self.Rushing` false)))
(event `Key|SpaceBar`
    (:`Pressed`
        (if (not (`self.HeldJump`))
        (set `self.HeldJump` true)
        (if (not (`NavMovementComponent.IsFalling` :`self` (`self.CharacterMovement`)))
            (set `self.AirStep` false)
            (`self.LaunchCharacter` (0 0 785) false true)
            (`GameplayStatics.PlaySound2D` "/Game/Qingxi/Sound/QX_jump.QX_jump" .38)
            (elif (not (`self.AirStep`))
                (set `self.AirStep` true)
                (set `self.Boosting` true)
                (set `self.LiftTime` 0.0)
                (bind vz (`KismetMathLibrary.FMax` 0.0 (.z (`self.GetVelocity`))))
                (bind rise (`KismetMathLibrary.Sqrt` (+ 451584.0 (* vz vz))))
                (`self.LaunchCharacter` (`KismetMathLibrary.MakeVector` 0.0 0.0 rise) false true)
                (`GameplayStatics.PlaySound2D` "/Game/Qingxi/Sound/QX_air_step.QX_air_step" .53)))))
    (:`Released`
        (set `self.HeldJump` false)
        (set `self.Boosting` false)))

(event `self.ReceiveTick` (params (DeltaSeconds))
    (bind motion (`self.CharacterMovement`))
    (bind v (`self.GetVelocity`))
    (bind air (`NavMovementComponent.IsFalling` :`self` motion))
    (bind velZ (.z v))
    (bind speed (`KismetMathLibrary.VSizeXY` v))
    (bind heading (`KismetMathLibrary.MakeRotator` 0.0 0.0 (.yaw (`self.GetControlRotation`))))
    ; [0.12 0.28 0.31] 行走与转向
    (if (`self.Guarding`)
        (set `CharacterMovementComponent.MaxWalkSpeed` motion 179.0)
        (elif (`self.Rushing`) (set `CharacterMovementComponent.MaxWalkSpeed` motion 684.0)
            (else (set `CharacterMovementComponent.MaxWalkSpeed` motion 342.0))))
    (if (< (`self.RollTime`) .18)
        (`self.AddMovementInput` (`KismetMathLibrary.GetForwardVector` heading) (- (`self.ForwardStep`) (`self.BackStep`)))
        (`self.AddMovementInput` (`KismetMathLibrary.GetRightVector` heading) (- (`self.RightStep`) (`self.LeftStep`))))
    (set `self.StrikeTime` (`KismetMathLibrary.FMax` 0.0 (- (`self.StrikeTime`) DeltaSeconds)))
    (set `self.CombatTime` (`KismetMathLibrary.FMax` 0.0 (- (`self.CombatTime`) DeltaSeconds)))
    (set `self.RollTime` (`KismetMathLibrary.FMax` 0.0 (- (`self.RollTime`) DeltaSeconds)))
    (set `self.GraceTime` (`KismetMathLibrary.FMax` 0.0 (- (`self.GraceTime`) DeltaSeconds)))
    ; [0.16 0.30 0.39] 二段借力和滑翔
    (if air
        (set `self.Falling` true)
        (if (and (`self.AirStep`) (`self.HeldJump`) (`self.Boosting`) (> velZ 0.0) (< (`self.LiftTime`) 0.5))
            (bind t0 (`KismetMathLibrary.MapRangeClamped` (`self.LiftTime`) .07 .5 0.0 1.0))
            (bind t1 (`KismetMathLibrary.MapRangeClamped` (+ (`self.LiftTime`) DeltaSeconds) .07 .5 0.0 1.0))
            (bind e0 (* t0 t0 (- 3.0 (* 2.0 t0))))
            (bind e1 (* t1 t1 (- 3.0 (* 2.0 t1))))
            (bind energy (+ (* velZ velZ) (* 2915641.0 (- e1 e0))))
            (`self.LaunchCharacter` (`KismetMathLibrary.MakeVector` 0.0 0.0 (`KismetMathLibrary.Sqrt` energy)) false true)
            (set `self.LiftTime` (+ (`self.LiftTime`) DeltaSeconds)))
        (if (and (`self.HeldJump`) (< velZ -221.0) (`self.AirStep`))
            (`self.LaunchCharacter` (0 0 -221) false true))
        (else
            (if (`self.Falling`)
                (`GameplayStatics.PlaySound2D` "/Game/Qingxi/Sound/QX_land.QX_land" .34))
            (set `self.AirStep` false)
            (set `self.Falling` false)
            (set `self.Boosting` false)))
    ; [0.31 0.17 0.11] 步态与持剑姿态
    (if (and air (`self.AirStep`) (`self.HeldJump`) (< velZ -189.0))
        (set `self.MotionIndex` 6)
        (elif (and air (`self.AirStep`)) (set `self.MotionIndex` 5)
            (elif air (set `self.MotionIndex` 4)
                (elif (`self.Guarding`) (set `self.MotionIndex` 7)
                    (elif (> speed 456.0) (set `self.MotionIndex` 3)
                        (elif (> speed 217.0) (set `self.MotionIndex` 2)
                            (elif (> speed 17.0) (set `self.MotionIndex` 1)
                                (elif (> (`self.CombatTime`) 0.0) (set `self.MotionIndex` 8)
                                    (else (set `self.MotionIndex` 0))))))))))
    (if (and (not air) (> speed 69.0) (<= (`self.RollTime`) 0.0))
        (set `self.StepClock` (- (`self.StepClock`) DeltaSeconds))
        (if (<= (`self.StepClock`) 0.0)
            (switch `int` (`self.StepNo`)
                (:`0` (`GameplayStatics.PlaySound2D` "/Game/Qingxi/Sound/QX_step.QX_step" .268 .99))
                (:`1` (`GameplayStatics.PlaySound2D` "/Game/Qingxi/Sound/QX_step_b.QX_step_b" .28 1.023))
                (:`2` (`GameplayStatics.PlaySound2D` "/Game/Qingxi/Sound/QX_step_c.QX_step_c" .258 .961)))
            (set `self.StepNo` (mod (+ (`self.StepNo`) 1) 3))
            (set `self.StepClock` (`KismetMathLibrary.MapRangeClamped` speed 160.0 685.0 .383 .205))))
    (if (and (`self.Buffered`) (<= (`self.StrikeTime`) .07) (not (`self.Guarding`)))
        (`self.LightCut`)))


(event `Key|LeftMouseButton`
    (:`Pressed`
        (if (and (not (`self.Guarding`)) (<= (`self.RollTime`) .2))
            (if (<= (`self.StrikeTime`) .07)
                (`self.LightCut`)
                (elif (<= (`self.StrikeTime`) .45) (set `self.Buffered` true))))))

(event `LightCut`
    (set `self.Buffered` false)
    (if (<= (`self.GraceTime`) 0.0) (set `self.Combo` 0))
    (set `self.CombatTime` 3.8)
    (set `self.GraceTime` 1.1)
    (switch `int` (`self.Combo`)
        (:`0`
            (set `self.Combo` 1)
            (set `self.StrikeTime` .482)
            (`AnimInstance.PlaySlotAnimationAsDynamicMontage` :`self` (`SkeletalMeshComponent.GetAnimInstance` :`self` (`self.Mesh`)) :`Asset` "/Game/Qingxi/Actions/A_Light1.A_Light1" :`SlotNodeName` "DefaultSlot" :`BlendInTime` 0.072 :`BlendOutTime` 0.14 :`InPlayRate` 1.520)
            (`GameplayStatics.PlaySound2D` "/Game/Qingxi/Sound/QX_slash.QX_slash" 0.49 1.000))
        (:`1`
            (set `self.Combo` 2)
            (set `self.StrikeTime` .514)
            (`AnimInstance.PlaySlotAnimationAsDynamicMontage` :`self` (`SkeletalMeshComponent.GetAnimInstance` :`self` (`self.Mesh`)) :`Asset` "/Game/Qingxi/Actions/A_Light2.A_Light2" :`SlotNodeName` "DefaultSlot" :`BlendInTime` 0.083 :`BlendOutTime` 0.14 :`InPlayRate` 1.460)
            (`GameplayStatics.PlaySound2D` "/Game/Qingxi/Sound/QX_backcut.QX_backcut" 0.52 1.000))
        (:`2`
            (set `self.Combo` 0)
            (set `self.StrikeTime` .714)
            (`AnimInstance.PlaySlotAnimationAsDynamicMontage` :`self` (`SkeletalMeshComponent.GetAnimInstance` :`self` (`self.Mesh`)) :`Asset` "/Game/Qingxi/Actions/A_Light3.A_Light3" :`SlotNodeName` "DefaultSlot" :`BlendInTime` 0.082 :`BlendOutTime` 0.19 :`InPlayRate` 1.320)
            (`GameplayStatics.PlaySound2D` "/Game/Qingxi/Sound/QX_circlecut.QX_circlecut" 0.585 1.000))))

(event `Key|RightMouseButton`
    (:`Pressed`
        (if (< (`self.StrikeTime`) .32)
            (set `self.Guarding` true)
            (set `self.CombatTime` 3.2)
            (set `self.Buffered` false)
            (`AnimInstance.PlaySlotAnimationAsDynamicMontage` :`self` (`SkeletalMeshComponent.GetAnimInstance` :`self` (`self.Mesh`)) :`Asset` "/Game/Qingxi/Actions/A_Parry.A_Parry" :`SlotNodeName` "DefaultSlot" :`BlendInTime` 0.072 :`BlendOutTime` 0.12 :`InPlayRate` 1.780)
            (`GameplayStatics.PlaySound2D` "/Game/Qingxi/Sound/QX_deflect.QX_deflect" 0.385 1.000)))
    (:`Released` (set `self.Guarding` false)))

(event `Key|E`
    (:`Pressed`
        (if (and (< (`self.StrikeTime`) .184) (not (`self.Guarding`)))
            (set `self.Buffered` false)
            (set `self.Combo` 0)
            (set `self.StrikeTime` 0.94)
            (set `self.CombatTime` 4.0)
            (`AnimInstance.PlaySlotAnimationAsDynamicMontage` :`self` (`SkeletalMeshComponent.GetAnimInstance` :`self` (`self.Mesh`)) :`Asset` "/Game/Qingxi/Actions/A_Heavy.A_Heavy" :`SlotNodeName` "DefaultSlot" :`BlendInTime` 0.093 :`BlendOutTime` 0.21 :`InPlayRate` 1.348)
            (`GameplayStatics.PlaySound2D` "/Game/Qingxi/Sound/QX_heavycut.QX_heavycut" 0.68 1.000))))

(event `Key|F`
    (:`Pressed`
        (if (and (< (`self.StrikeTime`) .184) (not (`self.Guarding`)))
            (set `self.Buffered` false)
            (set `self.Combo` 0)
            (set `self.StrikeTime` 1.335)
            (set `self.CombatTime` 4.0)
            (`AnimInstance.PlaySlotAnimationAsDynamicMontage` :`self` (`SkeletalMeshComponent.GetAnimInstance` :`self` (`self.Mesh`)) :`Asset` "/Game/Qingxi/Actions/A_Ultimate.A_Ultimate" :`SlotNodeName` "DefaultSlot" :`BlendInTime` 0.093 :`BlendOutTime` 0.21 :`InPlayRate` 1.264)
            (`GameplayStatics.PlaySound2D` "/Game/Qingxi/Sound/QX_ultimate.QX_ultimate" 0.68 1.000))))

(event `Key|C`
    (:`Pressed`
        (if (and (<= (`self.RollTime`) 0.0) (not (`NavMovementComponent.IsFalling` :`self` (`self.CharacterMovement`))))
            (set `self.RollTime` .73)
            (set `self.StrikeTime` .351)
            (set `self.CombatTime` 2.38)
            (set `self.Buffered` false)
            (bind lastInput (`self.GetLastMovementInputVector`))
            (bind vel (`self.GetActorForwardVector`))
            (if (> (`KismetMathLibrary.VSizeXY` lastInput) .1)
                (`self.LaunchCharacter` (* (`KismetMathLibrary.Normal` lastInput) 971.0) true false)
                (`AnimInstance.PlaySlotAnimationAsDynamicMontage` :`self` (`SkeletalMeshComponent.GetAnimInstance` :`self` (`self.Mesh`)) :`Asset` "/Game/Qingxi/Actions/A_DodgeForward.A_DodgeForward" :`SlotNodeName` "DefaultSlot" :`BlendInTime` 0.072 :`BlendOutTime` 0.15 :`InPlayRate` 1.380)
                (else
                    (`self.LaunchCharacter` (* vel -823.0) true false)
                    (`AnimInstance.PlaySlotAnimationAsDynamicMontage` :`self` (`SkeletalMeshComponent.GetAnimInstance` :`self` (`self.Mesh`)) :`Asset` "/Game/Qingxi/Actions/A_Dodge.A_Dodge" :`SlotNodeName` "DefaultSlot" :`BlendInTime` 0.072 :`BlendOutTime` 0.15 :`InPlayRate` 1.380)))
            (`GameplayStatics.PlaySound2D` "/Game/Qingxi/Sound/QX_dash.QX_dash" 0.48 1.000))))

