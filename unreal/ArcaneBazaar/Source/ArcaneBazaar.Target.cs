using UnrealBuildTool;
public class ArcaneBazaarTarget : TargetRules
{
    public ArcaneBazaarTarget(TargetInfo target) : base(target)
    {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.V5;
        ExtraModuleNames.Add("ArcaneBazaar");
    }
}
