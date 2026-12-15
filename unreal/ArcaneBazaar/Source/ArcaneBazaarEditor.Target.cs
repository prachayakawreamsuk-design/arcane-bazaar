using UnrealBuildTool;
public class ArcaneBazaarEditorTarget : TargetRules
{
    public ArcaneBazaarEditorTarget(TargetInfo target) : base(target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.V5;
        ExtraModuleNames.Add("ArcaneBazaar");
    }
}
